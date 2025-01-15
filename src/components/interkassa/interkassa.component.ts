import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { RequestCashout } from '@bsgg/components/interkassa';
import {
  APAY,
  APAY_STD,
  BLIK,
  EUBANKING,
  GPAY,
  GPAY_STD,
  INDBANKING,
  INDUPI,
  MASTERCARD,
  ONLINEBANKING,
  VISA,
} from '@bsgg/components/interkassa/interkassa.constants';
import {
  CallbackBody,
  CashOutCallbackBody,
  MerchantBalanceData,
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
  private readonly apayGpaySTDSecret: string;
  private readonly openBankingSecret: string;
  private readonly upiSecret: string;
  private readonly blikSecret: string;
  private readonly onlineBankingSecret: string;
  private readonly checkoutId: string;
  private readonly trustedCheckoutId: string;
  private readonly payoutCheckoutId: string;
  private readonly apayGpayCheckoutId: string;
  private readonly apayGpayTrustedCheckoutId: string;
  private readonly apayGpaySTDCheckoutId: string;
  private readonly openBankingCheckoutId: string;
  private readonly upiCheckoutId: string;
  private readonly blikCheckoutId: string;
  private readonly onlineBankingCheckoutId: string;
  private readonly purseId: string;
  private readonly sepaPurseId: string;
  private readonly indBankingPurseId: string;
  private readonly germanyBankingPurseId: string;
  private readonly blikPurseId: string;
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
    this.apayGpaySTDSecret = config.get('interkassa.apayGpaySTDSecret');
    this.openBankingSecret = config.get('interkassa.openBankingSecret');
    this.upiSecret = config.get('interkassa.upiSecret');
    this.blikSecret = config.get('interkassa.blikSecret');
    this.onlineBankingSecret = config.get('interkassa.onlineBankingSecret');
    this.checkoutId = config.get('interkassa.checkoutId');
    this.trustedCheckoutId = config.get('interkassa.trustedCheckoutId');
    this.payoutCheckoutId = config.get('interkassa.payoutCheckoutId');
    this.apayGpayCheckoutId = config.get('interkassa.apayGpayCheckoutId');
    this.apayGpayCheckoutId = config.get('interkassa.apayGpayCheckoutId');
    this.apayGpayTrustedCheckoutId = config.get('interkassa.apayGpayTrustedCheckoutId');
    this.apayGpaySTDCheckoutId = config.get('interkassa.apayGpaySTDCheckoutId');
    this.openBankingCheckoutId = config.get('interkassa.openBankingCheckoutId');
    this.upiCheckoutId = config.get('interkassa.upiCheckoutId');
    this.blikCheckoutId = config.get('interkassa.blikCheckoutId');
    this.onlineBankingCheckoutId = config.get('interkassa.onlineBankingCheckoutId');
    this.purseId = config.get('interkassa.purseId');
    this.sepaPurseId = config.get('interkassa.sepaPurseId');
    this.indBankingPurseId = config.get('interkassa.indBankingPurseId');
    this.germanyBankingPurseId = config.get('interkassa.germanyBankingPurseId');
    this.blikPurseId = config.get('interkassa.blikPurseId');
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
    const isApayOrGpay = depositData.method === APAY || depositData.method === GPAY;
    const isApayOrGpaySTD = depositData.method === APAY_STD || depositData.method === GPAY_STD;
    const isTrusted = depositData.is_trusted;

    if (isApayOrGpay) {
      return isTrusted ? this.apayGpayTrustedSecret : this.apayGpaySecret;
    } else if (isApayOrGpaySTD) {
      return this.apayGpaySTDSecret;
    } else if (depositData.method === EUBANKING) {
      return this.openBankingSecret;
    } else if (depositData.method === INDUPI) {
      return this.upiSecret;
    } else if (depositData.method === BLIK) {
      return this.blikSecret;
    } else if (depositData.method === ONLINEBANKING) {
      return this.onlineBankingSecret;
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
    if (
      dataSet.method === APAY ||
      dataSet.method === GPAY ||
      dataSet.method === GPAY_STD ||
      dataSet.method === APAY_STD
    ) {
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

  private async sendInterkassaRequest(url: string, requestData: any): Promise<any> {
    const encodedData = querystring.stringify(requestData);
    try {
      const response = await this.apiClient.post(url, encodedData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        maxRedirects: 0,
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

    this.rpc.registerHandler(RpcCommand.GetInterkassaMerchantBalance, () =>
      this.getMerchantBalance(),
    );
  }

  determineDepositCheckoutId(method: string, isTrusted: boolean) {
    switch (method) {
      case APAY:
      case GPAY:
        return isTrusted ? this.apayGpayTrustedCheckoutId : this.apayGpayCheckoutId;
      case APAY_STD:
      case GPAY_STD:
        return this.apayGpaySTDCheckoutId;
      case VISA:
      case MASTERCARD:
        return isTrusted ? this.trustedCheckoutId : this.checkoutId;
      case EUBANKING:
        return this.openBankingCheckoutId;
      case INDUPI:
        return this.upiCheckoutId;
      case BLIK:
        return this.blikCheckoutId;
      case ONLINEBANKING:
        return this.onlineBankingCheckoutId;

      default:
        throw new Error('Not a valid payment method error');
    }
  }

  async requestDeposit(depositData: RequestDeposit) {
    let params = {};
    const method = depositData.method.toLowerCase();
    const strippedMethod = depositData.method.toLowerCase()?.replace(/\d+/g, '');
    try {
      params = {
        ...depositData,
        ik_co_id: this.determineDepositCheckoutId(method, depositData.is_trusted),
        ik_int: 'json',
        ik_act: 'process',
        ik_payment_method: method === ONLINEBANKING ? EUBANKING : strippedMethod,
        ik_payment_currency: depositData.ik_cur,
        ik_customer_ip: depositData.ik_browser_ip_address,
        ik_result_url: depositData.ik_suc_u,
      };

      if (depositData.method === APAY || depositData.method === GPAY) {
        const localMethod = `${depositData.method.replace(/\d+/g, '')}m`;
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
      console.log('Params', params);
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
      const params = {
        ...this.getCommonParams(cashoutData),
        ...this.getMethodSpecificParams(cashoutData),
      };

      this.logger.info(`Request for cashout: ${JSON.stringify(params)}`);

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

  private getCommonParams(cashoutData: RequestCashout) {
    return {
      currency: cashoutData.currency,
      paymentNo: cashoutData.paymentNo,
      purseId: this.getPurseId(cashoutData),
      calcKey: 'psPayeeAmount',
      action: 'process',
      useShortAlias: true,
      amount: cashoutData.amount?.toFixed(2),
      comment: 'withdrawal',
      'details[first_name]': cashoutData.details.first_name,
      'details[last_name]': cashoutData.details.last_name,
    };
  }

  private getPurseId(cashoutData: RequestCashout): string {
    const isINR = cashoutData.currency === 'INR';
    const isEUBanking = cashoutData.method === EUBANKING;
    const isEuroBanking =
      cashoutData.method.toLowerCase().includes('bank') && cashoutData.currency === 'EUR';
    const isOnlineBanking = cashoutData.method.toLowerCase().includes('online banking');
    const isNotOnlineBanking =
      cashoutData.method.toLowerCase().includes('bank') && !isOnlineBanking;

    if (isINR) {
      return this.indBankingPurseId;
    } else if (isEUBanking || isEuroBanking) {
      return this.sepaPurseId;
    } else if (isOnlineBanking) {
      return this.germanyBankingPurseId;
    } else if (isNotOnlineBanking) {
      return this.sepaPurseId;
    } else {
      return this.purseId;
    }
  }

  private getMethodSpecificParams(cashoutData: RequestCashout) {
    if (cashoutData.currency === 'INR') {
      return this.getIndBankingDetails(cashoutData);
    } else if (
      cashoutData.method === EUBANKING ||
      cashoutData.method.toLowerCase().includes('bank')
    ) {
      return this.getEuBankingDetails(cashoutData);
    } else {
      return this.getCardDetails(cashoutData);
    }
  }

  private getCardDetails(cashoutData: RequestCashout) {
    return {
      method: 'card',
      'details[card]': cashoutData.details.card,
      'details[phone]': cashoutData.details.phone?.replace('+', ''),
    };
  }

  private getEuBankingDetails(cashoutData: RequestCashout) {
    return {
      method: EUBANKING,
      'details[iban]': cashoutData.details.iban,
      'details[country]': cashoutData.details.country,
      'details[city]': cashoutData.details.city,
      'details[customer_address]': cashoutData.details.customer_address,
      'details[post_code]': cashoutData.details.post_code,
    };
  }

  private getIndBankingDetails(cashoutData: RequestCashout) {
    return {
      method: INDBANKING,
      'details[account_number]': cashoutData.details.account_number,
      'details[ifsc]': cashoutData.details.ifsc_code,
    };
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

  async getMerchantBalance(): Promise<MerchantBalanceData> {
    try {
      const response = await this.apiClient.get('/v1/purse', {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    } catch (error) {
      this.logger.error(error instanceof Error ? error.message : JSON.stringify(error));
      throw error;
    }
  }
}
