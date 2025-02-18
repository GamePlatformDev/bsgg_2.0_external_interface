import { BitgoComponent } from '@bsgg/components/bitgo';
import { RedisComponent } from '@bsgg/components/common/redis';
import Cache from '@bsgg/lib/cache';
import { Deferred } from '@bsgg/lib/deferred';
import { Logger } from '@bsgg/lib/logger';
import { doWhilst, mapLimit, mapSeries } from 'async';
import dayjs from 'dayjs';
import { formatUnits } from 'ethers/lib/utils';
import { keyBy, sortBy } from 'lodash';
import { minus, plus } from 'number-precision';

import {
  BaseCoin,
  BitgoAddressesResponse,
  BitgoCoin,
  BitgoTransferEntry,
  BitgoWallet,
  GetWalletResponse,
  ProcessTransferResponse,
  ProcessTransferResult,
  TransactionResponse,
} from '../bitgo.types';
import { CoinTxSettings, ConsolidationConfig } from './consolidation.constants';
import {
  CoinConsolidationAddress,
  CoinConsolidationConfig,
  ConsolidationItem,
  ConsolidationPhase,
  ConsolidationState,
  ConsolidationStatus,
  StartConsolidationInput,
} from './consolidation.types';

export class ConsolidationManager {
  private readonly bitgo: BitgoComponent;
  private readonly logger: Logger;
  private readonly cache: Cache;

  private concurrencyLock: { [id: string]: Deferred | null } = {};
  constructor(bitgo: BitgoComponent, redis: RedisComponent) {
    this.bitgo = bitgo;
    this.cache = new Cache(redis.client, { ttl: 3600 });
    this.logger = new Logger('Bitgo CM');
  }

  private async persistItem(item: ConsolidationItem) {
    const list = (await this.cache.get<string[]>('BITGO_CONSOLIDATION_LIST')) ?? [];
    if (!list.includes[item.id]) {
      list.push(item.id);
      await this.cache.set('BITGO_CONSOLIDATION_LIST', list, 24 * 3600);
    }
    this.cache.set(`BITGO_CONSOLIDATION_${item.id}`, item);
  }

  private async retrieveItem(itemId: string): Promise<ConsolidationItem | null> {
    const item = await this.cache.get<ConsolidationItem>(`BITGO_CONSOLIDATION_${itemId}`);
    if (!item) {
      const list = (await this.cache.get<string[]>('BITGO_CONSOLIDATION_LIST')) ?? [];
      if (!list.includes(itemId)) return null;
      const newList = list.filter((id) => id !== itemId);
      await this.cache.set('BITGO_CONSOLIDATION_LIST', newList, 24 * 3600);
    }
    return item;
  }

  private async deleteItem(itemId: string) {
    this.cache.del(`BITGO_CONSOLIDATION_${itemId}`);
    const list = (await this.cache.get<string[]>('BITGO_CONSOLIDATION_LIST')) ?? [];
    if (!list.includes(itemId)) return;
    const newList = list.filter((id) => id !== itemId);
    await this.cache.set('BITGO_CONSOLIDATION_LIST', newList, 24 * 3600);
  }

  async getConsolidationItems(): Promise<ConsolidationItem[]> {
    const ids = (await this.cache.get<string[]>(`BITGO_CONSOLIDATION_LIST`)) ?? [];
    const items: Array<ConsolidationItem | null> = await mapSeries(ids, async (id: string) =>
      this.retrieveItem(id),
    );
    return items.filter((item) => item !== null) as ConsolidationItem[];
  }

  getConsolidationItem(id: string): Promise<ConsolidationItem | null> {
    return this.retrieveItem(id);
  }

  async findConsolidationItem(walletId: string, status: ConsolidationStatus) {
    const items = await this.getConsolidationItems();
    return items.find((item) => item.status === status && item.walletId === walletId);
  }

  async resetConsolidationItem(id: string): Promise<void> {
    const item = await this.retrieveItem(id);
    if (!item) throw new Error('Consolidation entry not found');
    // if (item.status === ConsolidationStatus.InProgress)
    // throw new Error('Consolidation is in progress. Unable to terminate');
    await this.deleteItem(id);
  }

