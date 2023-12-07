import { PayazaInterface } from "@bsgg/components/payaza/payaza.interface";
import {
  CashOutCallbackBody,
  DepositStatus,
  RequestDeposit,
  TransactionCallbackBody,
} from "@bsgg/components/payaza/payaza.types";
import { RabbitmqComponent } from "@bsgg/components/rabbitmq";
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from "@bsgg/components/rabbitmq/rabbitmq.types";
import config from "@bsgg/config";
import { Logger } from "@bsgg/lib/logger";
import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";

import {
  PAYAZA_REQUEST,
  PAYAZA_REQUEST_WORKER,
  PAYAZA_RESPONSE_INTERNAL,
  PayazaRpcCommands,
  PayazaWithdrawalTransactionType,
} from "./payaza.constants";
import { RequestCashout } from "@bsgg/components/payaza/payaza.types";

export class PayazaComponent implements PayazaInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiClient: AxiosInstance;
  private apiKey: string;
  private encodedApiKey: string;
  private tenantID: string;
  private depositBaseURL: string;
  private payazaAccountReference: string;
  private payazaAccountBusinessPin: string;

  private commandHandlers = {
    [PayazaRpcCommands.RequestCashout]: this.requestCashout,
    [PayazaRpcCommands.GetCashoutStatus]: this.getCashoutStatus,
    [PayazaRpcCommands.RequestDeposit]: this.requestDeposit,
    [PayazaRpcCommands.GetDepositStatus]: this.getDepositStatus,
    [PayazaRpcCommands.GetMerchantBalance]: this.getMerchantBalance,
    [PayazaRpcCommands.GetTransactionDetails]: this.getTransactionDetails,
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger("payaza");
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get("payaza.testApiKey");
    this.encodedApiKey = config.get("payaza.encodedApiKey");
    this.tenantID = config.get("payaza.tenantID");
    this.depositBaseURL = config.get("payaza.depositBaseURL");
    this.payazaAccountReference = config.get("payaza.accountReference");
    this.payazaAccountBusinessPin = config.get("payaza.businessPin");
    this.apiClient = axios.create({
      baseURL: config.get("payaza.baseURL"),
    });

    this.apiClient.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (config.data) {
          config.headers["Content-Type"] = "application/json";
          config.headers["Authorization"] = `Payaza ${this.encodedApiKey}`;
          config.headers["x-TenantID"] = this.tenantID;
        }

        return config;
      },
    );
    Object.keys(this.commandHandlers).forEach((key) => {
      this.commandHandlers[key] = this.commandHandlers[key].bind(this);
    });
  }

  async init() {
    await this.rabbitmq.setup(PAYAZA_REQUEST);
    await this.rabbitmq.setup(PAYAZA_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(PAYAZA_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[Payaza]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(
      PAYAZA_REQUEST,
      async (message: IncomingMessage) => {
        const { payload, replyTo } = message as IncomingRpcMessage;
        const { id, cmd = "" } = payload;
        this.logger.info(this.logMessage(cmd, id, JSON.stringify(payload)));

        if (!replyTo) {
          this.logger.warn(this.logMessage(cmd, id, "with no replyTo skipped"));
          return;
        }

        this.logger.info(this.logMessage(cmd, id, "Incoming rpc call"));

        let data: unknown;
        try {
          data = await this.handleMessage(payload);
          this.logger.debug(this.logMessage(cmd, id, "handled"));
        } catch (error) {
          this.logger.info(`Message handle error: ${(error as Error).message}`);
          data = { error: (error as Error).message };
        }

        await this.rabbitmq.publish("", replyTo, { id, cmd, data });
        this.logger.info(this.logMessage(cmd, id, `published to ${replyTo}`));
      },
    );

    this.logger.info("RPC server is up and running");
  }

  private logMessage(cmd: string, id: string, msg: string) {
    return `Message ${cmd}(${id}) ${msg}`;
  }

  private async handleMessage(payload: RpcMessagePayload): Promise<unknown> {
    const handler = this.commandHandlers[payload.cmd];

    if (handler) {
      return handler(payload.data);
    } else {
      return { error: `Unknown command ${payload.cmd}` };
    }
  }

  public async requestCashout(cashoutData: RequestCashout): Promise<unknown> {
    cashoutData.transaction_type = PayazaWithdrawalTransactionType;
    cashoutData.service_payload.account_reference = this.payazaAccountReference;
    cashoutData.service_payload.transaction_pin = this.payazaAccountBusinessPin;

    try {
      const response = await this.apiClient.post(
        "/live/payout-receptor/payout",
        cashoutData,
      );
      return response.data;
    } catch (e) {
      this.logger.error(JSON.stringify(e));
    }
  }

  public async getCashoutStatus(cashoutId: string): Promise<unknown> {
    const response = await this.apiClient.get(
      `/live/payazaaccount/api/v1/mainaccounts/merchant/transaction/${cashoutId}`,
    );
    return response.data;
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    const params = {
      merchant_key: this.apiKey,
      connection_mode: this.tenantID,
      checkout_amount: depositData.amount,
      currency_code: depositData.currency,
      email_address: depositData.email,
      first_name: depositData.firstName,
      last_name: depositData.lastName,
      phone_number: depositData.phone,
      transaction_reference: depositData.transactionReference,
    };

    const queryParams = Object.entries(params)
      .map(
        ([key, value]) =>
          `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
      )
      .join("&");

    return {
      url: `${this.depositBaseURL}/payment-page?${queryParams}`,
    };
  }

  public async getDepositStatus(
    depositStatusData: DepositStatus,
  ): Promise<unknown> {
    const response = await this.apiClient.post(
      `/card_charge/transaction_status`,
      depositStatusData,
    );
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    const response = await this.apiClient.get(
      "/live/payaza-account/api/v1/mainaccounts/merchant/enquiry/main",
    );
    return response.data;
  }

  public async getTransactionDetails(transactionId: string): Promise<unknown> {
    const response = await this.apiClient.get(
      `/live/payaza-account/api/v1/mainaccounts/merchant/transaction/${transactionId}`,
    );
    return response.data;
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody) {
    this.logger.info(
      `${PayazaRpcCommands.CashOutCallBackHandler} ${JSON.stringify(
        PAYAZA_REQUEST,
      )} ${JSON.stringify(PAYAZA_RESPONSE_INTERNAL.queue)}`,
    );

    return await this.rabbitmq.rpc(
      PAYAZA_REQUEST_WORKER,
      {
        cmd: PayazaRpcCommands.CashOutCallBackHandler,
        data: {
          ...data,
        },
      },
      PAYAZA_RESPONSE_INTERNAL.queue,
    );
  }

  public async callBackHandler(data: TransactionCallbackBody) {
    return await this.rabbitmq.rpc(
      PAYAZA_REQUEST_WORKER,
      {
        cmd: PayazaRpcCommands.CallBackHandler,
        data: {
          ...data,
        },
      },
      PAYAZA_RESPONSE_INTERNAL.queue,
    );
  }
}
