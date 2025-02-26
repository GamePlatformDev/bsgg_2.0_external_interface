import { BetswapComponent } from '@bsgg/components/betswap';
import {
  BaseCoins,
  MpcNetworks,
  NetworkAddressMemoFields,
  TestBaseCoins,
} from '@bsgg/components/bitgo/bitgo.constants';
import { BitgoInterface } from '@bsgg/components/bitgo/bitgo.interface';
import {
  BaseCoin,
  BitgoAddress,
  BitgoAddressesResponse,
  BitgoCoin,
  BitgoConfig,
  BitgoConfigMap,
  BitgoNetwork,
  BitgoPublicWallet,
  BitgoRecipient,
  BitgoTransfer,
  BitgoTransferEntry,
  BitgoTransferState,
  BitgoWallet,
  CheckTransferInput,
  CreateAddressInput,
  CreateWithdrawalInput,
  FeeEstimateResponse,
  GetFeeResponse,
  GetWalletResponse,
  OperationInfoResponse,
  OperationInput,
  ProcessTransferResponse,
  ProcessTransferResult,
  PubicBitgoNetwork,
  PublicCoinBalance,
  SystemInfoResponse,
  TransactionEntry,
  TransactionResponse,
  TransactionStatus,
  TransferEventBody,
} from '@bsgg/components/bitgo/bitgo.types';
import { RedisComponent } from '@bsgg/components/common/redis';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { CurrencyComponent } from '@bsgg/components/currency';
import { getErrorInterceptor } from '@bsgg/lib/axios';
import Cache from '@bsgg/lib/cache';
import { Deferred } from '@bsgg/lib/deferred';
import { Logger } from '@bsgg/lib/logger';
import { doWhilst, mapLimit, mapSeries } from 'async';
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { formatUnits, parseUnits } from 'ethers/lib/utils';
import { ceil, floor, isNil, mapValues, multiply, omit, omitBy } from 'lodash';
import { plus } from 'number-precision';

import { ConsolidationManager, StartConsolidationInput } from './consolidation';
import { WebhookManager } from './webhook';

export class BitgoComponent implements BitgoInterface {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private readonly bitgo: AxiosInstance;
  private readonly currency: CurrencyComponent;
  private readonly config: BitgoConfig;
  private readonly configMap: BitgoConfigMap;
  private readonly consolidationManager: ConsolidationManager;
  private readonly webhookManager: WebhookManager;
  private readonly cache: Cache;

  private systemInfoDefer: Deferred | null = null;

