import {
  BITGO_PAY_RESPONSE_INTERNAL,
  BITGO_REQUEST,
  BITGO_WITHDRAWAL_RESPONSE_INTERNAL,
  BitgoPayRpcCommands,
} from '@bsgg/components/bitgo/bitgo.constants';
import { BitgoInterface } from '@bsgg/components/bitgo/bitgo.interface';
import {
  CreateAddressResponse,
  TransactionCallbackBody,
  TxResponse,
  WithdrawFromWalletResponse,
} from '@bsgg/components/bitgo/bitgo.types';
import { RabbitmqComponent } from '@bsgg/components/oddin';
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/rabbitmq/rabbitmq.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios from 'axios';

export class BitgoComponent implements BitgoInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private readonly bitgoWebhookBaseUrl: string;
  private readonly bitgoDepositWallets: {
    COIN: string;
    WALLET_ID: string;
    WALLET_PASSPHRASE: string;
  }[];
  private readonly bitgoWallet: string;
  private readonly bitgoWalletPassphrase: string;
  private readonly bitgoEnabledCoins: string[];
  private readonly bitgoEnabledNetworks: string[];
  private apiKey: string;
  private httpClient = axios.create();

  private commandHandlers = {
    [BitgoPayRpcCommands.CallBackHandler]: this.callBackHandler,
    [BitgoPayRpcCommands.CreateAddress]: this.createAddress,
    [BitgoPayRpcCommands.Withdrawal]: this.withdrawFromWallet,
    [BitgoPayRpcCommands.QueryBitgoAvailableCurrencies]: this.queryBitgoAvailableCurrencies,
    [BitgoPayRpcCommands.QueryBitgoAvailableNetworks]: this.queryBitgoAvailableNetworks,
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Bitgo');
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get('bitgo.apiKey');
    this.bitgoWebhookBaseUrl = config.get('bitgo.webhookBaseUrl');
    this.httpClient.defaults.baseURL = config.get('bitgo.baseURL');
    this.bitgoDepositWallets = JSON.parse(config.get('bitgo.bitgoDepositWallets'));
    this.bitgoWallet = config.get('bitgo.bitgoWallet');
    this.bitgoWalletPassphrase = config.get('bitgo.bitgoWalletPassphrase');
    this.bitgoEnabledCoins = JSON.parse(config.get('bitgo.bitgoEnabledCoins'));
    this.bitgoEnabledNetworks = JSON.parse(config.get('bitgo.bitgoEnabledNetworks'));

    this.httpClient.interceptors.request.use((config) => {
      config.headers['Authorization'] = `Bearer ${this.apiKey}`;
      return config;
    });
    Object.keys(this.commandHandlers).forEach((key) => {
      this.commandHandlers[key] = this.commandHandlers[key].bind(this);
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
      });
    }
  }

  async init() {
    await this.rabbitmq.setup(BITGO_REQUEST);
    await this.rabbitmq.setup(BITGO_PAY_RESPONSE_INTERNAL);
    await this.rabbitmq.setup(BITGO_WITHDRAWAL_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(BITGO_PAY_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Bitgo]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(BITGO_WITHDRAWAL_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Bitgo]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(BITGO_REQUEST, async (message: IncomingMessage) => {
      const { payload, replyTo } = message as IncomingRpcMessage;
      const { id, cmd = '' } = payload;
      if (!replyTo) {
        this.logger.warn(this.logMessage(cmd, id, 'with no replyTo skipped'));
        return;
      }

      this.logger.info(this.logMessage(cmd, id, 'Incoming rpc call'));

      let data: unknown;
      try {
        data = await this.handleMessage(payload);
        this.logger.debug(this.logMessage(cmd, id, 'handled'));
      } catch (error) {
        console.log(`Message handle error: ${(error as Error).message}`);
        this.logger.info(`Message handle error: ${(error as Error).message}`);
        data = { error: (error as Error).message };
      }

      await this.rabbitmq.publish('', replyTo, { id, cmd, data });
      this.logger.info(this.logMessage(cmd, id, `published to ${replyTo}`));
    });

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

  private logMessage(cmd: string, id: string, msg: string) {
    return `Message ${cmd}(${id}) ${msg}`;
  }

  /**
   * The function `handleMessage` handles incoming RPC messages by executing the corresponding command handler or returning
   * an error if the command is unknown.
   * @param {RpcMessagePayload} payload - The `payload` parameter is an object that represents a message payload for a
   * remote procedure call (RPC). It contains the following properties:
   * @returns The function `handleMessage` returns either the result of calling the command handler function corresponding
   * to the given payload command, or an object with an error message if there is no handler for the command.
   */
  private async handleMessage(payload: RpcMessagePayload): Promise<unknown> {
    const handler = this.commandHandlers[payload.cmd];

    if (handler) {
      return handler(...Object.values(payload.data));
    } else {
      return { error: `Unknown command ${payload.cmd}` };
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
   * @param coin
   * @param label
   * @returns a Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that is an array of Address objects and a "label" property that is a
   * string.
   */
  public async createAddress(
    coin: string,
    label: string,
  ): Promise<{
    status: string;
    message: {
      data: CreateAddressResponse;
    };
  }> {
    const WALLET_ID = this.bitgoDepositWallets.find((wallet) => wallet.COIN === coin)?.WALLET_ID;
    const endpoint = `/${coin}/wallet/${WALLET_ID}/address`;
    console.log(endpoint, 'endpoint');
    const res = await this.post<CreateAddressResponse>(endpoint, {
      label,
    });
    console.log(res, 'res');
    return {
      status: 'success',
      message: {
        data: res,
      },
    };
  }

  /**
   * This function creates a withdraw transaction from a wallet to a specified address.
   * @param coin
   * @param amount
   * @param receivingAddress
   * @returns a Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that is an array of Address objects and a "label" property that is a
   * string.
   */
  public async withdrawFromWallet(
    coin: string,
    amount: number,
    receivingAddress: string,
  ): Promise<{
    status: string;
    message: {
      data: WithdrawFromWalletResponse;
    };
  }> {
    const WALLET_ID = this.bitgoDepositWallets.find((wallet) => wallet.COIN === coin)?.WALLET_ID;
    const endpoint = `/${coin}/wallet/${WALLET_ID}/sendcoins`;
    const res = await this.post<WithdrawFromWalletResponse>(endpoint, {
      address: receivingAddress,
      amount: `${amount * 1e8}`,
      walletPassphrase: this.bitgoWalletPassphrase,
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

  public async sendTrade(coin: string, amount: string): Promise<boolean> {
    const endpoint = `api/prime/trading/v1/accounts/${this.bitgoWallet}/orders`;
    try {
      const res = await this.post(endpoint, {
        type: 'market',
        product: `${coin}-TUSD*`,
        side: 'sell',
        quantity: amount,
        quantityCurrency: coin,
      });
      console.log(res);
      return true;
    } catch (e) {
      console.log(e);
      return false;
    }
  }

  public async checkTradeStatus(coin: string, orderId: string): Promise<boolean> {
    const endpoint = `/api/prime/trading/v1/accounts/${this.bitgoWallet}/orders/${orderId}`;
    try {
      let orderStatus = false;
      while (!orderStatus) {
        const res: {
          status: string;
        } = await this.get(endpoint);
        if (res.status === 'completed') {
          orderStatus = true;
        } else {
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      }
      return true;
    } catch (e) {
      console.log(e);
      return false;
    }
  }

  public async queryBitgoAvailableCurrencies(): Promise<string[]> {
    return this.bitgoEnabledCoins;
  }

  public async queryBitgoAvailableNetworks(): Promise<string[]> {
    return this.bitgoEnabledNetworks;
  }

  public async callBackHandler(data: TransactionCallbackBody): Promise<unknown> {
    this.logger.info(`[Bitgo]: Callback received for ${data.hash}`);
    const endpoint = `/${data.coin}/wallet/${data.wallet}/transfer/${data.hash}`;
    const res: any = await this.get(endpoint);

    const { entries, coin, wallet, state, txid } = res;

    const responseData = {
      amount: entries[1].value,
      address: entries[1].address,
      coin,
      wallet,
      hash: txid,
      status: state,
    };

    return await this.rabbitmq.publish('', 'bitgo.webhook', responseData, {});
  }
}