  async initiateConsolidation(wallet: BitgoWallet, coin: BitgoCoin) {
    const id = `${wallet.id}_${coin.id}`;
    const exists = await this.retrieveItem(id);

    if (
      exists &&
      [ConsolidationStatus.Pending, ConsolidationStatus.InProgress].includes(exists.status)
    ) {
      throw new Error(`Active consolidation item exists`);
    }

    const config = (ConsolidationConfig[wallet.network] ?? {})[coin.id];
    if (!config) throw new Error(`Consolidation for ${coin.id} not allowed`);

    const baseCoin = this.bitgo.BaseCoins[wallet.network];
    if (wallet.legacy) {
      const baseCoinInfo = await this.bitgo.get<GetWalletResponse>(
        `/${wallet.coin}/wallet/${wallet.id}`,
      );
      const baseCoinBalance = +formatUnits(baseCoinInfo.spendableBalanceString, baseCoin.decimals);
      if (baseCoinBalance < config.minimalFunding) {
        throw new Error(`Low ${baseCoin.name} balance`);
      }
    }

    const coinInfo = await this.bitgo.get<GetWalletResponse>(`/${coin.id}/wallet/${wallet.id}`);

    const coinBalance = +formatUnits(coinInfo.balanceString, coin.decimals);
    const coinSpendableBalance = +formatUnits(coinInfo.spendableBalanceString, coin.decimals);
    const consolidationAmount = coinBalance - coinSpendableBalance;
    if (consolidationAmount < config.minimalAmount) {
      throw new Error(`Low ${coin.name} amount`);
    }
    const addresses = await this.getConsolidationAddresses(wallet, coin, baseCoin, {
      ...config,
      rootAddress: coinInfo.coinSpecific.rootAddress,
      totalAmount: consolidationAmount,
    });

    const allowed = addresses.some((item) => item.allowed);
    if (!allowed) throw new Error('No addresses can be consolidated');

    const item: ConsolidationItem = {
      id,
      status: ConsolidationStatus.Pending,
      phase: null,
      network: wallet.network,
      walletId: wallet.id,
      coin,
      baseCoin,
      addresses,
      config,
      settings: { skipBaseCoinConsolidation: false, funding: config.defaultFunding },
      expiresAt: dayjs().add(1, 'h').toDate(),
      txs: {},
      legacy: wallet.legacy ?? false,
    };

    await this.persistItem(item);

    return item;
  }

  async getConsolidationAddresses(
    wallet: BitgoWallet,
    coin: BitgoCoin,
    baseCoin: BaseCoin,
    config: CoinConsolidationConfig & { rootAddress: string; totalAmount: number },
  ): Promise<CoinConsolidationAddress[]> {
    let prevId: string | null = null;
    let countedBalance = 0;
    const addresses: CoinConsolidationAddress[] = [];
    const isBaseCoin = coin.id === baseCoin.id;

    await doWhilst(
      async () => {
        const response = await this.bitgo.get<BitgoAddressesResponse>(
          `/${wallet.coin}/wallet/${wallet.id}/addresses`,
          {
            params: { includeBalances: true, prevId, limit: 50 },
          },
        );

        response.addresses.forEach((receiveAddress) => {
          if (receiveAddress.address === config.rootAddress) return;
          const addressTokenBalance = isBaseCoin
            ? receiveAddress.balance
            : receiveAddress.balance.tokens[coin.id];
          if (!addressTokenBalance) return;
          const addressBaseCoinBalance = +formatUnits(
            receiveAddress.balance.balanceString,
            baseCoin.decimals,
          );

          const addressCoinBalance = +formatUnits(
            addressTokenBalance.spendableBalanceString,
            coin.decimals,
          );

          addresses.push({
            address: receiveAddress.address,
            baseCoinBalance: addressBaseCoinBalance,
            coinBalance: addressCoinBalance,
            allowed: addressCoinBalance >= config.minimalAmount,
            funded: addressBaseCoinBalance >= config.minimalFunding,
            coinConsolidated: isBaseCoin,
            baseCoinConsolidated: false,
          });
          countedBalance += addressCoinBalance;
        });

        prevId = response.nextBatchPrevId ?? null;
        return response.addresses.length;
      },
      async (addressesLength: number) =>
        countedBalance < config.totalAmount && prevId && addressesLength,
    );
    return sortBy(addresses, (address) => -address.coinBalance);
  }

