import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { RequestCashout } from '@bsgg/components/interkassa';
import {
  CallbackBody,
  CashOutCallbackBody,
  RequestDeposit,
} from '@bsgg/components/interkassa/interkassa.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import crypto from 'crypto';
import * as querystring from 'querystring';

export class InterkassaComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly apiKey: string;
  private readonly userId: string;
  private readonly secret: string;
  private readonly trustedSecret: string;
  private readonly apayGpaySecret: string;
  private readonly apayGpayTrustedSecret: string;
  private readonly openBankingSecret: string;
  private readonly upiSecret: string;
  private readonly checkoutId: string;
  private readonly trustedCheckoutId: string;
  private readonly payoutCheckoutId: string;
  private readonly apayGpayCheckoutId: string;
  private readonly apayGpayTrustedCheckoutId: string;
  private readonly openBankingCheckoutId: string;
  private readonly upiCheckoutId: string;
  private readonly purseId: string;
  private readonly sepaPurseId: string;
  private readonly indBankingPurseId: string;
  private readonly returnUrl: string;
  private readonly apiClient: AxiosInstance;
  private readonly betswap: BetswapComponent;
  private externalIntrfaceBaseUrl: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('interkassa');
    this.apiKey = config.get('interkassa.apiKey');
    this.userId = config.get('interkassa.userId');
    this.secret = config.get('interkassa.secret');
    this.trustedSecret = config.get('interkassa.trustedSecret');
    this.apayGpaySecret = config.get('interkassa.apayGpaySecret');
    this.apayGpayTrustedSecret = config.get('interkassa.apayGpayTrustedSecret');
    this.openBankingSecret = config.get('interkassa.openBankingSecret');
    this.upiSecret = config.get('interkassa.upiSecret');
    this.checkoutId = config.get('interkassa.checkoutId');
    this.trustedCheckoutId = config.get('interkassa.trustedCheckoutId');
    this.payoutCheckoutId = config.get('interkassa.payoutCheckoutId');
    this.apayGpayCheckoutId = config.get('interkassa.apayGpayCheckoutId');
    this.apayGpayCheckoutId = config.get('interkassa.apayGpayCheckoutId');
    this.apayGpayTrustedCheckoutId = config.get('interkassa.apayGpayTrustedCheckoutId');
    this.openBankingCheckoutId = config.get('interkassa.openBankingCheckoutId');
    this.upiCheckoutId = config.get('interkassa.upiCheckoutId');
    this.purseId = config.get('interkassa.purseId');
    this.sepaPurseId = config.get('interkassa.sepaPurseId');
    this.indBankingPurseId = config.get('interkassa.indBankingPurseId');
    this.apiClient = axios.create({ baseURL: config.get('interkassa.baseURL') });
    this.apiClient.interceptors.request.use(this.requestInterceptor.bind(this));
    this.logger.info(`base url: ${config.get('interkassa.baseURL')}`);
    this.externalIntrfaceBaseUrl = config.get('app.baseUrl');
    this.returnUrl = config.get('interkassa.interkassaReturnURL');
  }

  generateAuthHeader() {
    const authString = `${this.userId}:${this.apiKey}`;
    return Buffer.from(authString).toString('base64');
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    const authHeaderValue = `Basic ${this.generateAuthHeader()}`;
    requestConfig.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    requestConfig.headers['Authorization'] = authHeaderValue;
    return requestConfig;
  }

  private async createNormalizedRow(data): Promise<string> {
    const filteredParams = Object.keys(data)
      .filter((key) => key.startsWith('ik_'))
      .sort();

    return (
      filteredParams.reduce((acc, key) => {
        const value = data[key];
        const valueToAppend = Array.isArray(value) ? value.sort().join(':') : value;
        return acc + `${key}:${valueToAppend}:`;
      }, '') + this.secret
    );
  }

  sortByKeyRecursive(obj) {
    if (typeof obj !== 'object' || obj === null) {
      return obj;
    }

    if (Array.isArray(obj)) {
      obj.sort();
      for (let i = 0; i < obj.length; i++) {
        obj[i] = this.sortByKeyRecursive(obj[i]);
      }
    } else {
      const sortedKeys = Object.keys(obj).sort();
      const sortedObj = {};
      for (const key of sortedKeys) {
        sortedObj[key] = this.sortByKeyRecursive(obj[key]);
      }
      return sortedObj;
    }
    return obj;
  }

  implodeRecursive(separator, arr) {
    return arr
      .map((item) => (Array.isArray(item) ? this.implodeRecursive(separator, item) : item))
      .join(separator);
  }

  async determineRequestDepositSecret(depositData) {
    const isApayOrGpay = depositData.method === 'apay' || depositData.method === 'gpay';
    const isTrusted = depositData.is_trusted;

    if (isApayOrGpay) {
      return isTrusted ? this.apayGpayTrustedSecret : this.apayGpaySecret;
    } else if (depositData.method === 'eubanking') {
      return this.openBankingSecret;
    } else if (depositData.method === 'indupi') {
      return this.upiSecret;
    } else {
      return isTrusted ? this.trustedSecret : this.secret;
    }
  }

  async generateSignature(dataSet) {
    const currentSecret = await this.determineRequestDepositSecret(dataSet);
    delete dataSet['ik_sign'];
    delete dataSet['is_trusted'];
    delete dataSet['method'];
    delete dataSet['is_affiliate'];
    if (dataSet.method === 'apay' || dataSet.method === 'gpay') {
      delete dataSet['ik_suc_u'];
      delete dataSet['ik_fal_u'];
      delete dataSet['ik_int'];
      delete dataSet['ik_act'];
    }
    dataSet = this.sortByKeyRecursive(dataSet);
    dataSet['secret_key'] = currentSecret;
    this.logger.debug(`Data set: ${JSON.stringify(dataSet)}`);
    const signString = this.implodeRecursive(':', Object.values(dataSet));
    return crypto.createHash('sha256').update(signString).digest('base64');
  }

  // private async sendInterkassaRequest(url: string, requestData: any): Promise<any> {
  //   const encodedData = querystring.stringify(requestData);
  //   const response = await this.apiClient.post(url, encodedData, {
  //     headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  //   });
  //   this.logger.info(`Response ${response.data}`);
  //   const location = response.headers['Location'];
  //   this.logger.info(`Location 1 ${location}`);
  //   this.logger.info(`Location ${JSON.stringify(response.headers)}`);
  //   return response.data;
  // }

  private async sendInterkassaRequest(url: string, requestData: any): Promise<any> {
    const encodedData = querystring.stringify(requestData);
    try {
      const response = await this.apiClient.post(url, encodedData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        maxRedirects: 0, // Disable automatic redirect following
      });

      const location = response.headers['location'];
      this.logger.info(`Response ${response.data}`);
      this.logger.info(`Location ${location}`);

      return {
        data: response.data,
        location: location,
      };
    } catch (error) {
      // @ts-ignore
      if (error.response && error.response.status >= 300 && error.response.status < 400) {
        // Handle redirect response
        // @ts-ignore
        const location = error.response.headers['location'];
        this.logger.info(`Redirect location ${location}`);
        // @ts-ignore
        const data = error.response.data;
        return {
          data,
          location,
        };
      }
    }
  }

  async init() {
    this.rpc.registerHandler(RpcCommand.RequestInterkassaDeposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );

    this.rpc.registerHandler(RpcCommand.GetInterkassaTransactionStatus, (transactions_id) =>
      this.getTransactionStatus(transactions_id as number[]),
    );

    this.rpc.registerHandler(RpcCommand.RequestInterkassaCashout, (data) =>
      this.requestCashout(data as RequestCashout),
    );
  }

  determineDepositCheckoutId(method: string, isTrusted: boolean) {
    switch (method) {
      case 'apay':
      case 'gpay':
        return isTrusted ? this.apayGpayTrustedCheckoutId : this.apayGpayCheckoutId;
      case 'visa':
      case 'mastercard':
        return isTrusted ? this.trustedCheckoutId : this.checkoutId;
      case 'eubanking':
        return this.openBankingCheckoutId;
      case 'indupi':
        return this.upiCheckoutId;

      default:
        throw new Error('Not a valid payment method error');
    }
  }

  async requestDeposit(depositData: RequestDeposit) {
    let params = {};
    const method = depositData.method.toLowerCase();
    const defaultCurrency = 'EUR';
    try {
      params = {
        ...depositData,
        ik_co_id: this.determineDepositCheckoutId(method, depositData.is_trusted),
        ik_int: 'json',
        ik_act: 'process',
        ik_payment_method: method,
        ik_payment_currency: depositData.ik_cur,
        ik_customer_ip: depositData.ik_browser_ip_address,
        ik_result_url: this.returnUrl,
      };

      if (depositData.method === 'apay' || depositData.method === 'gpay') {
        const localMethod = `${depositData.method}m`;
        params = {
          // ik_act: 'process',
          ik_desc: `deposit for order ${depositData.ik_pm_no}`,
          // ik_int: 'json',
          ik_co_id: this.determineDepositCheckoutId(method, depositData.is_trusted),
          ik_pm_no: depositData.ik_pm_no,
          ik_am: depositData.ik_am,
          ik_cur: depositData.ik_cur,
          ik_payment_method: localMethod,
          ik_payment_currency: depositData.ik_cur,
          is_trusted: depositData.is_trusted,
          method: depositData.method,
        };
      }
      const requestData = { ...params, ik_sign: await this.generateSignature(params) };
      const response = await this.sendInterkassaRequest('https://sci.interkassa.com/', requestData);
      this.logger.info(`Payment response => ${JSON.stringify(response)}`);
      if (response && response.location) {
        return {
          resultCode: 0,
          resultMsg: 'Success',
          resultData: {
            paymentForm: {
              action: response.location,
              method: 'get',
            },
          },
        };
      } else {
        return response.data;
      }
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : JSON.stringify(error));
      throw error;
    }
  }

  async requestCashout(cashoutData: RequestCashout): Promise<any> {
    try {
      const commonParams = {
        currency: cashoutData.currency,
        paymentNo: cashoutData.paymentNo,
        purseId: this.purseId,
        calcKey: 'psPayeeAmount',
        action: 'process',
        useShortAlias: true,
        amount: cashoutData.amount,
        comment: 'withdrawal',
      };

      const cardDetails = {
        method: 'card',
        'details[first_name]': cashoutData.details.first_name,
        'details[last_name]': cashoutData.details.last_name,
        'details[card]': cashoutData.details.card,
        'details[phone]': cashoutData.details.phone?.replace('+', ''),
      };

      const euBankingDetails = {
        purseId: this.sepaPurseId,
        method: 'eubanking',
        'details[first_name]': cashoutData.details.first_name,
        'details[last_name]': cashoutData.details.last_name,
        'details[iban]': cashoutData.details.iban,
        'details[country]': cashoutData.details.country,
        'details[city]': cashoutData.details.city,
        'details[customer_address]': cashoutData.details.customer_address,
        'details[post_code]': cashoutData.details.post_code,
      };

      const indBankingDetails = {
        purseId: this.indBankingPurseId,
        method: 'indbanking',
        'details[account_number]': cashoutData.details.account_number,
        'details[ifsc_code]': cashoutData.details.ifsc_code,
      };

      const params = {
        ...commonParams,
        ...(cashoutData.currency === 'INR'
          ? indBankingDetails
          : cashoutData.method === 'eubanking' ||
              cashoutData.method?.toLowerCase()?.includes('bank')
            ? euBankingDetails
            : cardDetails),
      };

      this.logger.info(`Request from cashout: ${JSON.stringify(params)}`);

      const response = await this.sendInterkassaRequest(
        'https://api.interkassa.com/v1/withdraw',
        params,
      );

      this.logger.info(`Response from cashout: ${JSON.stringify(response)}`);

      if (response.data?.errorMsg === 'Internal Error') {
        throw new Error('Failed to process cashout due to an internal error');
      }

      return response;
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : JSON.stringify(error));
      throw error;
    }
  }

  async getTransactionStatus(transactions_id: number[]): Promise<any> {
    const response = await this.apiClient.post(`/api/v3/get-status-transaction/`, {
      transactions_id,
    });
    return response.data;
  }

  async callBackHandler(callbackData: CallbackBody): Promise<void> {
    try {
      this.logger.debug(`data: ${JSON.stringify(callbackData)}`);
      await this.betswap.processInterkassaDeposit<unknown>(callbackData);
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : JSON.stringify(error));
    }
  }

  async cashoutCallBackHandler(callbackData: CashOutCallbackBody): Promise<void> {
    try {
      this.logger.debug(`data: ${JSON.stringify(callbackData)}`);
      await this.betswap.processInterkassaWithdrawal<unknown>(callbackData);
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : JSON.stringify(error));
    }
  }
}
