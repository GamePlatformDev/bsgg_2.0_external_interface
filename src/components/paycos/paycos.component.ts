import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  CallbackBody,
  CashOutCallbackBody,
  RequestCashout,
  RequestDeposit,
} from '@bsgg/components/paycos/paycos.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

export class PaycosComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private payinCallbackUrl: string;
  private payoutCallbackUrl: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('paycos');
    this.payinCallbackUrl = config.get('paycos.payinCallbackUrl');
    this.payoutCallbackUrl = config.get('paycos.payoutCallbackUrl');
    this.apiClient = axios.create({
      baseURL: config.get('paycos.baseURL'),
    });
    this.logger.info(`base url: ${config.get('paycos.baseURL')}`);
    this.apiClient.interceptors.request.use(this.requestInterceptor.bind(this));
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    const currency = requestConfig.data.currency;
    const token = this.getToken(currency);

    requestConfig.headers['Content-Type'] = 'application/json';
    requestConfig.headers['Accept'] = 'application/json';
    requestConfig.headers['Authorization'] = `Bearer ${token}`;

    this.logger.info(JSON.stringify(requestConfig.headers));

    return requestConfig;
  }

  private getToken(currency: string): string {
    const tokenConfigs = {
      PHP: config.get('paycos.phpToken'),
      INR: config.get('paycos.inrToken'),
      CLP: config.get('paycos.clpToken'),
      default: config.get('paycos.token'),
    };

    return tokenConfigs[currency] || tokenConfigs['default'];
  }
  async init() {
    this.rpc.registerHandler(RpcCommand.RequestPaycosDeposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );

    this.rpc.registerHandler(RpcCommand.RequestPaycosCashout, (data) =>
      this.requestCashout(data as RequestCashout),
    );

    this.rpc.registerHandler(RpcCommand.GetPaycosTransactionStatus, (paymentToken) =>
      this.getTransactionStatus(paymentToken as string),
    );

    this.rpc.registerHandler(RpcCommand.GetPaycosMerchantBalance, () => this.getMerchantBalance());
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    const defaultReturnUrl = 'https://betswap.gg';

    try {
      const requestData = {
        ...depositData,
        amount: depositData.amount * 100,
        callback_url: this.payinCallbackUrl,
        redirectSuccessUrl: depositData.redirectSuccessUrl,
        redirectFailUrl: depositData.redirectFailUrl,
      };

      this.logger.info(`Request Data: ${JSON.stringify(requestData)}`);

      const response = await this.apiClient.post('/api/v1/init/pay', requestData);
      this.logger.info(`Response => ${JSON.stringify(response.data)}`);
      if (depositData.currency === 'INR' && response.data) {
        const url = response.data?.host_to_host_url.o_pay;
        const postResponse = await axios.post(url, {
          headers: {
            'Content-Type': 'application/json',
          },
        });
        const postResponseData = postResponse.data;
        this.logger.info(JSON.stringify(postResponseData));
        return {
          ...postResponseData,
          payment_page_url: {
            methods: {
              i_upi: postResponseData.processingUrl,
            },
          },
        };
      }
      this.logger.info(JSON.stringify(response.data));
    } catch (e) {
      this.logger.error((e as Error).message);
    }
  }

  // public async requestCashout(cashoutData: RequestCashout): Promise<unknown> {
  //   const defaultReturnUrl = 'https://betswap.gg';
  //   try {
  //     const cashoutObject = {
  //       ...cashoutData,
  //       product: 'Payment',
  //       amount: Math.floor(cashoutData.amount * 100),
  //       callback_url: this.payoutCallbackUrl,
  //       return_url: defaultReturnUrl,
  //       redirect_fail_url: defaultReturnUrl,
  //       redirect_success_url: defaultReturnUrl,
  //       locale: 'en',
  //     };
  //
  //     this.logger.info(`Payout request ${JSON.stringify(cashoutObject)}`);
  //
  //     const payoutResponse = await this.apiClient.post('api/v1/init/payout', cashoutObject);
  //
  //     if (payoutResponse.data.success) {
  //       const hostToHostUrls = payoutResponse.data.host_to_host_url || {};
  //
  //       const payoutMethods = ['pix', 'gcash', 'o_pay', 'imps', 'i_imps'];
  //
  //       for (const method of payoutMethods) {
  //         if (hostToHostUrls[method]) {
  //           this.logger.info(`Paycos payout response ${JSON.stringify(payoutResponse.data)}`);
  //           await this.sendHostToHostRequest(hostToHostUrls[method], JSON.stringify({}));
  //         }
  //       }
  //     }
  //
  //     this.logger.info(`Payout request ${JSON.stringify(payoutResponse.data)}`);
  //     return payoutResponse.data;
  //   } catch (error) {
  //     this.logger.error((error as Error).message);
  //     throw error;
  //   }
  // }

  public async requestCashout(cashoutData: RequestCashout): Promise<unknown> {
    const defaultReturnUrl = 'https://betswap.gg';
    try {
      const cashoutObject = {
        ...cashoutData,
        product: 'Payment',
        amount: Math.floor(cashoutData.amount * 100),
        callback_url: this.payoutCallbackUrl,
        return_url: defaultReturnUrl,
        redirect_fail_url: defaultReturnUrl,
        redirect_success_url: defaultReturnUrl,
        locale: 'en',
      };

      this.logger.info(`Payout request ${JSON.stringify(cashoutObject)}`);

      const payoutResponse = await this.apiClient.post('api/v1/init/payout', cashoutObject);

      if (payoutResponse.data.success) {
        const hostToHostUrls = payoutResponse.data.host_to_host_url || {};
        const payoutMethods = ['pix', 'gcash', 'o_pay', 'imps', 'i_imps'];

        // Collect promises for all host-to-host requests, with individual error handling
        const hostToHostPromises = payoutMethods
          .filter((method) => hostToHostUrls[method]) // Filter out methods without a URL
          .map(async (method) => {
            try {
              this.logger.info(
                `Sending Paycos payout request to ${method}: ${hostToHostUrls[method]}`,
              );
              return await this.sendHostToHostRequest(hostToHostUrls[method], JSON.stringify({}));
            } catch (error) {
              // Log the error but don't interrupt the other requests
              this.logger.error(
                `Failed to send payout request for ${method}: ${(error as Error).message}`,
              );
              return null; // Optionally return null or other placeholder to handle the failure
            }
          });

        // Wait for all host-to-host requests to complete in parallel, regardless of individual failures
        await Promise.all(hostToHostPromises);
      }

      this.logger.info(`Payout response: ${JSON.stringify(payoutResponse.data)}`);
      return payoutResponse.data;
    } catch (error) {
      this.logger.error(`Cashout request failed: ${(error as Error).message}`);
      throw error;
    }
  }

  private async sendHostToHostRequest(pixUrl: string, pixData: string): Promise<AxiosResponse> {
    try {
      return await axios.post(pixUrl, pixData, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
    } catch (error) {
      this.logger.error((error as Error).message);
      throw error;
    }
  }

  public async getTransactionStatus(paymentToken: string): Promise<unknown> {
    const response = await this.apiClient.get(`/api/v2/merchant/payment/${paymentToken}`);
    return response.data;
  }

  public async getMerchantBalance(): Promise<unknown> {
    try {
      const response = await axios.get(
        `${config.get('paycos.baseBalanceURL')}/api/v2/merchant/balance/extended`,
        {
          headers: {
            Authorization: `Bearer ${config.get('paycos.inrToken')}`,
          },
          params: {
            currency: 'INR',
          },
        },
      );
      return response.data;
    } catch (error) {
      this.logger.error((error as Error).message);
      throw error;
    }
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    this.logger.info(JSON.stringify(callbackData));
    await this.betswap.processPaycosDeposit<unknown>(callbackData);
  }

  public async cashOutCallBackHandler(data: CashOutCallbackBody): Promise<void> {
    await this.betswap.processPaycosWithdrawal<unknown>(data);
  }
}

