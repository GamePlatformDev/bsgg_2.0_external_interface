import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { EUBANKING, INDBANKING } from '@bsgg/components/interkassa/interkassa.constants';
import { getErrorInterceptor } from '@bsgg/lib/axios';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';
import dayjs from 'dayjs';
import { isNil, isPlainObject, omit, omitBy, sortBy } from 'lodash';
import * as querystring from 'querystring';
import { v4 as uuid } from 'uuid';

import {
  CashOutCallbackBody,
  DepositCallbackPayload,
  InterkassaBrowserInput,
  InterkassaBrowserParams,
  InterkassaCallbacksInput,
  InterkassaConfig,
  InterkassaDepositConfig,
  InterkassaDepositInput,
  InterkassaDepositResponse,
  InterkassaDepositRpcPayload,
  InterkassaDepositRpcResponse,
  InterkassaInteractionParams,
  InterkassaMethodKey,
  InterkassaPayerInput,
  InterkassaPayerParams,
  InterkassaPaymentInput,
  InterkassaPaymentOptions,
  InterkassaPaymentParams,
  InterkassaProtocolParams,
  MerchantBalanceData,
  RequestCashout,
} from './interkassa.types';

export class InterkassaComponent {
  private readonly logger: Logger;
  private readonly apiClient: AxiosInstance;
  private readonly sciClient: AxiosInstance;
  private readonly betswap: BetswapComponent;

  private readonly config: InterkassaConfig;
  private readonly depositConfigMap: { [key: string]: InterkassaDepositConfig | undefined } = {};

  static APayMethods = new Set<InterkassaMethodKey>([
    // STD Checkout is not here intentionally - Exception is only for named methods
    InterkassaMethodKey.APAY,
    InterkassaMethodKey.APAY_TRUSTED,
  ]);

  static GPayMethods = new Set<InterkassaMethodKey>([
    // STD Checkout is not here intentionally - Exception is only for named methods
    InterkassaMethodKey.GPAY,
    InterkassaMethodKey.GPAY_TRUSTED,
  ]);

