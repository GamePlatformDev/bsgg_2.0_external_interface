import {
  PAYKASSMA_REQUEST,
  PAYKASSMA_REQUEST_WORKER,
  PAYKASSMA_RESPONSE_INTERNAL,
  PaykassmaRpcCommands,
} from '@bsgg/components/paykassma/paykassma.constants';
import {
  ActivationResponse,
  AvailablePSResponse,
  BalanceResponse,
  DepositInfoResponse,
  HashURLResponse,
  PaymentCreationResponse,
  PostbackBody,
  TransactionStatusRequest,
  TransactionStatusResponse,
  WithdrawalRequest,
  WithdrawalResponse,
} from '@bsgg/components/paykassma/paykassma.types';
import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/rabbitmq/rabbitmq.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios from 'axios';
import { createHash } from 'crypto';

export default class PaykassmaComponent {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private baseURL: string;
  private secret: string;

  private commandHandlers = {
    [PaykassmaRpcCommands.GetAvailablePaymentSystems]: this.getAvailablePaymentSystems.bind(this),
    [PaykassmaRpcCommands.CreatePayment]: this.createPayment.bind(this),
    [PaykassmaRpcCommands.ActivateAutomaticPayment]: this.activateAutomaticPayment.bind(this),
    [PaykassmaRpcCommands.ActivateManualPayment]: this.activateManualPayment.bind(this),
    [PaykassmaRpcCommands.GetDepositInfo]: this.getDepositInfo.bind(this),
    [PaykassmaRpcCommands.GetBalance]: this.getBalance.bind(this),
    [PaykassmaRpcCommands.GetTransactionStatus]: this.getTransactionStatus.bind(this),
    [PaykassmaRpcCommands.HashRedirectURLs]: this.hashRedirectURLs.bind(this),
    [PaykassmaRpcCommands.CreateWithdrawal]: this.createWithdrawal.bind(this),
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('Paykassma');
    this.rabbitmq = rabbitmq;
    this.baseURL = config.get('payKassma.baseURL');
    this.secret = config.get('payKassma.privateKey');
  }

