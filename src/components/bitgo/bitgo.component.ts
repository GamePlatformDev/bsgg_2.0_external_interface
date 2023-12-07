import { BetswapComponent } from '@bsgg/components/betswap';
import { BitgoInterface } from '@bsgg/components/bitgo/bitgo.interface';
import {
  CreateAddressInput,
  CreateAddressResponse,
  SingleTransaction,
  TransactionCallbackBody,
  TxResponse,
  WithdrawalInput,
  WithdrawFromWalletResponse,
} from '@bsgg/components/bitgo/bitgo.types';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios from 'axios';

export class BitgoComponent implements BitgoInterface {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;

  private readonly bitgoWebhookBaseUrl: string;
  private readonly bitgoDepositWallets: {
    COIN: string;
    WALLET_ID: string;
    WALLET_PASSPHRASE: string;
    NETWORK: string;
    DECIMALS: number;
  }[];
  private readonly bitgoWithdrawWallets: {
    COIN: string;
    WALLET_ID: string;
    WALLET_PASSPHRASE: string;
    NETWORK: string;
  }[];
  private readonly bitgoEnabledNetworks: string[];
  private apiKey: string;
  private httpClient = axios.create();

  constructor(betswap: BetswapComponent, rpc: RpcComponent) {
    this.logger = new Logger('Bitgo');

    this.rpc = rpc;
    this.betswap = betswap;

    this.apiKey = config.get('bitgo.apiKey');
    this.bitgoWebhookBaseUrl = config.get('bitgo.webhookBaseUrl');
    this.httpClient.defaults.baseURL = config.get('bitgo.baseURL');
    this.bitgoDepositWallets = JSON.parse(config.get('bitgo.bitgoDepositWallets'));
    this.bitgoEnabledNetworks = JSON.parse(config.get('bitgo.bitgoEnabledNetworks'));
    this.bitgoWithdrawWallets = JSON.parse(config.get('bitgo.bitgoWithdrawWallets'));

    this.httpClient.interceptors.request.use((config) => {
      config.headers['Authorization'] = `Bearer ${this.apiKey}`;
      return config;
    });

    this.rpc.registerHandler(RpcCommand.CreateBitgoAddress, (data) =>
      this.createAddress(data as CreateAddressInput),
    );
    this.rpc.registerHandler(RpcCommand.CreateBitgoWithdrawal, (data) =>
      this.createWithdrawal(data as WithdrawalInput),
    );
    this.rpc.registerHandler(RpcCommand.GetBitgoNetworks, () => this.getAvailableNetworks());
    this.rpc.registerHandler(RpcCommand.ResendBitgoCallback, async () => {
      this.logger.warn(`Resend Callback function not implemented`);
      throw new Error('Unable to resend bitgo callback: No method implemented');
    });
  }

  async removeWebhooks() {
    for (const wallet of this.bitgoDepositWallets) {
      const endpoint = `/${wallet.COIN}/wallet/${wallet.WALLET_ID}/webhooks`;
      await this.httpClient.delete(endpoint, {
        data: {
          type: 'transfer',
          url: `${this.bitgoWebhookBaseUrl}/bitgo/webhook`,
        },
      });
    }
  }

  async createWebhooks() {
    for (const wallet of this.bitgoDepositWallets) {
      const endpoint = `/${wallet.COIN}/wallet/${wallet.WALLET_ID}/webhooks`;
      await this.httpClient.post(endpoint, {
        type: 'transfer',
        url: `${this.bitgoWebhookBaseUrl}/bitgo/webhook`,
        numConfirmations: 5,
        listenToFailureStates: true,
        allToken: true,
      });
    }
  }

  async init() {
    this.logger.info('RPC server is up and running');
    try {
      await this.removeWebhooks();
      await this.createWebhooks();
      this.logger.info('Webhooks initialized');
    } catch (error) {
      console.log(`Webhook error: ${(error as Error).message}`);
      this.logger.info(`Webhook error: ${(error as Error).message}`);
    }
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
    const response = await this.httpClient.post<T>(endpoint, data);
    return response.data;
  }