  constructor(rpc: RpcComponent, betswap: BetswapComponent, config: InterkassaConfig) {
    this.betswap = betswap;
    this.config = config;
    this.logger = new Logger('interkassa');

    rpc.registerHandler(RpcCommand.CreateInterkassaDeposit, (data) =>
      this.createDepositRequest(data as InterkassaDepositInput),
    );

    rpc.registerHandler(RpcCommand.GetInterkassaTransactionStatus, (transactions_id) =>
      this.getTransactionStatus(transactions_id as number[]),
    );

    rpc.registerHandler(RpcCommand.RequestInterkassaCashout, (data) =>
      this.requestCashout(data as RequestCashout),
    );

    rpc.registerHandler(RpcCommand.GetInterkassaMerchantBalance, () => this.getMerchantBalance());

    this.sciClient = axios.create({
      // baseURL: 'https://sci.interkassa.com',
      baseURL: ' https://old-pay.unityfinance.com',
      auth: { username: config.userId, password: config.apiKey },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      maxRedirects: 0,
      validateStatus: (status) => status >= 200 && status < 400,
    });

    this.apiClient = axios.create({
      // baseURL: 'https://api.interkassa.com',
      baseURL: 'https://old-api.unityfinance.com',
      auth: { username: config.userId, password: config.apiKey },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      maxRedirects: 0,
    });

    const errorInterceptor = getErrorInterceptor(this.logger);
    this.sciClient.interceptors.response.use((response) => response, errorInterceptor);
    this.apiClient.interceptors.response.use((response) => response, errorInterceptor);

    this.depositConfigMap = {
      [InterkassaMethodKey.VISA]: {
        checkoutId: config.visaMcCheckoutId,
        secret: config.visaMcSecret,
        method: 'visa',
      },
      [InterkassaMethodKey.MASTERCARD]: {
        checkoutId: config.visaMcCheckoutId,
        secret: config.visaMcSecret,
        method: 'mastercard',
      },
      [InterkassaMethodKey.VISA_TRUSTED]: {
        checkoutId: config.visaMcTrustedCheckoutId,
        secret: config.visaMcTrustedSecret,
        method: 'visa',
      },
      [InterkassaMethodKey.MASTERCARD_TRUSTED]: {
        checkoutId: config.visaMcTrustedCheckoutId,
        secret: config.visaMcTrustedSecret,
        method: 'mastercard',
      },
      [InterkassaMethodKey.INDUPI]: {
        checkoutId: config.upiCheckoutId,
        secret: config.upiSecret,
        method: 'indupi',
      },
      [InterkassaMethodKey.INDUPI_TRUSTED]: {
        checkoutId: config.upiTrustedCheckoutId,
        secret: config.upiTrustedSecret,
        method: 'indupi',
      },
      [InterkassaMethodKey.IMPS_TRUSTED]: {
        checkoutId: config.impsTrustedCheckoutId,
        secret: config.impsTrustedSecret,
        method: 'indbanking',
      },
      [InterkassaMethodKey.APAY]: {
        checkoutId: config.apayGpayCheckoutId,
        secret: config.apayGpaySecret,
        method: 'apaym',
      },
      [InterkassaMethodKey.GPAY]: {
        checkoutId: config.apayGpayCheckoutId,
        secret: config.apayGpaySecret,
        method: 'gpaym',
      },
      [InterkassaMethodKey.GPAY_STD]: {
        checkoutId: config.apayGpaySTDCheckoutId,
        secret: config.apayGpaySTDSecret,
        method: 'gpay',
      },
      [InterkassaMethodKey.APAY_STD]: {
        checkoutId: config.apayGpaySTDCheckoutId,
        secret: config.apayGpaySTDSecret,
        method: 'apay',
      },
      [InterkassaMethodKey.APAY_TRUSTED]: {
        checkoutId: config.apayGpayTrustedCheckoutId,
        secret: config.apayGpayTrustedSecret,
        method: 'apaym',
      },
      [InterkassaMethodKey.GPAY_TRUSTED]: {
        checkoutId: config.apayGpayTrustedCheckoutId,
        secret: config.apayGpayTrustedSecret,
        method: 'gpaym',
      },
      [InterkassaMethodKey.BLIK]: {
        checkoutId: config.blikCheckoutId,
        secret: config.blikSecret,
        method: 'blik',
      },
      [InterkassaMethodKey.EU_BANKING]: {
        checkoutId: config.openBankingCheckoutId,
        secret: config.openBankingSecret,
        method: 'eubanking',
      },
      [InterkassaMethodKey.ONLINE_BANKING]: {
        checkoutId: config.onlineBankingCheckoutId,
        secret: config.onlineBankingSecret,
        method: 'eubanking',
      },
      [InterkassaMethodKey.BNB]: {
        checkoutId: config.bnbCheckoutId,
        secret: config.bnbSecret,
        method: 'bnb',
      },
      [InterkassaMethodKey.DOGECOIN]: {
        checkoutId: config.dogecoinCheckoutId,
        secret: config.dogecoinSecret,
        method: 'dogecoin',
      },
      [InterkassaMethodKey.ZCASH]: {
        checkoutId: config.zcashCheckoutId,
        secret: config.zcashSecret,
        method: 'zcash',
      },
      [InterkassaMethodKey.USDTTRC]: {
        checkoutId: config.usdttrcCheckoutId,
        secret: config.usdttrcSecret,
        method: 'usdttrc',
      },
    };
  }

  sortRecursive(source: unknown): unknown {
    if (!isPlainObject(source) && !Array.isArray(source)) return source;
    if (Array.isArray(source)) {
      const sorted = sortBy(source);
      return <unknown[]>sorted.map(this.sortRecursive);
    }
    const keys = Object.keys(source as object);
    return sortBy(keys).reduce((obj, key) => {
      obj[key] = this.sortRecursive((<object>source)[key]);
      return obj;
    }, {});
  }

  private implodeRecursive(arr: unknown[], separator = ':'): string {
    return arr
      .map((item: unknown) => (Array.isArray(item) ? this.implodeRecursive(item, separator) : item))
      .join(separator);
  }

  generateSignature(payload: object, secret: string): string {
    const sorted = <object>this.sortRecursive(omitBy(payload, isNil));
    const stringified = this.implodeRecursive(Object.values(sorted).concat(secret));
    return crypto.createHash('sha256').update(stringified).digest('base64');
  }

  // TODO remove this method for being useless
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

  verifySignature(payload: DepositCallbackPayload): boolean {
    const interkassaSignature = payload.ik_sign;
    const depositConfig = Object.values(this.depositConfigMap).find(
      (config) => config?.checkoutId === payload.ik_co_id,
    );
    if (!depositConfig) {
      this.logger.warn('Unable to verify signature - unknown checkout id');
      return false;
    }
    const signature = this.generateSignature(omit(payload, 'ik_sign'), depositConfig.secret);
    return signature !== interkassaSignature;
  }

