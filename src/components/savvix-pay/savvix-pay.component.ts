import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/rabbitmq/rabbitmq.types';
import {
  SAVVIX_PAY_REQUEST,
  SAVVIX_PAY_RESPONSE_INTERNAL,
  SavvixPayRpcCommands,
} from '@bsgg/components/savvix-pay/savvix-pay.constants';
import { SavvixPayInterface } from '@bsgg/components/savvix-pay/savvix-pay.interface';
import {
  Address,
  AddressMeta,
  BalanceResponse,
  CurrencyResponse,
  DepositRecord,
  DepositRequest,
  DepositRequestRecord,
  DepositRequestResponseData,
  GasTankBalanceResponse,
  GatheringDetailsResponse,
  NetworkResponse,
  ResendCallbackRequest,
  ResendCallbackResponse,
  SignData,
  TransactionCallbackBody,
  WithdrawalOrder,
  WithdrawalRequest,
  WithdrawalResponse,
} from '@bsgg/components/savvix-pay/savvix-pay.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosResponse } from 'axios';
import { createHash } from 'crypto';
import * as EC from 'elliptic';

const ec = new EC.ec('secp256k1');

export class SavvixPayComponent implements SavvixPayInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiKey: string;
  private privateKey: string;
  private httpClient = axios.create();

  private commandHandlers = {
    [SavvixPayRpcCommands.CreateGenericAddress]: this.createGenericAddress,
    [SavvixPayRpcCommands.GetAllAddresses]: this.getAllAddresses,
    [SavvixPayRpcCommands.GetAllDepositRecords]: this.getAllDepositRecords,
    [SavvixPayRpcCommands.SubmitDepositRequest]: this.submitDepositRequest,
    [SavvixPayRpcCommands.GetAllDepositRequests]: this.getAllDepositRequests,
    [SavvixPayRpcCommands.CreateWithdrawal]: this.createWithdrawal,
    [SavvixPayRpcCommands.GetAllWithdrawalOrders]: this.getAllWithdrawalOrders,
    [SavvixPayRpcCommands.GetAllGatheringDetails]: this.getAllGatheringDetails,
    [SavvixPayRpcCommands.ResendCallback]: this.resendCallback,
    [SavvixPayRpcCommands.CheckGasTankBalance]: this.checkGasTankBalance,
    [SavvixPayRpcCommands.CheckSupportNetwork]: this.checkSupportNetwork,
    [SavvixPayRpcCommands.QueryBalances]: this.queryBalances,
    [SavvixPayRpcCommands.QuerySupportedCurrencies]: this.querySupportedCurrencies,
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('SavvixPay');
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get('savvixPay.apiKey');
    this.privateKey = config.get('savvixPay.privateKey');
    this.httpClient.defaults.baseURL = config.get('savvixPay.baseURL');

    this.httpClient.interceptors.request.use((config) => {
      config.headers['X-API-KEY'] = this.apiKey;
      if (config.method === 'post') {
        config.data['Signature'] = this.signData(config.data);
      }
      return config;
    });
  }

  async init() {
    await this.rabbitmq.setup(SAVVIX_PAY_REQUEST);
    await this.rabbitmq.setup(SAVVIX_PAY_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(SAVVIX_PAY_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[SavvixPay]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(SAVVIX_PAY_REQUEST, async (message: IncomingMessage) => {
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
    const handler = this.commandHandlers[payload.cmd];

    if (handler) {
      return handler(payload.data);
    } else {
      return { error: `Unknown command ${payload.cmd}` };
    }
  }

  private signData(data: SignData): string {
    const message = JSON.stringify(data);
    const hashed = createHash('sha256').update(message).digest('hex');
    const key = ec.keyFromPrivate(this.privateKey);
    return Buffer.from(key.sign(hashed).toDER(), 'hex').toString('hex');
  }

  public post<T>(endpoint: string, data: SignData): Promise<AxiosResponse<T>> {
    return this.httpClient.post<T>(endpoint, data);
  }

  public get<T>(
    endpoint: string,
    params: { order: string; page: number; take: number },
  ): Promise<AxiosResponse<T>> {
    return this.httpClient.get<T>(endpoint, { params });
  }

  public createGenericAddress(
    network: string,
    api_symbol: string,
    label: string[],
  ): Promise<
    AxiosResponse<{
      status: string;
      message: { data: Address[]; label: string };
    }>
  > {
    const endpoint = `${network}/addresses/create`;
    const data = {
      api_symbol,
      label,
      signature: this.signData({ api_symbol, label }),
    };
    return this.post<{ status: string; message: { data: Address[]; label: string } }>(
      endpoint,
      data,
    );
  }

  public getAllAddresses(
    network: string,
    order = 'DESC',
    page = 1,
    take = 10,
  ): Promise<
    AxiosResponse<{
      status: string;
      message: { data: Address[]; meta: AddressMeta };
    }>
  > {
    const endpoint = `${network}/addresses/all-address`;
    const params = { order, page, take };
    return this.get<{ status: string; message: { data: Address[]; meta: AddressMeta } }>(
      endpoint,
      params,
    );
  }

  public getAllDepositRecords(
    network: string,
    order = 'DESC',
    page = 1,
    take = 10,
  ): Promise<
    AxiosResponse<{
      status: string;
      message: { data: DepositRecord[]; meta: AddressMeta };
    }>
  > {
    const endpoint = `${network}/deposits`;
    const params = { order, page, take };
    return this.get<{ status: string; message: { data: DepositRecord[]; meta: AddressMeta } }>(
      endpoint,
      params,
    );
  }

  public submitDepositRequest(
    network: string,
    depositRequest: DepositRequest,
  ): Promise<
    AxiosResponse<{
      status: string;
      message: { data: DepositRequestResponseData };
    }>
  > {
    const endpoint = `${network}/deposit-request/create-request`;
    depositRequest.signature = this.signData(depositRequest);
    return this.post<{ status: string; message: { data: DepositRequestResponseData } }>(
      endpoint,
      depositRequest,
    );
  }

  public getAllDepositRequests(
    network: string,
    order = 'DESC',
    page = 1,
    take = 10,
    api_symbol?: string,
    status?: string,
  ): Promise<
    AxiosResponse<{
      status: string;
      message: { data: DepositRequestRecord[]; meta: AddressMeta };
    }>
  > {
    const endpoint = `${network}/deposit-request/get-all`;
    const params = { order, page, take, api_symbol, status };
    return this.get<{
      status: string;
      message: { data: DepositRequestRecord[]; meta: AddressMeta };
    }>(endpoint, params);
  }

  public createWithdrawal(
    network: string,
    withdrawalRequest: WithdrawalRequest,
  ): Promise<AxiosResponse<WithdrawalResponse>> {
    const endpoint = `${network}/withdrawals/create`;
    withdrawalRequest.signature = this.signData(withdrawalRequest);
    return this.post<WithdrawalResponse>(endpoint, withdrawalRequest);
  }

  public getAllWithdrawalOrders(
    network: string,
    order = 'DESC',
    page = 1,
    take = 10,
    api_symbol?: string,
    status?: string,
    start?: Date,
    end?: Date,
  ): Promise<
    AxiosResponse<{ status: string; message: { data: WithdrawalOrder[]; meta: AddressMeta } }>
  > {
    const endpoint = `${network}/withdrawals`;
    const params = { order, page, take, api_symbol, status, start, end };
    return this.get<{ status: string; message: { data: WithdrawalOrder[]; meta: AddressMeta } }>(
      endpoint,
      params,
    );
  }

  public async getAllGatheringDetails(
    order: 'DESC',
    page: 1,
    take: 1,
  ): Promise<AxiosResponse<GatheringDetailsResponse>> {
    const endpoint = 'gathers';
    const params = {
      order,
      page,
      take,
    };
    return this.get(endpoint, params);
  }

  public async resendCallback(
    requestData: ResendCallbackRequest,
  ): Promise<AxiosResponse<ResendCallbackResponse>> {
    const endpoint = '/api/notifications/resend/detail';
    return this.post<ResendCallbackResponse>(endpoint, requestData);
  }

  public async checkGasTankBalance(
    network: string,
  ): Promise<AxiosResponse<GasTankBalanceResponse>> {
    const endpoint = `${network}/${network}-gas-summary/read`;
    return this.httpClient.get(endpoint);
  }

  public checkSupportNetwork(): Promise<AxiosResponse<NetworkResponse>> {
    const endpoint = '/api/networks';
    return this.get<NetworkResponse>(endpoint, { order: '', page: 1, take: 10 });
  }

  public queryBalances(): Promise<AxiosResponse<BalanceResponse>> {
    const endpoint = '/api/deposit-summary';
    return this.get<BalanceResponse>(endpoint, { order: '', page: 1, take: 10 });
  }

  public querySupportedCurrencies(): Promise<AxiosResponse<CurrencyResponse>> {
    const endpoint = '/api/tokens/get-all';
    return this.get<CurrencyResponse>(endpoint, { order: '', page: 1, take: 10 });
  }

  public async callBackHandler(data: TransactionCallbackBody) {}
}