  async init() {
    await this.rabbitmq.setup(PAYKASSMA_REQUEST);
    await this.rabbitmq.setup(PAYKASSMA_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(PAYKASSMA_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Paykassma]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(PAYKASSMA_REQUEST, async (message: IncomingMessage) => {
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

  generateSignature(data: Record<string, string | number>): string {
    const sortedData = Object.keys(data)
      .sort()
      .reduce((result: object, key: string) => {
        result[key] = data[key];
        return result;
      }, {});

    function multiImplode(glue: string, data: unknown): string {
      // Helper function to convert boolean to number
      function convertBoolean(value: unknown): unknown {
        if (typeof value === 'boolean') {
          return value ? 1 : 0;
        }
        return value;
      }

      if (Array.isArray(data)) {
        return data.map((item) => multiImplode(glue, convertBoolean(item))).join(glue);
      } else if (typeof data === 'object' && data !== null) {
        return multiImplode(
          glue,
          Object.values(data as Record<string, unknown>).map(convertBoolean),
        );
      } else {
        return String(convertBoolean(data));
      }
    }

    const implodedData = multiImplode(':', sortedData);
    return createHash('sha1')
      .update(this.secret + createHash('md5').update(implodedData).digest('hex'))
      .digest('hex');
  }

  private async sendRequest<T>(
    endpoint: string,
    method: 'GET' | 'POST',
    data?: unknown,
    type = 'base',
  ): Promise<T> {
    try {
      const requestData: { url: string; method: string; data: unknown; params?: unknown } = {
        url: `https://api.${this.baseURL}${endpoint}`,
        method,
        data,
      };
      if (type === 'base') {
        requestData.params = {
          secret: this.secret,
        };
      }
      const response = await axios(requestData);
      return response.data;
    } catch (error) {
      throw new Error(`Failed to send request: ${(error as Error).message}`);
    }
  }

  public async getAvailablePaymentSystems(
    currencyCodes: string[],
    label: string,
  ): Promise<AvailablePSResponse> {
    const endpoint = '/api/v1/payment-systems/available';
    return this.sendRequest<AvailablePSResponse>(endpoint, 'GET', {
      currency_code: currencyCodes,
      label,
    });
  }

  public async createPayment(
    walletType: string,
    currency: string,
    label: string,
  ): Promise<PaymentCreationResponse> {
    const endpoint = `/api/v1/transaction/create/${walletType}`;
    return this.sendRequest<PaymentCreationResponse>(endpoint, 'POST', { currency, label });
  }

  public async activateAutomaticPayment(
    currencyCode: string,
    walletType: string,
    label: string,
    transactionID: string,
    customTransactionID: string,
  ): Promise<ActivationResponse> {
    const endpoint = '/api/v1/transaction/activate';
    return this.sendRequest<ActivationResponse>(endpoint, 'POST', {
      currency_code: currencyCode,
      wallet_type: walletType,
      label,
      key1: transactionID,
      custom_transaction_id: customTransactionID,
    });
  }

  public async activateManualPayment(
    currencyCode: string,
    walletType: string,
    label: string,
    transactionID: string,
    amount: number,
    customID: string,
    screenshot?: string,
  ): Promise<ActivationResponse> {
    const endpoint = '/api/v1/possible-transaction';
    const params: {
      currency_code: string;
      wallet_type: string;
      label: string;
      key1: string;
      amount: number;
      custom_id: string;
      screenshot?: string;
    } = {
      currency_code: currencyCode,
      wallet_type: walletType,
      label,
      key1: transactionID,
      amount,
      custom_id: customID,
    };
    if (screenshot) params.screenshot = screenshot;
    return this.sendRequest<ActivationResponse>(endpoint, 'POST', params);
  }

  public async getDepositInfo(
    label: string,
    walletType: string,
    currency: string,
    code?: string | null,
  ): Promise<DepositInfoResponse> {
    const endpoint = '/api/v1/deposit-info';
    const params: { label: string; wallet_type: string; currency: string; code?: string | null } = {
      label,
      wallet_type: walletType,
      currency,
    };
    if (code) params.code = code;

    return await this.sendRequest<DepositInfoResponse>(endpoint, 'GET', params);
  }

  public async getBalance(): Promise<BalanceResponse> {
    const endpoint = '/api/v1/get_balance';
    return this.sendRequest<BalanceResponse>(endpoint, 'GET');
  }

  public async getTransactionStatus(
    request: TransactionStatusRequest,
  ): Promise<TransactionStatusResponse> {
    const endpoint = '/api/v1/transaction/status';
    return this.sendRequest<TransactionStatusResponse>(endpoint, 'POST', request);
  }

  public async hashRedirectURLs(
    successURLs: {
      order: number;
      url: string;
    }[],
    failURLs: {
      order: number;
      url: string;
    }[],
    pluginAPISecret: string,
  ): Promise<HashURLResponse> {
    const endpoint = `/payment-plugin/hash-url?secret=${pluginAPISecret}`;
    const requestBody = {
      success_urls: successURLs,
      fail_urls: failURLs,
    };

    return this.sendRequest<HashURLResponse>(endpoint, 'POST', requestBody);
  }

  public async createWithdrawal(requestData: WithdrawalRequest): Promise<WithdrawalResponse> {
    console.log(requestData);
    const signature = this.generateSignature(requestData as Record<string, string | number>);
    const apiRequestData: WithdrawalRequest & {
      signature: string;
    } = {
      ...requestData,
      signature,
    };

    const endpoint = '/v2/withdrawal/create';
    try {
      return await this.sendRequest<WithdrawalResponse>(
        endpoint,
        'POST',
        apiRequestData,
        'withdrawal',
      );
    } catch (error) {
      throw new Error(`Failed to create withdrawal: ${(error as Error).message}`);
    }
  }

  public async callBackHandler(data: PostbackBody) {
    console.log(data);
    return await this.rabbitmq.rpc(
      PAYKASSMA_REQUEST_WORKER,
      {
        cmd: PaykassmaRpcCommands.CallBackHandler,
        data: {
          ...data,
        },
      },
      PAYKASSMA_RESPONSE_INTERNAL.queue,
    );
  }
}