  async createDepositRequest(input: InterkassaDepositInput) {
    const { payer, browser, payment, options = {}, callbacks } = input;
    const { method } = payment;
    const { ip } = payer;
    const config = this.depositConfigMap[payment.method];
    if (!config) throw new RpcError('Payment method is not configured for deposits');

    const isApplePay = method && InterkassaComponent.APayMethods.has(method);
    const isGooglePay = method && InterkassaComponent.GPayMethods.has(method);
    const paymentParams = this.buildPaymentParams(payment, options, config);
    const params =
      isApplePay || isGooglePay
        ? paymentParams
        : {
          ...paymentParams,
          ...this.buildPayerParams(payer),
          ...this.buildProtocolParams(method),
          ...this.buildBrowserParams(browser, ip),
          ...this.buildInteractionParams(callbacks, method),
        };

    const payload = omitBy(params, (v) => isNil(v) || v === '');
    const signature = this.generateSignature(payload, config.secret);
    const { headers, data } = await this.sciClient.post<InterkassaDepositResponse>('/', {
      ...payload,
      ik_sign: signature,
    });
    const location = data?.resultData?.paymentForm.action ?? headers.location;
    this.logger.debug(
      `Payload ${JSON.stringify(payload)} -- Location ${location} --secret ${config.secret} -- Base URL: ${this.sciClient.defaults.baseURL}`,
    );

    return { id: params.ik_pm_no, location };
  }