  /**
   * This is an asynchronous function that sends a GET request to an endpoint with specified parameters and returns the
   * response data.
   * @param {string} endpoint - The endpoint is a string that represents the URL of the API endpoint that the HTTP client
   * will send a GET request to.
   * @param params - The `params` parameter is an object that contains three properties: `order`, `page`, and `take`. These
   * properties are used to specify the order in which the data should be returned, the page number of the data to be
   * returned, and the number of items to be returned per page,
   * @returns The `get` method is returning a `Promise` that resolves to a generic type `T`. The actual value returned is
   * the `data` property of the `response` object obtained from making an HTTP GET request to the specified `endpoint` with
   * the given `params`.
   */
  public async get<T>(endpoint: string): Promise<T> {
    const response = await this.httpClient.get<T>(endpoint);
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
  public async createAddress(input: CreateAddressInput): Promise<{
    status: string;
    message: {
      data: CreateAddressResponse;
    };
  }> {
    const { network, label } = input;
    const WALLET = this.bitgoDepositWallets.find((wallet) => wallet.NETWORK === network);
    const endpoint = `/${WALLET?.COIN}/wallet/${WALLET?.WALLET_ID}/address`;
    const res = await this.post<CreateAddressResponse>(endpoint, {
      label,
    });
    return {
      status: 'success',
      message: {
        data: res,
      },
    };
  }

  /**
   * This function creates a withdraw transaction from a wallet to a specified address.
   * @returns a Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that is an array of Address objects and a "label" property that is a
   * string.
   * @param input
   */
  public async createWithdrawal(input: WithdrawalInput): Promise<{
    status: string;
    message: {
      data: WithdrawFromWalletResponse | string;
    };
  }> {
    const { network, withdrawalRequest } = input;
    const wallet = this.bitgoWithdrawWallets.find((wallet) => wallet.NETWORK === network);
    console.log(wallet);
    if (!wallet)
      return {
        status: 'failed',
        message: {
          data: 'Cannot find wallet!',
        },
      };

    const endpoint = `/${withdrawalRequest.api_symbol}/wallet/${wallet.WALLET_ID}/sendcoins`;
    const res = await this.post<WithdrawFromWalletResponse>(endpoint, {
      address: withdrawalRequest.to,
      amount: `${withdrawalRequest.amount}`,
      walletPassphrase: wallet.WALLET_PASSPHRASE,
    });
    return {
      status: 'success',
      message: {
        data: res,
      },
    };
  }

  /**
   * This function creates a gas estimate for a transaction.
   * @param coin
   * @returns a Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that is an array of Address objects and a "label" property that is a
   * string.
   */
  public async getFeeEstimate(coin: string): Promise<{
    status: string;
    message: {
      data: TxResponse;
    };
  }> {
    const endpoint = `/${coin}/tx/fee`;
    const res = await this.get<TxResponse>(endpoint);
    return {
      status: 'success',
      message: {
        data: res,
      },
    };
  }

  public async getAvailableNetworks(): Promise<string[]> {
    return this.bitgoEnabledNetworks;
  }

  public async callBackHandler(data: TransactionCallbackBody): Promise<unknown> {
    this.logger.info(`[Bitgo]: Callback received for ${data.hash}`);
    const endpoint = `/${data.coin}/wallet/${data.wallet}/transfer/${data.hash}`;
    const res: any = await this.get(endpoint);

    const { entries, coin, wallet, state, txid } = res;

    const transaction = entries.filter((entry: SingleTransaction) => entry.label);
    const depositWallet = this.bitgoDepositWallets.filter((wall) => wall.WALLET_ID === wallet);

    const responseData = {
      amount: transaction[0].value / Math.pow(10, depositWallet[0].DECIMALS),
      to_address: transaction[0].address,
      token: coin,
      network: depositWallet[0].NETWORK,
      tx_id: txid,
      status: state,
      type: 'deposit',
    };

    return await this.betswap.processBitgoCallback(responseData);
  }
}