  constructor(
    betswap: BetswapComponent,
    rpc: RpcComponent,
    currency: CurrencyComponent,
    redis: RedisComponent,
    config: BitgoConfig,
  ) {
    this.logger = new Logger('Bitgo');

    this.rpc = rpc;
    this.betswap = betswap;
    this.bitgo = axios.create({ baseURL: config.bitgoUrl });
    this.cache = new Cache(redis.client, { ttl: 300 });
    this.currency = currency;
    this.config = config;
    this.configMap = this.parseConfig(config);

    this.consolidationManager = new ConsolidationManager(this, redis);
    this.webhookManager = new WebhookManager(
      this,
      this.bitgo,
      `${this.config.betswapUrl}/bitgo/webhook`,
    );

    this.rpc.registerHandler(RpcCommand.CreateBitgoAddress, (data) =>
      this.createAddress(data as CreateAddressInput),
    );
    this.rpc.registerHandler(RpcCommand.CreateBitgoWithdrawal, (data) =>
      this.createWithdrawal(data as CreateWithdrawalInput),
    );
    this.rpc.registerHandler(RpcCommand.GetBitgoNetworks, async () => this.getAvailableNetworks());
    this.rpc.registerHandler(RpcCommand.CheckBitgoTransfer, async (data) =>
      this.checkTransfer(data as CheckTransferInput),
    );
    this.rpc.registerHandler(RpcCommand.GetBitgoFeeEstimate, async (data) =>
      this.getFeeEstimate(data as OperationInput),
    );

    this.rpc.registerHandler(RpcCommand.GetBitgoSystemInfo, async () => this.getSystemInfo());
    this.rpc.registerHandler(RpcCommand.GetBitgoOperationInfo, async (data) =>
      this.getOperationInfo(data as OperationInput),
    );

    this.rpc.registerHandler(RpcCommand.GetBitgoConsolidation, async (data) =>
      this.consolidationManager.getConsolidationItem(data as string),
    );
    this.rpc.registerHandler(
      RpcCommand.GetBitgoConsolidations,
      async () => await this.consolidationManager.getConsolidationItems(),
    );
    this.rpc.registerHandler(RpcCommand.InitiateBitgoConsolidation, async (data) =>
      this.initiateConsolidation(data as OperationInput),
    );
    this.rpc.registerHandler(RpcCommand.StartBitgoConsolidation, async (data) =>
      this.consolidationManager.startConsolidation(data as StartConsolidationInput),
    );
    this.rpc.registerHandler(RpcCommand.ResetBitgoConsolidation, async (data) => {
      await this.consolidationManager.resetConsolidationItem(data as string);
      return { ok: true };
    });

    this.bitgo.interceptors.request.use((config) => {
      config.headers['Authorization'] = `Bearer ${this.config.apiKey}`;
      return config;
    });

    this.bitgo.interceptors.response.use((response) => response, getErrorInterceptor(this.logger));
  }

  get BaseCoins() {
    return this.config.env === 'live' ? BaseCoins : TestBaseCoins;
  }

  get networks() {
    return this.configMap.networks;
  }

  get wallets(): { [id: string]: BitgoPublicWallet } {
    return mapValues(this.configMap.wallets, (w) => omit(w, 'passphrase'));
  }

  async init() {
    try {
      if (this.config.webhook) await this.webhookManager.init();
      await this.initWallets();
      this.logger.info('Component initialized');
    } catch (err) {
      this.logger.error(`Initialization error: ${(err as Error).message}`);
    }
  }

  async initWallets(): Promise<void> {
    await mapLimit(this.configMap.wallets, 3, async (wallet: BitgoWallet) => {
      const walletInfo = await this.get<GetWalletResponse>(`/${wallet.coin}/wallet/${wallet.id}`);
      const { coinSpecific } = walletInfo;
      wallet.rootAddress = coinSpecific.rootAddress ?? coinSpecific.baseAddress;
    });
  }

  /**
   * This is a TypeScript function that sends a POST request to an endpoint with data and returns a Promise of type T.
   * @param {string} endpoint - The endpoint parameter is a string that represents the URL of the API endpoint that the
   * HTTP POST request will be sent to.
   * @param {SignData} data - The `data` parameter is of type `SignData` and is the data that will be sent in the HTTP
   * request body when making a POST request to the specified `endpoint`. The type `SignData` is not defined in the code
   * snippet provided, so it is unclear what properties or data it
   * @returns The `post` method is returning a Promise that resolves to a value of type `T`. The value returned is the
   * `data` property of the response object received from the HTTP POST request made to the `endpoint` URL with the
   * provided `data` payload.
   */
  public async post<T>(endpoint: string, data): Promise<T> {
    const response = await this.bitgo.post<T>(endpoint, data).catch((err) => {
      this.logger.error(`Request failed: ${err.message}`);
      throw err;
    });
    return response.data;
  }

  public async get<T>(endpoint: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.bitgo.get<T>(endpoint, config);
    return response.data;
  }

  public async put<T>(endpoint: string, data: unknown): Promise<T> {
    const response = await this.bitgo.put(endpoint, data).catch((err) => {
      this.logger.error(`Request failed: ${err.message}`);
      throw err;
    });
    return response.data;
  }