  // TODO Refactor withdrawal flow
  async requestCashout(cashoutData: RequestCashout): Promise<any> {
    try {
      const params = {
        ...this.getCommonParams(cashoutData),
        ...this.getMethodSpecificParams(cashoutData),
      };

      this.logger.info(`Request for cashout: ${JSON.stringify(params)}`);

      const response = await this.sendInterkassaRequest(
        // 'https://api.interkassa.com/v1/withdraw',
        'https://old-api.unityfinance.com/v1/withdraw',
        params,
      );

      this.logger.info(`Response from cashout: ${response}`);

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
    // If payment method is usdttrc, set method to crypto and currency to USDTTRC
    const isUsdttrc = cashoutData.method.toLowerCase() === 'usdttrc';
    const currency = isUsdttrc ? 'USDTTRC' : cashoutData.currency;
    const method = isUsdttrc ? 'crypto' : cashoutData.method;

    // Base parameters for all payment methods
    const params = {
      currency,
      method,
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

    // Add payee details for USDTTRC method
    if (isUsdttrc && cashoutData.details.payee) {
      return {
        ...params,
        'details[payee]': cashoutData.details.payee,
      };
    }

    return params;
  }

  private getPurseId(cashoutData: RequestCashout): string {
    const isINR = cashoutData.currency === 'INR';
    const isEUBanking = cashoutData.method === EUBANKING;
    const isEuroBanking =
      cashoutData.method.toLowerCase().includes('bank') && cashoutData.currency === 'EUR';
    const isOnlineBanking = cashoutData.method.toLowerCase().includes('online banking');
    const isNotOnlineBanking =
      cashoutData.method.toLowerCase().includes('bank') && !isOnlineBanking;
    const isUSDTTRC = cashoutData.method.toLowerCase() === 'usdttrc';

    if (isUSDTTRC) {
      // Use the USDTTRC purse ID for USDTTRC payment method
      return this.config.usdttrcPurseId;
    } else if (isINR) {
      if (cashoutData.method === 'IMPS') {
        return this.config.impsTrustedPurseId;
      }
      if (cashoutData.method === 'upi') {
        return this.config.upiTrustedPurseId;
      }
      return this.config.indBankingPurseId;
    } else if (isEUBanking || isEuroBanking) {
      return this.config.sepaPurseId;
    } else if (isOnlineBanking) {
      return this.config.germanyBankingPurseId;
    } else if (isNotOnlineBanking) {
      return this.config.sepaPurseId;
    } else {
      return this.config.purseId;
    }
  }

  private getMethodSpecificParams(cashoutData: RequestCashout) {
    // Check for USDTTRC method first
    if (cashoutData.method.toLowerCase() === 'usdttrc') {
      return this.getUsdttrcDetails(cashoutData);
    } else if (cashoutData.currency === 'INR') {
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

  private getUsdttrcDetails(cashoutData: RequestCashout) {
    // Return specific parameters required for USDTTRC transactions
    return {
      'details[payee]': cashoutData.details.payee ? cashoutData.details.payee : '',
    };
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

  async processDeposit(payload: DepositCallbackPayload): Promise<InterkassaDepositRpcResponse> {
    this.logger.info(`Incoming deposit event: ${payload.ik_pm_no} `);
    const isValidSignature = this.verifySignature(payload);
    if (!isValidSignature) {
      this.logger.warn('Signature verification failed');
    }

    const data: InterkassaDepositRpcPayload = {
      txId: payload.ik_pm_no,
      status: payload.ik_inv_st,
      paymentMethod: payload.ik_payment_method,
      paymentCurrency: payload.ik_payment_currency,
      currencyCode: payload.ik_cur,
      checkoutId: payload.ik_co_id,
      amount: payload.ik_am,
      cardMask: payload.ik_p_card_mask,
      cardToken: payload.ik_p_card_token,
    };
    const response =
      await this.betswap.processInterkassaDeposit<InterkassaDepositRpcResponse>(data);
    this.logger.info(`Deposit event handled: ${response?.result} ${response?.message ?? ''}`);
    return response;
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

  private buildPaymentParams(
    input: InterkassaPaymentInput,
    options: InterkassaPaymentOptions,
    config: InterkassaDepositConfig,
  ): InterkassaPaymentParams {
    const params = omitBy(
      {
        ik_co_id: config.checkoutId,
        ik_pm_no: uuid(),
        ik_cur: input.currencyCode,
        ik_am: input.amount,
        ik_desc: input.desc,
        ik_exp: options.expiresAt
          ? dayjs(options.expiresAt).format('YYYY-MM-DD HH:mm:ss')
          : undefined,
        ik_ltm: options.lifetime,
        ik_pay_token: input.paymentToken,
        ik_payment_method: config.method,
        ik_payment_currency: input.currencyCode,
        // Below values are not used in current integration
        ik_mcc: undefined,
        ik_products: undefined,
        ik_display_amount: undefined,
        ik_display_currency: undefined,
      },
      isNil,
    );
    return params as unknown as InterkassaPaymentParams;
  }

  private buildPayerParams(input: InterkassaPayerInput): InterkassaPayerParams {
    return {
      ik_customer_email: input.email,
      ik_customer_phone: input.phone,
      ik_customer_first_name: input.firstName,
      ik_customer_last_name: input.lastName,
      ik_customer_ip: input.ip,
      ik_customer_country: input.country,
      ik_customer_state: input.state,
      ik_customer_city: input.city,
      ik_customer_address: input.address,
      ik_customer_post_code: input.postCode,
    };
  }

  private buildProtocolParams(method: InterkassaMethodKey): InterkassaProtocolParams {
    const isApplePay = InterkassaComponent.APayMethods.has(method);
    const isGooglePay = InterkassaComponent.GPayMethods.has(method);

    const params = omitBy(
      {
        ik_act: !isApplePay && !isGooglePay ? 'process' : undefined,
        ik_int: !isApplePay && !isGooglePay ? 'json' : undefined,
        // ik_mode: 'invoice',
        ik_mode: undefined,
        ik_sub_acc_no: undefined,
      },
      isNil,
    );
    return params as unknown as InterkassaProtocolParams;
  }

  private buildBrowserParams(input: InterkassaBrowserInput, ip: string): InterkassaBrowserParams {
    return {
      ik_browser_color_depth: input.colorDepth,
      ik_browser_ip_address: ip,
      ik_browser_language: input.language,
      ik_browser_screen_height: input.screenHeight,
      ik_browser_screen_width: input.screenWidth,
      ik_browser_time_zone: input.timezone,
      ik_browser_time_zone_offset: input.timezoneOffset,
      ik_browser_java_enabled: input.javaEnabled,
      ik_browser_java_script_enabled: input.javascriptEnabled,
      ik_browser_accept_header: input.acceptHeader,
      ik_browser_user_agent: input.userAgent,
    };
  }

  private buildInteractionParams(
    input: InterkassaCallbacksInput,
    method: InterkassaMethodKey,
  ): InterkassaInteractionParams {
    const useResultUrl = [
      InterkassaMethodKey.ONLINE_BANKING,
      InterkassaMethodKey.EU_BANKING,
    ].includes(method);

    return {
      ik_ia_u: input.url, // url
      ik_ia_m: input.method, // method
      ik_suc_u: useResultUrl ? undefined : input.success, // success url
      ik_fal_u: useResultUrl ? undefined : input.failure, // failure url
      ik_result_url: useResultUrl ? input.success : undefined, // result url
    };
  }
}
