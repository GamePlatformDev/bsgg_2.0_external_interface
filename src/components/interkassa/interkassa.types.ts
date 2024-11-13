// Request Deposit Type
export interface RequestDeposit {
  ik_co_id: string;
  ik_pm_no: string;
  ik_cur: string;
  ik_am: string;
  ik_desc: string;
  ik_sign: string;
  ik_ia_u: string;
  ik_ia_m: string;
  ik_suc_u: string;
  ik_fal_u: string;
  is_trusted: boolean;
  ik_customer_last_name: string;
  ik_customer_first_name: string;
  ik_customer_email: string;
  ik_customer_ip: string;
  ik_browser_ip_address: string;
  method: string;
  ik_pay_token?: string;
}

export interface CallbackBody {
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
  ik_p_card_mask?: string;
  ik_p_card_token?: string;
}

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