  /**
   * This function creates a generic address with a specified label on a given network using an API symbol.
   * "testnet", etc.)
   * cryptocurrency network for which the address is being created. For example, "BTC" for Bitcoin or "ETH" for Ethereum.
   * address being created. It can contain one or more labels.
   * @param {CreateAddressInput} input - input (network, label)
   * @returns a Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that is an array of Address objects and a "label" property that is a
   * string.
   */
  public async createAddress(input: CreateAddressInput): Promise<BitgoAddress> {
    const network = this.configMap.networks[input.network];
    if (!network) throw new Error(`Network ${input.network} is not supported`);
    if (!network.depositWallet)
      throw new Error(`Deposit wallet in ${input.network} is not configured`);
    const wallet = network.depositWallet;

    const data = await this.post<BitgoAddress>(`/${wallet.coin}/wallet/${wallet.id}/address`, {
      label: input.label,
    });
    const { address, memo } = BitgoComponent.parseAddress(network.id, data.address);
    data.address = address;
    data.memo = memo;
    this.logger.debug(`Address created for wallet ${wallet.id}`);
    return data;
  }

  /**
   * This function creates a withdraw transaction from a wallet to a specified address.
   * @returns a Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that is an array of Address objects and a "label" property that is a
   * string.
   * @param input
   */
  public async createWithdrawal(input: CreateWithdrawalInput): Promise<TransactionResponse> {
    const network = this.configMap.networks[input.network];
    if (!network) throw new Error(`Network ${input.network} is not supported`);
    if (!network.withdrawWallet)
      throw new Error(`Withdraw wallet in ${input.network} is not configured`);
    const wallet = network.withdrawWallet;
    const baseCoin = this.BaseCoins[network.id];
    const coin = network.coins[input.coin];
    if (!coin) throw new Error(`Coin ${input.coin} not found`);
    if (!coin.withdraw) throw new Error(`Coin ${input.coin} is not allowed for withdraw`);

    const safeAmount = floor(input.amount, coin.decimals);
    const amount = parseUnits(safeAmount.toString(), coin.decimals).toString();
    const mpcPayload = MpcNetworks.has(network.id) ? { type: 'transfer' } : {};
    const transfer = await this.post<BitgoTransfer>(`/${coin.id}/wallet/${wallet.id}/sendcoins`, {
      address: input.address,
      amount,
      walletPassphrase: wallet.passphrase,
      sequenceId: input.sequenceId,
      ...mpcPayload,
    });
    console.log('######## TRANSFER ##################');
    console.log(transfer);

    this.logger.debug(`Withdrawal created`);
    return {
      id: transfer.id,
      txid: transfer.txid,
      coin: coin.id,
      coinName: coin.name,
      feeCoinName: baseCoin.name,
      wallet: wallet.id,
      network: network.id,
      sequenceId: transfer.sequenceId,
      amount: input.amount,
      usdAmount: 0,
      fee: 0,
      status: BitgoComponent.stateToStatusMap[transfer.state],
      entries: [],
    };
  }

  public getAvailableNetworks(): PubicBitgoNetwork[] {
    return Object.values(this.configMap.networks).map((network) => ({
      network: network.id,
      coins: Object.values(network.coins),
    }));
  }

  public async processTransferEvent(data: TransferEventBody): Promise<unknown> {
    if (data.type !== 'transfer') return;
    this.logger.info(`Processing new transfer event: ${data.type} ${data.hash}`);
    console.log('EVENT DATA', data);
    const transfer = await this.get<BitgoTransfer>(
      `/${data.coin}/wallet/${data.wallet}/transfer/${data.hash}`,
    );
    console.log('TRANSFER', transfer);
    return this.processTransfer(transfer);
  }

