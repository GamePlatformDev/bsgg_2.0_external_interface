export type InterkassaConfig = {
  apiKey: string;
  visaMcCheckoutId: string;
  visaMcTrustedCheckoutId: string;
  payoutCheckoutId: string;
  apayGpayCheckoutId: string;
  apayGpayTrustedCheckoutId: string;
  apayGpaySTDCheckoutId: string;
  openBankingCheckoutId: string;
  upiCheckoutId: string;
  upiTrustedCheckoutId: string;
  impsTrustedCheckoutId: string;
  blikCheckoutId: string;
  onlineBankingCheckoutId: string;
  bnbCheckoutId: string;
  dogecoinCheckoutId: string;
  zcashCheckoutId: string;
  purseId: string;
  sepaPurseId: string;
  indBankingPurseId: string;
  blikPurseId: string;
  germanyBankingPurseId: string;
  impsTrustedPurseId: string;
  upiTrustedPurseId: string;
  usdttrcPurseId: string;
  userId: string;
  visaMcSecret: string;
  visaMcTrustedSecret: string;
  payoutSecret: string;
  apayGpaySecret: string;
  apayGpayTrustedSecret: string;
  apayGpaySTDSecret: string;
  openBankingSecret: string;
  upiSecret: string;
  upiTrustedSecret: string;
  impsTrustedSecret: string;
  blikSecret: string;
  onlineBankingSecret: string;
  bnbSecret: string;
  dogecoinSecret: string;
  zcashSecret: string;
  usdttrcSecret: string;
  usdttrcCheckoutId: string;
  interkassaReturnURL: string;
};

export type DepositCallbackPayload = {
  ik_payment_method: string;
  ik_payment_currency: string;
  ik_cur: string;
  ik_co_id: string;
  ik_co_prs_id: string;
  ik_inv_st: InterkassaInvoiceStatus;
  ik_inv_crt: string;
  ik_inv_prc: string;
  ik_trn_id: string;
  ik_pm_no: string;
  ik_am: number;
  ik_co_rfn: string;
  ik_ps_price: number;
  ik_desc: string;
  ik_customer_last_name: string;
  ik_customer_first_name: string;
  ik_sign: string;
  ik_p_card_mask?: string;
  ik_p_card_token?: string;
};

export interface CashOutCallbackBody {
  ik_payment_method: string;
  ik_payment_currency: string;
  ik_cur: string;
  ik_co_id: string;
  ik_co_prs_id: string;
  ik_inv_st: string;
  ik_inv_crt: string;
  ik_inv_prc: string;
  ik_trn_id: string;
  ik_pm_no: string;
  ik_am: number;
  ik_co_rfn: string;
  ik_ps_price: number;
  ik_desc: string;
  ik_customer_last_name: string;
  ik_customer_first_name: string;
  ik_sign: string;
}

export interface RequestCashout {
  amount: number;
  purseId: string;
  calcKey: string;
  action: string;
  paymentNo: number;
  useShortAlias: boolean;
  method: string;
  currency: string;
  comment: string;
  details: {
    card: string;
    first_name: string;
    last_name: string;
    phone: string;
    country: string;
    city: string;
    customer_address: string;
    post_code: string;
    iban: string;
    account_number: string;
    ifsc_code: string;
    payee?: string; // Added for USDTTRC payments
  };
}
export interface Settings {
  co: string;
}

export interface Currency {
  id: string;
  accountId: string;
  type: string;
  name: string;
  status: string;
  balance: string;
  frozen: string;
  turnover: string;
  settings: Settings;
  created: string;
  blockedAmount: string;
}

export interface MerchantBalanceData {
  [key: string]: Currency;
}

// NEW VERSION

export enum InterkassaMethodKey {
  EU_BANKING = 'EU_BANKING',
  VISA = 'VISA',
  VISA_TRUSTED = 'VISA_TRUSTED',
  MASTERCARD = 'MASTERCARD',
  MASTERCARD_TRUSTED = 'MASTERCARD_TRUSTED',
  GPAY = 'GPAY',
  APAY = 'APAY',
  GPAY_STD = 'GPAY_STD',
  APAY_STD = 'APAY_STD',
  GPAY_TRUSTED = 'GPAY_TRUSTED',
  APAY_TRUSTED = 'APAY_TRUSTED',
  // INDBANKING = 'IndBanking',
  INDUPI = 'INDUPI',
  INDUPI_TRUSTED = 'INDUPI_TRUSTED',
  IMPS_TRUSTED = 'IMPS_TRUSTED',
  BLIK = 'BLIK',
  ONLINE_BANKING = 'ONLINE_BANKING',
  BNB = 'BNB',
  DOGECOIN = 'DOGECOIN',
  ZCASH = 'ZCASH',
  USDTTRC = 'USDTTRC',
}