  async startConsolidation(input: StartConsolidationInput): Promise<ConsolidationItem> {
    const { id, skipBaseCoinConsolidation } = input;
    const item = await this.retrieveItem(id);
    if (!item) throw new Error('Consolidation entry not found');
    const prefix: string = item.legacy ? 'legacy ' : 'standard';
    this.logger.info(`Starting ${prefix} consolidation of ${item.walletId} for ${item.coin.id}`);
    item.addresses = item.addresses.filter((address) => input.addresses.includes(address.address));
    item.status = ConsolidationStatus.InProgress;
    item.phase = null;
    item.settings = {
      skipBaseCoinConsolidation,
      funding: input.funding ?? item.config.defaultFunding,
    };
    item.expiresAt = dayjs().add(1, 'h').toDate();
    const [status, phase] = await this.processConsolidationPhase(item);
    this.logger.debug(`Initial consolidation phase: ${phase}`);
    item.status = status;
    item.phase = phase;
    await this.persistItem(item);
    return item;
  }

  async fundConsolidationAddresses(item: ConsolidationItem) {
    const { walletId, baseCoin, addresses, settings } = item;
    const recipients = addresses
      .map(({ address, baseCoinBalance }) => ({
        address,
        amount: Math.max(0, minus(settings.funding, baseCoinBalance)),
      }))
      .filter((recipient) => recipient.amount);
    const useBatchTxs = CoinTxSettings[baseCoin.id]?.batchTx ?? true;
    await this.bitgo.sendToMany(walletId, baseCoin, recipients, !useBatchTxs);
  }

  async processLegacyConsolidationPhase(
    item: ConsolidationItem,
    state: ConsolidationState,
  ): Promise<[ConsolidationStatus, ConsolidationPhase | null]> {
    if (!item.legacy) throw new Error('Unexpected consolidation item. Legacy item expected');
    this.logger.debug(`${item.id} phase check: ${item.status} - ${item.phase}`);
    if (item.status !== ConsolidationStatus.InProgress) return [item.status, item.phase];

    // Fund addresses
    if (!item.phase && !state.allFunded) {
      this.logger.debug(`Addresses Funding Started`);
      await this.fundConsolidationAddresses(item);
      return [ConsolidationStatus.InProgress, ConsolidationPhase.AddressesFunding];
    }
    const isBaseCoin = item.coin.id === item.baseCoin.id;
    item.phase =
      item.phase ??
      (isBaseCoin ? ConsolidationPhase.CoinConsolidation : ConsolidationPhase.AddressesFunding);
    // consolidate coin
    if (item.phase === ConsolidationPhase.AddressesFunding && state.allFunded) {
      this.logger.debug(`Coin Consolidation Started`);
      const addresses = item.addresses.map(({ address }) => address);
      await this.bitgo.consolidateWallet(item.walletId, item.coin, addresses);
      return [ConsolidationStatus.InProgress, ConsolidationPhase.CoinConsolidation];
    }

    // consolidate base coin if needed
    if (item.phase === ConsolidationPhase.CoinConsolidation && state.allCoinConsolidated) {
      if (item.settings.skipBaseCoinConsolidation) {
        this.logger.debug('Skipping base coin consolidation');
        return [ConsolidationStatus.Complete, null];
      }
      this.logger.debug(`BaseCoin Consolidation Started`);
      const addresses = item.addresses.map(({ address }) => address);
      await this.bitgo.consolidateWallet(item.walletId, item.baseCoin, addresses);
      return [ConsolidationStatus.InProgress, ConsolidationPhase.BaseCoinConsolidation];
    }
    if (item.phase === ConsolidationPhase.BaseCoinConsolidation && state.allBaseCoinConsolidated) {
      this.logger.debug('Consolidation complete');
      return [ConsolidationStatus.Complete, null];
    }
    this.logger.debug(`Action handled. Phase unchanged: ${item.phase}`);
    return [item.status, item.phase];
  }