  async checkTransfer(input: CheckTransferInput): Promise<ProcessTransferResponse> {
    const network = this.configMap.networks[input.network];
    if (!network) throw new Error(`Network ${input.network} is not supported`);
    const walletIds =
      input.type === 'Withdraw'
        ? [network.withdrawWallet?.id].filter((id) => id)
        : Array.from(network.depositWalletsIds);
    if (!walletIds.length)
      throw new Error(`${input.type} wallet in ${input.network} is not configured`);
    let walletIndex = 0;
    let transfer: BitgoTransfer | null = null;
    await doWhilst(
      async () => {
        const walletId = walletIds[walletIndex];
        transfer = await this.get<BitgoTransfer>(
          `/${input.coin}/wallet/${walletId}/transfer/${input.txid}`,
        ).catch((err) => {
          this.logger.warn(`Get transfer error (${walletId}): ${err.message}`);
          return null;
        });
        walletIndex++;
      },
      async () => !transfer && walletIndex < walletIds.length,
    );

    if (!transfer) return { code: ProcessTransferResult.UnknownTx };
    return this.processTransfer(transfer);
  }

  private async processTransfer(transfer: BitgoTransfer): Promise<ProcessTransferResponse> {
    const wallet = this.configMap.wallets[transfer.wallet];
    if (!wallet) {
      this.logger.warn(`Unknown wallet ${transfer.wallet}`);
      return { code: ProcessTransferResult.UnknownWallet };
    }

    const network = this.configMap.networks[wallet.network];
    const isDepositWallet = network.depositWalletsIds.has(wallet.id);
    const isWithdrawWallet = network.withdrawWallet?.id === wallet.id;
    const rootAddressEntry = transfer.entries.find(({ address }) => address === wallet.rootAddress);

    const baseCoin = this.BaseCoins[wallet.network];
    const coin = baseCoin.id === transfer.coin ? baseCoin : this.configMap.coins[transfer.coin];

    const isFeeEntry = transfer.entries.length === 1 && transfer.coin === baseCoin.id;
    const isGasTankTransfer = network.gasTank
      ? transfer.entries.some((entry) => entry.address === network.gasTank)
      : false;

    this.logger.debug(`TRANSFER WALLET GAS TANK: ${network.gasTank}`);
    const addresses = transfer.entries.map((entry) => entry.address);
    this.logger.debug(
      `IS GAS TANK ADDRESS ${addresses.includes(network.gasTank ?? '')} / ${isGasTankTransfer}`,
    );

    if (!coin) {
      this.logger.warn('Unsupported token transfer');
      return { code: ProcessTransferResult.UnsupportedCoin };
    }

    const { id, txid, type, sequenceId, feeString, payGoFeeString } = transfer;

    const labeledEntries = transfer.entries.filter(
      ({ label, value, failed }) => label && value && !failed,
    );

    if (type === 'receive' && !labeledEntries.length)
      return { code: ProcessTransferResult.MissingDepositAddress };

    if (type === 'receive' && isGasTankTransfer) {
      this.logger.info('Gas tank transfer detected. Ignoring transfer');
      return { code: ProcessTransferResult.InternalTx };
    }

    const isSolDeposit = type === 'receive' && wallet.network === 'SOL';

    const entries = await mapSeries(labeledEntries, async (entry: BitgoTransferEntry) => {
      const { valueString, label } = entry;
      const amount = +formatUnits(valueString, coin.decimals);
      const usdAmount = transfer.usdRate ? floor(amount / transfer.usdRate, 2) : 0;
      const { address, memo } = BitgoComponent.parseAddress(network.id, entry.address);
      const originalAddress = isSolDeposit
        ? await this.getOriginalAddress({ wallet: wallet.id, coin: coin.id, label: <string>label })
        : null;
      if (originalAddress) {
        this.logger.debug(
          `Original deposit address detected: ${originalAddress?.address ?? 'N/A'}`,
        );
      }
      return <TransactionEntry>{
        label,
        address: originalAddress?.address ?? address,
        memo,
        amount,
        usdAmount,
      };
    });

    const valueString =
      type === 'receive' ? transfer.baseValueWithoutFeesString : transfer.valueString;
    const amount = +formatUnits(valueString, coin.decimals);
    const usdAmount = transfer.usdRate ? floor(amount * transfer.usdRate, 2) : 0;
    const fee = plus(
      formatUnits(feeString, baseCoin.decimals),
      formatUnits(payGoFeeString, baseCoin.decimals),
    );

    if (type === 'receive' && !amount) return { code: ProcessTransferResult.ZeroAmount };

    const payload: TransactionResponse = {
      id,
      txid,
      coin: coin.id,
      coinName: coin.name,
      feeCoinName: baseCoin.name,
      wallet: wallet.id,
      network: wallet.network,
      amount,
      usdAmount,
      fee,
      sequenceId,
      status: BitgoComponent.stateToStatusMap[transfer.state],
      entries,
    };

    let response: ProcessTransferResponse = { code: ProcessTransferResult.UnknownTx };
    let txType: 'Deposit' | 'Withdraw' | 'Consolidation' | 'Unknown' = 'Unknown';
    if (type === 'receive' && isDepositWallet) {
      txType = 'Deposit';
      this.logger.info('Processing deposit');
      response = await this.betswap.processBitgoDeposit<ProcessTransferResponse>(payload);
    } else if (type === 'send' && isWithdrawWallet && sequenceId) {
      this.logger.info('Processing withdrawal');
      txType = 'Withdraw';
      response = await this.betswap.processBitgoWithdrawal<ProcessTransferResponse>(payload);
    } else if ((type === 'send' && rootAddressEntry) || (!rootAddressEntry && isFeeEntry)) {
      txType = 'Consolidation';
      this.logger.info('Processing consolidation transfer');
      response = await this.consolidationManager.processFundsTransfer(payload, transfer.entries);
    }
    this.logger.info(`Transfer ${txid} handled: ${response.code}`);
    return {
      ...response,
      type: txType,
    };
  }