export type InterkassaDepositConfig = {
  checkoutId: string;
  secret: string;
  method: string;
};

export type InterkassaDepositInput = {
  payer: InterkassaPayerInput;
  payment: InterkassaPaymentInput;
  options?: InterkassaPaymentOptions;
  browser: InterkassaBrowserInput;
  callbacks: InterkassaCallbacksInput;
};

export type InterkassaPayerInput = {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  country: string;
  state?: string;
  city?: string;
  address?: string;
  postCode?: string;
  ip: string;
};

export type InterkassaPaymentInput = {
  method: InterkassaMethodKey;
  currencyCode: string;
  amount: number;
  desc: string;
  paymentToken: string;
};

export type InterkassaPaymentOptions = {
  expiresAt?: Date;
  lifetime?: number; // in seconds
};

export type InterkassaBrowserInput = {
  colorDepth: number;
  language: string;
  screenHeight: number;
  screenWidth: number;
  timezone: string;
  timezoneOffset: number;
  javaEnabled: boolean;
  javascriptEnabled: boolean;
  acceptHeader: string;
  userAgent: string;
};

export type InterkassaCallbacksInput = {
  url?: string;
  method?: string;
  success?: string;
  failure?: string;
};

export type InterkassaPaymentParams = {
  ik_co_id: string;
  ik_pm_no: string;
  ik_cur: string;
  ik_am: number;
  ik_desc: string;
  ik_exp?: string; // Date
  ik_ltm?: number; // number
  ik_pay_token?: string;
  ik_mcc?: string;
  ik_products?: InterkassaProductData[];
  ik_display_amount?: number;
  ik_display_currency?: string;
  // payment data, should we move it out of this type?
  ik_payment_method?: string;
  ik_payment_currency?: string;
};

export type InterkassaPayerParams = {
  ik_customer_email?: string;
  ik_customer_phone?: string;
  ik_customer_first_name?: string;
  ik_customer_last_name?: string;
  ik_customer_ip?: string;
  ik_customer_country?: string;
  ik_customer_state?: string;
  ik_customer_city?: string;
  ik_customer_address?: string;
  ik_customer_post_code?: string;
};

export type InterkassaInteractionParams = {
  ik_ia_u?: string; // url
  ik_ia_m?: string; // method
  ik_suc_u?: string; // success url
  ik_fal_u?: string; // failure url
  ik_result_url?: string; // result url
};

export type InterkassaProtocolParams = {
  ik_act?: string;
  ik_int?: 'json' | 'web';
  ik_sub_acc_no?: string;
  ik_mode?: 'invoice';
};

export type InterkassaProductData = {
  id: string;
  // no need in betswap.gg
};

export type InterkassaBrowserParams = {
  ik_browser_color_depth: number;
  ik_browser_ip_address: string;
  ik_browser_language: string;
  ik_browser_screen_height: number;
  ik_browser_screen_width: number;
  ik_browser_time_zone: string;
  ik_browser_time_zone_offset: number;
  ik_browser_java_enabled: boolean;
  ik_browser_java_script_enabled: boolean;
  ik_browser_accept_header: string;
  ik_browser_user_agent: string;
};

export type InterkassaDepositRpcPayload = {
  txId: string;
  status: InterkassaInvoiceStatus;
  paymentMethod: string;
  paymentCurrency: string;
  currencyCode: string;
  checkoutId: string;
  amount: number;
  cardMask?: string;
  cardToken?: string;
};

export type InterkassaDepositRpcResponse = {
  code?: number;
  result: string;
  message?: string;
};

export enum InterkassaInvoiceStatus {
  new = 'new',
  wait_accept = 'wait_accept',
  process = 'process',
  chargeback = 'chargeback',
  expired = 'expired',
  refunded = 'refunded',
  success = 'success',
  canceled = 'canceled',
  chargebacked = 'chargebacked',
  refund = 'refund',
  partial_refunded = 'partial_refunded',
  blocked = 'blocked',
  on_review = 'on_review',
  corrected = 'corrected',
}

export type InterkassaDepositResponse = {
  resultCode: number;
  resultMsg: string;
  resultData?: {
    paymentForm: {
      action: string;
      method: 'get' | 'post' | 'put';
      parameters: {
        'x-request-id': string;
      };
    };
  };
};
