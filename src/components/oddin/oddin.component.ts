import {
  ODDIN_REQUEST,
  ODDIN_REQUEST_BACKEND, ODDIN_RESPONSE,
  ODDIN_RESPONSE_INTERNAL,
  OddinRpcCommands
} from '@bsgg/components/oddin/oddin.constants';
import { OddinInterface } from '@bsgg/components/oddin/oddin.interface';
import {CreditUserResponse, DebitUserBody, DebitUserResponse, UserDetails} from '@bsgg/components/oddin/oddin.types';
import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import {
  IncomingMessage,
  IncomingRpcMessage, MessagePayload,
  RpcMessagePayload,
} from '@bsgg/components/rabbitmq/rabbitmq.types';
import { SignData } from '@bsgg/components/savvix-pay/savvix-pay.types';
import { Logger } from '@bsgg/lib/logger';
import axios from 'axios';
import { createHash } from 'crypto';
import * as EC from 'elliptic';
import console from "console";
import { v4 as uuid } from 'uuid';

const ec = new EC.ec('secp256k1');

export class OddinComponent implements OddinInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiKey: string;
  private privateKey: string;
  private httpClient = axios.create();
  //
  // private commandHandlers = {
  //   [SavvixPayRpcCommands.CreateGenericAddress]: this.createGenericAddress,
  //   [SavvixPayRpcCommands.GetAllAddresses]: this.getAllAddresses,
  //   [SavvixPayRpcCommands.GetAllDepositRecords]: this.getAllDepositRecords,
  //   [SavvixPayRpcCommands.SubmitDepositRequest]: this.submitDepositRequest,
  //   [SavvixPayRpcCommands.GetAllDepositRequests]: this.getAllDepositRequests,
  //   [SavvixPayRpcCommands.CreateWithdrawal]: this.createWithdrawal,
  //   [SavvixPayRpcCommands.GetAllWithdrawalOrders]: this.getAllWithdrawalOrders,
  //   [SavvixPayRpcCommands.GetAllGatheringDetails]: this.getAllGatheringDetails,
  //   [SavvixPayRpcCommands.ResendCallback]: this.resendCallback,
  //   [SavvixPayRpcCommands.CheckGasTankBalance]: this.checkGasTankBalance,
  //   [SavvixPayRpcCommands.CheckSupportNetwork]: this.checkSupportNetwork,
  //   [SavvixPayRpcCommands.QueryBalances]: this.queryBalances,
  //   [SavvixPayRpcCommands.QuerySupportedCurrencies]: this.querySupportedCurrencies,
  // };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Oddin');
    this.rabbitmq = rabbitmq;
    // this.httpClient.defaults.baseURL = config.get('oddin.baseURL');

    this.httpClient.interceptors.request.use((config) => {
      config.headers['X-API-KEY'] = this.apiKey;
      if (config.method === 'post') {
        config.data['signature'] = this.signData(config.data);
      }
      return config;
    });
    // Object.keys(this.commandHandlers).forEach((key) => {
    //   this.commandHandlers[key] = this.commandHandlers[key].bind(this);
    // });
  }

  async init() {
    await this.rabbitmq.setup(ODDIN_REQUEST);
    await this.rabbitmq.setup(ODDIN_RESPONSE_INTERNAL);
    await this.rabbitmq.setup(ODDIN_REQUEST_BACKEND);
    await this.rabbitmq.setup(ODDIN_RESPONSE);
    await this.rabbitmq.consume(ODDIN_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Oddin]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(ODDIN_RESPONSE, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Oddin]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(ODDIN_REQUEST, async (message: IncomingMessage) => {
      const { payload, replyTo } = message as IncomingRpcMessage;
      const { id, cmd = '' } = payload;

      if (!replyTo) {
        this.logger.warn(this.logMessage(cmd, id, 'with no replyTo skipped'));
        return;
      }

      this.logger.info(this.logMessage(cmd, id, 'Incoming rpc call'));

      let data: unknown | Error;
      try {
        data = await this.handleMessage(payload);
        this.logger.debug(this.logMessage(cmd, id, 'handled'));
      } catch (error) {
        this.logger.info(`Message handle error: ${(error as Error).message}`);
        data = { error: (error as Error).message };
      }

      await this.rabbitmq.publish('', replyTo, { id, cmd, data });
      this.logger.info(this.logMessage(cmd, id, `published to ${replyTo}`));
    });

    this.logger.info('RPC server is up and running');
  }

  private logMessage(cmd: string, id: string, msg: string) {
    return `Message ${cmd}(${id}) ${msg}`;
  }

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown | Error> {
    // const handler = this.commandHandlers[payload.cmd];

    // if (handler) {
    //   return handler(...Object.values(payload.data));
    // } else {
    return { error: `Unknown command ${payload.cmd}` };
    // }
  }

  /**
   * This function signs data using a private key and returns the signature in hexadecimal format.
   * @param {SignData} data - The `data` parameter is an object of type `SignData` that contains the data to be signed. The
   * specific properties of this object are not shown in the code snippet, but they would likely include information such
   * as the message to be signed, the sender's public key, and any additional metadata
   * @returns a string which is the signature of the hashed message using the private key of the current object. The
   * signature is encoded in hexadecimal format.
   */
  private signData(data: SignData): string {
    const message = JSON.stringify(data);
    const hashed = createHash('sha256').update(message).digest('hex');
    const key = ec.keyFromPrivate(this.privateKey);
    return Buffer.from(key.sign(hashed).toDER(), 'hex').toString('hex');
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
  public async post<T>(endpoint: string, data: SignData): Promise<T> {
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
  public async get<T>(
    endpoint: string,
    params: { order: string; page: number; take: number },
  ): Promise<T> {
    const response = await this.httpClient.get<T>(endpoint, { params });
    return response.data;
  }

  public async getUserDetails(token: string): Promise<UserDetails> {
    try {
      const response = (await this.rabbitmq.rpc(
        ODDIN_REQUEST_BACKEND,
        { cmd: OddinRpcCommands.GetUserByJWT, data: token },
        ODDIN_RESPONSE.queue,
      )) as MessagePayload;
      const data = response.data as { userName: string; id: string };
      // return data as unknown;
      console.info(JSON.stringify(data));

      return {
        currency: 'USD',
        errorCode: 0,
        expirationSeconds: 0,
        language: 'en',
        nickname: data.userName,
        userId: data.id,
      };
    } catch (e) {
      console.error(e);
      return {
        currency: 'USD',
        errorCode: 1,
        errorMessage: 'User not found or token is invalid',
      };
    }
  }

  public async creditUser(token: string): Promise<CreditUserResponse> {
    return {
      operatorTransactionId: uuid(),
      errorCode: 0,
    };
  }

  public async debitUser(request: DebitUserBody): Promise<DebitUserResponse> {
    try {
      const response = (await this.rabbitmq.rpc(
        ODDIN_REQUEST_BACKEND,
        { cmd: OddinRpcCommands.DebitUser, data: request },
        ODDIN_RESPONSE.queue,
      )) as MessagePayload;
      const data = response.data as unknown as DebitUserResponse;
      // return data as unknown;
      console.info(JSON.stringify(data));

      return {
        errorCode: data.errorCode,
        errorMessage: data.errorMessage,
        operatorTransactionId: data.operatorTransactionId,
      };
    } catch (e) {
      console.error(e);
      return {
        errorCode: -1,
        errorMessage: 'Backend unavailable',
      };
    }
  }
}