  private parseConfig(config: BitgoConfig): BitgoConfigMap {
    const { depositWallets, withdrawWallets, enabledCoins } = config;

    const networksMap: { [id: string]: BitgoNetwork } = {};
    const coinsMap: { [id: string]: BitgoCoin } = {};

    enabledCoins.forEach(({ network, coins, gasTank }) => {
      networksMap[network] = {
        id: network,
        depositWallet: null,
        withdrawWallet: null,
        coins: {},
        depositWalletsIds: new Set<string>(),
        gasTank: gasTank ?? null,
      };
      coins.forEach((coin) => {
        coin.withdraw = coin.withdraw ?? true;
        coin.deposit = coin.deposit ?? true;
        networksMap[network].coins[coin.id] = coin as BitgoCoin;
        coinsMap[coin.id] = coin as BitgoCoin;
      });
    });

    const walletsMap: { [id: string]: BitgoWallet } = {};
    depositWallets.forEach((wallet) => {
      walletsMap[wallet.id] = wallet;
      const network = networksMap[wallet.network];
      if (!network) return this.logger.warn(`No network ${wallet.network} is registered`);
      if (!wallet.legacy) network.depositWallet = wallet;
      network.depositWalletsIds.add(wallet.id);
    });
    withdrawWallets.forEach((wallet) => {
      walletsMap[wallet.id] = wallet;
      const network = networksMap[wallet.network];
      if (!network) return this.logger.warn(`No network ${wallet.network} is registered`);
      networksMap[wallet.network].withdrawWallet = wallet;
    });

    return {
      coins: coinsMap,
      wallets: walletsMap,
      networks: networksMap,
    };
  }

  private async getSystemInfo(): Promise<SystemInfoResponse> {
    const cached = await this.cache.get<SystemInfoResponse>('BITGO_SYSTEM_INFO');
    if (cached) return cached;
    if (!this.systemInfoDefer) {
      this.systemInfoDefer = new Deferred();
      this.fetchSystemInfo().then(async (info) => {
        this.systemInfoDefer?.resolve(info);
        this.systemInfoDefer = null;
        return this.cache.set('BITGO_SYSTEM_INFO', info);
      });
    }
    return this.systemInfoDefer.promise as Promise<SystemInfoResponse>;
  }

