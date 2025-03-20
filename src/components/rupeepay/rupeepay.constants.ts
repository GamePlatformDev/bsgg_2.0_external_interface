export const RUPEEPAY_API_REQUEST_PATH = '/api/process/request';

// Define payment method constants to avoid string literals
export const PAYMENT_METHODS = {
  NETBANKING: 'netbanking',
  UPI: 'upi',
  WALLET: 'wallet',
};

// Map of payment methods to their configuration property names
export const PAYMENT_METHOD_CONFIG_MAP = {
  [PAYMENT_METHODS.NETBANKING]: {
    midcodeKey: 'netbankingMidCode',
    midsecretKey: 'netbankingMidSecret',
  },
  [PAYMENT_METHODS.UPI]: {
    midcodeKey: 'upiMidCode',
    midsecretKey: 'upiMidSecret',
  },
  [PAYMENT_METHODS.WALLET]: {
    midcodeKey: 'walletMidCode',
    midsecretKey: 'walletMidSecret',
  },
};

// Map of currency and payment method combinations to country codes for sandbox mode
export const RUPEEPAY_SANDBOX_COUNTRY_MAPPING: Record<string, Record<string, string>> = {
  // Pakistani Rupee mappings
  PKR: {
    Wallet: 'pk',
    default: 'pk',
  },
  // Indian Rupee mappings (default)
  INR: {
    default: 'in',
  },
  // Default country for any unspecified currency
  default: {
    default: 'in',
  },
};

// Required fields for withdrawals by currency
export const RUPEEPAY_WITHDRAWAL_REQUIREMENTS: Record<string, string[]> = {
  // Pakistani Rupee (PKR) specific requirements
  PKR: ['document_id', 'processor_bankcode'],
  // Default requirements for any currency
  default: [],
};
