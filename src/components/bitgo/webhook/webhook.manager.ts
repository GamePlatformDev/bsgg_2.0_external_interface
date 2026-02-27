import { BitgoComponent, BitgoWallet } from '@bsgg/components/bitgo';
import { Logger } from '@bsgg/lib/logger';
import { mapLimit, mapSeries } from 'async';
import { AxiosInstance } from 'axios';
import { forOwn } from 'lodash';

import { AllTokenNetworks, ConfirmationsCount } from '../bitgo.constants';
import {
  BitgoWebhook,
  BitgoWebhooksResponse,
  BitgoWebhookType,
  WebhookPayload,
} from './webhook.types';

export class WebhookManager {
  private readonly bitgo: BitgoComponent;
  private readonly bitgoCli: AxiosInstance;
  private readonly logger: Logger;
  private readonly url: string;

  constructor(bitgo: BitgoComponent, client: AxiosInstance, webhookUrl: string) {
    this.bitgo = bitgo;
    this.bitgoCli = client;
    this.url = webhookUrl;
    this.logger = new Logger('Bitgo WM');
  }

  async init() {
    const wallets = Object.values(this.bitgo.wallets);
    await mapSeries(wallets, async (wallet: BitgoWallet) => {
      const allToken = AllTokenNetworks.has(wallet.network);
      const coins = this.getWalletCoins(wallet);
      const payload: WebhookPayload = {
        type: BitgoWebhookType.Transfer,
        url: this.url,
        numConfirmations: ConfirmationsCount[wallet.network] ?? 5,
        listenFailureStatuses: false,
        allToken,
      };
      await mapLimit(coins, 3, async (coin: string) => {
        try {
          await this.ensureWebhook(wallet.id, coin, payload);
        } catch (err) {
          const { type } = payload;
          this.logger.error(
            `Wallet ${wallet.id} ${coin} ${type} webhook error: ${(err as Error).message}`,
          );
        }
      });
    });
    this.logger.info('Webhooks initialized');
  }

  async ensureWebhook(wallet: string, coin: string, body: WebhookPayload) {
    const url = `/${coin}/wallet/${wallet}/webhooks`;
    const {
      data: { webhooks },
    } = await this.bitgoCli.get<BitgoWebhooksResponse>(url);
    const webhook = webhooks.find((w) => w.url === body.url && w.type === body.type);
    const isValid = webhook ? this.validateWebhook(webhook, body) : true;
    if (webhook && isValid) {
      const { type } = webhook;
      this.logger.info(`Wallet ${wallet} ${coin} ${type} webhook exists and valid: ${webhook.id}`);
      return;
    }
    if (webhook) await this.removeWebhook(webhook);
    await this.createWebhook(wallet, coin, body);
  }

  async createWebhook(
    wallet: string,
    coin: string,
    webhookPayload: WebhookPayload,
  ): Promise<BitgoWebhook> {
    const endpoint = `/${coin}/wallet/${wallet}/webhooks`;
    const { data: webhook } = await this.bitgoCli.post<BitgoWebhook>(endpoint, webhookPayload);
    this.logger.info(`Wallet ${wallet} ${coin} ${webhook.type} webhook created: ${webhook.id}`);
    return webhook;
  }
  async removeWebhook(webhook: BitgoWebhook) {
    const { id, url, type, walletId, coin } = webhook;
    const endpoint = `/${coin}/wallet/${walletId}/webhooks`;
    await this.bitgoCli.delete(endpoint, { data: { id, url, type } });
    this.logger.info(`Wallet ${walletId} ${coin} ${type} webhook removed: ${id}`);
  }

  private validateWebhook(webhook: BitgoWebhook, payload: WebhookPayload): boolean {
    return (
      webhook.numConfirmations === payload.numConfirmations && webhook.allToken === payload.allToken
    );
  }

  private getWalletCoins(wallet: BitgoWallet): string[] {
    const allToken = AllTokenNetworks.has(wallet.network);
    if (allToken) return [wallet.coin];
    const network = this.bitgo.networks[wallet.network];
    if (!network) return [];
    const coins = new Set([wallet.coin]);
    forOwn(network.coins, (coin) => {
      coins.add(coin.id);
    });
    const array = Array.from(coins);
    if (array.length > 10) {
      const skipped = array.slice(10);
      this.logger.warn(
        `Webhook limit exceeded for wallet ${wallet.id}. Skipping coins: ${skipped.join(', ')}`,
      );
    }
    return array.slice(0, 10);
  }
}
