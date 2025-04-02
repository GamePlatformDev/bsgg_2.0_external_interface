// Import the RupeepayConfig type for type safety
import { RupeepayConfig } from './rupeepay.types';

export const RUPEEPAY_API_REQUEST_PATH = '/api/process/request';

// Define payment method constants to avoid string literals
export const PAYMENT_METHODS = {
  NETBANKING: 'netbanking',
  BANKTRANSFER: 'BANKTRANSFER',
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

// Define currency-specific base URLs - defined as a function to use config values
// Sandbox base URL is consistent across all currencies
export const getCurrencyBaseUrlMap = (
  config: RupeepayConfig,
): Record<string, { prod: string; sandbox: string }> => ({
  // Pakistani Rupee - uses the environment config
  PKR: {
    prod: config.pkrBaseURL,
    sandbox: config.testBaseURL,
  },
  // Default base URLs (used for any currency not explicitly mapped)
  default: {
    prod: config.baseURL,
    sandbox: config.testBaseURL,
  },
});

// Map of currency and payment method combinations to country codes for sandbox mode
export const RUPEEPAY_SANDBOX_COUNTRY_MAPPING: Record<string, Record<string, string>> = {
  // Pakistani Rupee mappings
  PKR: {
    [PAYMENT_METHODS.WALLET]: 'pk',
    default: 'pk',
  },
  // Indian Rupee mappings (default)
  INR: {
    [PAYMENT_METHODS.WALLET]: 'in',
    default: 'in',
  },
  // Default country for any unspecified currency
  default: {
    [PAYMENT_METHODS.WALLET]: 'in',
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