  private async fetchSystemInfo(): Promise<SystemInfoResponse> {
    this.logger.info(`Fetching system information`);
    const networks = await mapLimit(this.configMap.networks, 3, async (network: BitgoNetwork) => {
      // get gas tank balance
      const baseCoin = this.BaseCoins[network.id];
      const gasTankBalance = await this.getGasTankBalance(baseCoin);
      const { id, depositWallet, withdrawWallet, depositWalletsIds } = network;
      const legacyWallets = Array.from(depositWalletsIds)
        .map((id) => this.configMap.wallets[id])
        .filter((wallet) => wallet.legacy);

      const legacyPromise = mapSeries(legacyWallets, async (wallet: BitgoWallet) => {
        return {
          wallet: wallet,
          balance: await this.getWalletBalance(wallet),
        };
      });

      const [depositBalance, withdrawBalance, legacyItems] = await Promise.all([
        depositWallet ? this.getWalletBalance(depositWallet) : [],
        withdrawWallet ? this.getWalletBalance(withdrawWallet) : [],
        legacyPromise,
      ]);

      // format result
      return {
        network: id,
        gasTank: {
          coin: baseCoin.name,
          balance: gasTankBalance,
        },
        deposit: {
          wallet: depositWallet?.id ?? null,
          balance: depositBalance,
        },
        legacy: legacyItems,
        withdraw: {
          wallet: withdrawWallet?.id ?? null,
          balance: withdrawBalance,
        },
      };
    });

    return { networks };
  }

  private async getOperationInfo(input: OperationInput): Promise<OperationInfoResponse> {
    const network = this.configMap.networks[input.network];
    if (!network) throw new Error(`Network ${input.network} is not supported`);
    if (!network.withdrawWallet)
      throw new Error(`Withdraw wallet in ${input.network} is not configured`);
    const wallet = network.withdrawWallet;
    const coin = network.coins[input.coin];
    if (!coin) throw new Error(`Coin ${input.coin} not found`);

    const baseCoin = this.BaseCoins[network.id];
    const decimals = baseCoin?.decimals ?? 18;

    const rate = await this.getRate(baseCoin?.name);
    const fee = await this.get<GetFeeResponse>(`/${coin.id}/tx/fee`);
    const walletResponse = await this.get<GetWalletResponse>(`/${coin.id}/wallet/${wallet.id}`);
    const gasTankBalance = await this.getFeeBalance(wallet);

    const feeValue =
      fee.feeEstimate ?? fee.fee?.toString() ?? fee.feeData?.lamportsPerSignature ?? '0';
    const feeEstimate = formatUnits(feeValue, decimals);
    const walletBalance = formatUnits(walletResponse.spendableBalanceString, coin.decimals);

    return {
      walletBalance,
      feeEstimate,
      feeEstimateUsd: ceil(multiply(+feeEstimate, rate), 2),
      gasTankBalance,
      gasTankBalanceUsd: ceil(multiply(+gasTankBalance, rate), 2),
    };
  }

  private async getFeeEstimate(input: OperationInput): Promise<FeeEstimateResponse> {
    const network = this.configMap.networks[input.network];
    if (!network) throw new Error(`Network ${input.network} is not supported`);
    if (!network.withdrawWallet)
      throw new Error(`Withdraw wallet in ${input.network} is not configured`);
    const coin = network.coins[input.coin];
    if (!coin) throw new Error(`Coin ${input.coin} not found`);
    const fee = await this.get<GetFeeResponse>(`/${coin.id}/tx/fee`);
    const baseCoin = this.BaseCoins[network.id];
    const rate = await this.getRate(baseCoin?.name);
    const decimals = baseCoin?.decimals ?? 18;
    const feeValue =
      fee.feeEstimate ??
      (fee.feePerKb && Math.floor(fee.feePerKb * 0.4))?.toString() ??
      fee.fee.toString();
    const feeEstimate = formatUnits(feeValue, decimals);
    const feeEstimateUsd = ceil(multiply(+feeEstimate, rate), 2);
    return { baseCoin: baseCoin.name, feeEstimate, feeEstimateUsd };
  }