  async processStandardConsolidationPhase(
    item: ConsolidationItem,
    state: ConsolidationState,
  ): Promise<[ConsolidationStatus, ConsolidationPhase | null]> {
    if (item.legacy) throw new Error('Unexpected consolidation item. Standard item expected');
    this.logger.debug(`${item.id} phase check: ${item.status} - ${item.phase}`);
    if (item.status !== ConsolidationStatus.InProgress) return [item.status, item.phase];

    if (!item.phase) {
      this.logger.debug(`Coin Consolidation Started`);
      const addresses = item.addresses.map(({ address }) => address);
      await this.bitgo.consolidateWallet(item.walletId, item.coin, addresses);
      return [ConsolidationStatus.InProgress, ConsolidationPhase.CoinConsolidation];
    }

    if (item.phase && state.allCoinConsolidated) {
      return [ConsolidationStatus.Complete, null];
    }

    this.logger.debug(`Action handled. Phase unchanged: ${item.phase}`);
    return [item.status, item.phase];
  }

  async processConsolidationPhase(
    item: ConsolidationItem,
  ): Promise<[ConsolidationStatus, ConsolidationPhase | null]> {
    this.logger.debug(`${item.id} phase check: ${item.status} - ${item.phase}`);
    if (item.status !== ConsolidationStatus.InProgress) return [item.status, item.phase];

    const state = item.addresses.reduce(
      (acl, addressItem) => ({
        allFunded: acl.allFunded && addressItem.funded,
        allCoinConsolidated: acl.allCoinConsolidated && addressItem.coinConsolidated,
        allBaseCoinConsolidated: acl.allBaseCoinConsolidated && addressItem.baseCoinConsolidated,
      }),
      { allFunded: true, allCoinConsolidated: true, allBaseCoinConsolidated: true },
    );

    const desc = [state.allFunded, state.allCoinConsolidated, state.allBaseCoinConsolidated].join(
      '/',
    );
    this.logger.debug(`${item.id}: phase state funded/coinDone/baseCoinDone: ${desc}`);

    return item.legacy
      ? this.processLegacyConsolidationPhase(item, state)
      : this.processStandardConsolidationPhase(item, state);
  }

  async processFundsTransfer(
    tx: TransactionResponse,
    entries: BitgoTransferEntry[],
  ): Promise<ProcessTransferResponse> {
    const entriesMap = keyBy(entries, 'address');
    const allItems = await this.getConsolidationItems();

    // filter out not affected items
    const items = allItems.filter((item) => {
      if (item.walletId !== tx.wallet) return false;
      if (![item.coin.id, item.baseCoin.id].includes(tx.coin)) return false;
      return item.addresses.some(({ address }) => entriesMap[address]);
    });
    if (!items.length) return { code: ProcessTransferResult.UnknownTx };

    // handle items
    await mapLimit(items, 3, async (item: ConsolidationItem) => {
      if (item.txs[tx.txid]) return;
      item.addresses.forEach((addressItem) => {
        const entry = entriesMap[addressItem.address];
        if (!entry) return;
        if (tx.coin === item.coin.id) {
          addressItem.coinBalance = plus(
            addressItem.coinBalance,
            formatUnits(entry.value, item.coin.decimals),
          );
          this.logger.debug(
            `Address ${addressItem.address.slice(0, 4)} coin (${item.coin.id}): ${
              addressItem.coinBalance
            } (${formatUnits(entry.value, item.coin.decimals)})`,
          );
        }
        if (tx.coin === item.baseCoin.id) {
          addressItem.baseCoinBalance = plus(
            addressItem.baseCoinBalance,
            formatUnits(entry.value, item.baseCoin.decimals),
          );
          this.logger.debug(
            `Address ${addressItem.address.slice(0, 4)} coin (${item.baseCoin.id}): ${
              addressItem.coinBalance
            } (${formatUnits(entry.value, item.baseCoin.decimals)})`,
          );
        }
        addressItem.funded = addressItem.baseCoinBalance >= item.config.minimalFunding;
        addressItem.coinConsolidated = addressItem.coinBalance <= 0;
        addressItem.baseCoinConsolidated = addressItem.baseCoinBalance <= item.config.maximalDust;
        this.logger.debug(
          `Address ${addressItem.address.slice(0, 4)} result:
          ${addressItem.funded}/${addressItem.coinConsolidated}/${
            addressItem.baseCoinConsolidated
          }`,
        );
      });
      const [status, phase] = await this.processConsolidationPhase(item);
      item.status = status;
      item.phase = phase;
      item.txs[tx.txid] = true;
      await this.persistItem(item);
    });

    return { code: ProcessTransferResult.Processed };
  }
}