  private async getFeeBalance(wallet: BitgoWallet): Promise<string> {
    const baseCoin = this.BaseCoins[wallet.network];
    if (!baseCoin) throw new Error(`Base token ${wallet.coin} is not supported`);
    return baseCoin.gasTank
      ? <string>await this.getGasTankBalance(baseCoin)
      : this.getBaseCoinBalance(wallet);
  }

  private async getGasTankBalance(baseCoin: BaseCoin): Promise<string | null> {
    if (!baseCoin.gasTank) return null;
    const { balance } = await this.get<{ balance: string }>(
      `/${baseCoin.id}/enterprise/${this.config.enterpriseId}/feeAddressBalance`,
    );
    return formatUnits(balance, baseCoin.decimals);
  }

  private async getBaseCoinBalance(wallet: BitgoWallet): Promise<string> {
    const baseCoin = this.BaseCoins[wallet.network];
    const { spendableBalanceString } = await this.get<GetWalletResponse>(
      `/${baseCoin.id}/wallet/${wallet.id}`,
    );
    return formatUnits(spendableBalanceString, baseCoin.decimals);
  }

  private async getWalletBalance(wallet: BitgoWallet): Promise<PublicCoinBalance[]> {
    const walletInfo = await this.get<GetWalletResponse>(`/${wallet.coin}/wallet/${wallet.id}`, {
      params: { allTokens: true },
    });

    const baseCoin = this.BaseCoins[wallet.network];
    const baseCoinBalance: PublicCoinBalance = {
      id: baseCoin.id,
      name: baseCoin.name,
      totalBalance: formatUnits(walletInfo.balanceString, baseCoin.decimals),
      spendableBalance: formatUnits(walletInfo.spendableBalanceString, baseCoin.decimals),
    };

    const network = this.configMap.networks[wallet.network];
    const coins = await mapLimit(network.coins, 4, async (coin: BitgoCoin) => {
      const { id, name } = coin;
      const isBaseCoin = coin.id === baseCoin.id;
      if (isBaseCoin) {
        const totalBalance = formatUnits(walletInfo.balanceString, coin.decimals);
        const spendableBalance = formatUnits(walletInfo.spendableBalanceString, coin.decimals);
        return { id, name, totalBalance, spendableBalance };
      }

      const walletToken = walletInfo.tokens[id];
      if (!walletToken || !+walletToken.balanceString) {
        return { id, name, totalBalance: '0', spendableBalance: '0' };
      }
      const { spendableBalanceString, balanceString } = await this.get<GetWalletResponse>(
        `/${coin.id}/wallet/${wallet.id}`,
      );
      const totalBalance = formatUnits(balanceString, coin.decimals);
      const spendableBalance = formatUnits(spendableBalanceString, coin.decimals);
      return { id, name, totalBalance, spendableBalance } as PublicCoinBalance;
    });

    const head = network.coins[baseCoin.id] ? [] : [baseCoinBalance];
    return head.concat(coins);
  }

  private async getRate(code: string) {
    if (!code) return 0;
    const result = await this.currency.getRate({ code, isCrypto: true }).catch(() => null);
    return result?.rate ?? 0;
  }

  private async getOriginalAddress(input: {
    wallet: string;
    coin: string;
    label: string;
  }): Promise<BitgoAddress | null> {
    const url = `/${input.coin}/wallet/${input.wallet}/addresses`;
    const regexp = new RegExp(
      `${input.coin} token account associated to (?<originalLabel>USER_\\d+)$`,
    );
    const match = input.label.match(regexp);
    if (!match) return null;
    const { originalLabel } = match.groups as { originalLabel: string };
    let prevId: string | null = null;
    return await doWhilst(
      async () => {
        const params = omitBy({ labelContains: originalLabel, prevId }, isNil);
        const batch = await this.get<BitgoAddressesResponse>(url, { params });
        const address = batch.addresses.find(({ label }) => originalLabel === label);
        prevId = batch.nextBatchPrevId ?? null;
        return address ?? null;
      },
      async (address: BitgoAddress | null) => prevId && !address,
    );
  }

  initiateConsolidation(input: OperationInput) {
    const network = this.configMap.networks[input.network];
    if (!network) throw new Error(`Network ${input.network} not found`);

    const baseCoin = this.BaseCoins[input.network];
    const coin = baseCoin.id === input.coin ? baseCoin : network.coins[input.coin];
    if (!coin) throw new Error(`Coin ${input.coin} not found`);
    let wallet = network.depositWallet;
    if (input.legacy) {
      const walletId = Array.from(network.depositWalletsIds).find(
        (id) => this.configMap.wallets[id]?.legacy,
      );
      if (!walletId) throw new Error(`${input.network} has no registered legacy wallet`);
      wallet = this.configMap.wallets[walletId];
    } else if (!network.depositWallet)
      throw new Error(`${input.network} has no registered deposit wallet`);

    return this.consolidationManager.initiateConsolidation(<BitgoWallet>wallet, coin);
  }

  async sendToMany(
    walletId: string,
    coin: BitgoCoin,
    recipients: BitgoRecipient[],
    separate: boolean = false,
  ): Promise<BitgoTransfer[]> {
    const wallet = this.configMap.wallets[walletId];
    const processedRecipients = recipients.map(({ amount, address }) => ({
      address,
      amount: parseUnits(amount.toString(), coin.decimals).toString(),
    }));
    if (!separate) {
      const transfer = await this.post<BitgoTransfer>(`/${coin.id}/wallet/${walletId}/sendmany`, {
        recipients: processedRecipients,
        walletPassphrase: wallet.passphrase,
      });
      return [transfer];
    }

    return mapSeries(recipients, async (recipient: BitgoRecipient) =>
      this.post<BitgoTransfer>(`/${coin.id}/wallet/${walletId}/sendcoins`, {
        address: recipient.address,
        amount: recipient.amount,
        walletPassphrase: wallet.passphrase,
      }),
    );
  }

  async consolidateWallet(walletId: string, coin: BitgoCoin, addresses: string[]) {
    const wallet = this.configMap.wallets[walletId];
    const result = await this.post(`/${coin.id}/wallet/${walletId}/consolidateAccount`, {
      consolidateAddresses: addresses,
      walletPassphrase: wallet.passphrase,
    });
    console.log(result);
  }

  static parseAddress(
    network: string,
    rawAddress: string,
  ): { address: string; memo: string | null } {
    const memoField = NetworkAddressMemoFields.get(network);
    if (!memoField) return { address: rawAddress, memo: null };
    const [address, memo = null] = rawAddress.split(`?${memoField}=`);
    return { address, memo };
  }

  static stateToStatusMap = {
    [BitgoTransferState.Unconfirmed]: TransactionStatus.Pending,
    [BitgoTransferState.PendingApproval]: TransactionStatus.Pending,
    [BitgoTransferState.Signed]: TransactionStatus.Pending,
    [BitgoTransferState.Confirmed]: TransactionStatus.Confirmed,
    [BitgoTransferState.Failed]: TransactionStatus.Failed,
    [BitgoTransferState.Rejected]: TransactionStatus.Failed,
    [BitgoTransferState.Removed]: TransactionStatus.Failed,
  };
}
