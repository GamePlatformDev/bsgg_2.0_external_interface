import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  getCurrencyBaseUrlMap,
  PAYMENT_METHOD_CONFIG_MAP,
  PAYMENT_METHODS,
  RUPEEPAY_API_REQUEST_PATH,
  RUPEEPAY_SANDBOX_COUNTRY_MAPPING,
  RUPEEPAY_WITHDRAWAL_REQUIREMENTS,
} from '@bsgg/components/rupeepay/rupeepay.constants';
import {
  RupeepayConfig,
  RupeepayDepositInput,
  RupeepayDepositRequestPayload,
  RupeepayDepositResponse,
  RupeepayDepositRpcPayload,
  RupeepayDepositRpcResponse,
  RupeepayWithdrawalCallbackPayload,
  RupeepayWithdrawalInput,
  RupeepayWithdrawalRequestPayload,
  RupeepayWithdrawalResponse,
  RupeepayWithdrawalRpcPayload,
} from '@bsgg/components/rupeepay/rupeepay.types';
import { getErrorInterceptor } from '@bsgg/lib/axios';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';
import { isNil, omitBy } from 'lodash';
import { v4 as uuid } from 'uuid';

export class RupeepayComponent {
  private readonly logger: Logger;
  private readonly apiClient: AxiosInstance;
  private readonly betswap: BetswapComponent;
  private readonly config: RupeepayConfig;
  private readonly currencyBaseUrlMap: Record<string, { prod: string; sandbox: string }>;

  constructor(rpc: RpcComponent, betswap: BetswapComponent, config: RupeepayConfig) {
    this.betswap = betswap;
    this.config = config;
    this.logger = new Logger('rupeepay');

    // Initialize the currency base URL map
    this.currencyBaseUrlMap = getCurrencyBaseUrlMap(config);

    // Register RPC handlers
    rpc.registerHandler(RpcCommand.CreateRupeepayDeposit, (data) =>
      this.createDepositRequest(data as RupeepayDepositInput),
    );
    rpc.registerHandler(RpcCommand.RequestRupeepayCashout, (data) =>
      this.createWithdrawalRequest(data as RupeepayWithdrawalInput),
    );

    // Initialize the API client with default base URL (without path)
    // The actual base URL will be determined at request time based on currency
    const baseURL = config.sandboxMode ? config.testBaseURL : config.baseURL;

    this.apiClient = axios.create({
      baseURL,
      headers: {
        'Content-Type': 'application/json',
        'X-Version': '1.0',
      },
    });

    const errorInterceptor = getErrorInterceptor(this.logger);
    this.apiClient.interceptors.response.use((response) => response, errorInterceptor);
  }

  /**
   * Get the appropriate midcode and midsecret based on the payment method
   * @param paymentMethod The payment method (e.g., 'netbanking', 'upi')
   * @param currency The currency code (e.g., 'PKR', 'INR')
   * @returns An object containing the midcode and midsecret to use
   */
  private getPaymentMethodConfig(
    paymentMethod: string,
    currency?: string,
  ): { midcode: string; midsecret: string } {
    // Convert to lowercase for consistent comparison
    const method = paymentMethod?.toLowerCase();

    // Currency parameter is available for future customization based on currency
    // This comment is to acknowledge the parameter's use and prevent linting warnings
    if (currency) {
      this.logger.debug(`Using payment method config for currency: ${currency}`);
    }

    // Check if we have a special configuration for this payment method
    const configMap = PAYMENT_METHOD_CONFIG_MAP[method];

    if (configMap) {
      // Get the configuration property names
      const { midcodeKey, midsecretKey } = configMap;

      // Get the values from the config using the property names
      const midcode = this.config[midcodeKey as keyof RupeepayConfig] as string;
      const midsecret = this.config[midsecretKey as keyof RupeepayConfig] as string;

      // Only use special config if both values are defined
      if (midcode && midsecret) {
        return { midcode, midsecret };
      }
    }

    // Fall back to default config
    return {
      midcode: this.config.midcode,
      midsecret: this.config.midsecret,
    };
  }

  /**
   * Generate the hash for a deposit request using SHA-256 algorithm
   * Format: SHA256(midcode + "~" + merchant_ref_no + "~" + amount + "~" + currency + "~" + midsecret)
   */
  generateDepositRequestHash(
    midcode: string,
    merchant_ref_no: string,
    amount: string,
    currency: string,
    midsecret: string,
  ): string {
    const formattedAmount = parseFloat(amount).toFixed(2);
    const formattedCurrency = currency;
    const plaintext = `${String(midcode)}~${String(merchant_ref_no)}~${formattedAmount}~${formattedCurrency}~${String(midsecret)}`;
    return crypto.createHash('sha256').update(plaintext, 'utf8').digest('hex');
  }

  /**
   * Verify the callback hash from the payment gateway
   * Format: SHA256(midcode + transaction_id + amount + midsecret)
   */
  verifyCallbackHash(
    midcode: string,
    transaction_id: string,
    amount: string,
    midsecret: string,
    receivedHash: string,
  ): boolean {
    const formattedAmount = parseFloat(amount).toFixed(2);
    const plaintext = `${String(midcode)}${String(transaction_id)}${formattedAmount}${String(midsecret)}`;
    const calculatedHash = crypto.createHash('sha256').update(plaintext).digest('hex');
    return calculatedHash === receivedHash;
  }

  /**
   * Generate the hash for a NetBanking withdrawal request using SHA-256 algorithm
   * Format: SHA256(midcode + "~" + account_holder_name + "~" + account_number + "~" + bank_code + "~" + amount + "~" + currency + "~" + bank_name + "~" + midsecret)
   */
  generateNetBankingWithdrawalRequestHash(
    midcode: string,
    account_holder_name: string,
    account_number: string,
    bank_code: string,
    amount: string,
    currency: string,
    bank_name: string,
    midsecret: string,
  ): string {
    const formattedAmount = parseFloat(amount).toFixed(2);
    const plaintext = `${midcode}~${account_holder_name}~${account_number}~${bank_code}~${formattedAmount}~${currency}~${bank_name}~${midsecret}`;
    console.log('Plain text', plaintext);
    return crypto.createHash('sha256').update(plaintext, 'utf8').digest('hex');
  }

  /**
   * Verify the withdrawal callback hash
   * Format: SHA256(key + payoutid + amount (with 2 decimal points) + midsecret)
   */
  verifyWithdrawalCallbackHash(
    key: string,
    payoutid: string,
    amount: string,
    midsecret: string,
    receivedHash: string,
  ): boolean {
    // Ensure amount has 2 decimal places
    const formattedAmount = parseFloat(amount).toFixed(2);
    const plaintext = `${String(key)}${String(payoutid)}${formattedAmount}${String(midsecret)}`;
    const computedHash = crypto.createHash('sha256').update(plaintext, 'utf8').digest('hex');
    this.logger.debug(
      `Verifying withdrawal callback hash: ${plaintext} => ${computedHash} === ${receivedHash}`,
    );
    return computedHash === receivedHash;
  }

  /**
   * Get the appropriate base URL based on currency
   * @param currency The currency code (e.g., 'PKR', 'INR')
   * @returns The base URL to use for the API request
   */
  private getBaseUrl(currency: string): string {
    // Check if we have a specific base URL for this currency
    const urlMap = this.currencyBaseUrlMap[currency] || this.currencyBaseUrlMap.default;

    // Return the appropriate URL based on sandbox mode
    return this.config.sandboxMode ? urlMap.sandbox : urlMap.prod;
  }

  /**
   * Determine the country code based on currency, payment method, and sandbox mode
   * @param currency The currency code (e.g., 'PKR', 'INR')
   * @param paymentMethod The payment method (e.g., 'Wallet', 'UPI')
   * @param userCountry Country code provided in the input
   * @returns The appropriate country code for the request
   */
  private getCountryCode(currency: string, paymentMethod: string, userCountry: string): string {
    // If not in sandbox mode, use the provided country
    // if (!this.config.sandboxMode) {
    //   return userCountry;
    // }

    // In sandbox mode, use the mapping based on currency and payment method
    // Check if the currency exists in our mapping
    const currencyMap =
      RUPEEPAY_SANDBOX_COUNTRY_MAPPING[currency] || RUPEEPAY_SANDBOX_COUNTRY_MAPPING.default;

    // Check if the payment method exists in the currency map
    return currencyMap[paymentMethod] || currencyMap.default;
  }

  /**
   * Validate withdrawal requirements based on currency
   * @param currency The currency code (e.g., 'PKR', 'INR')
   * @param input The withdrawal input data
   * @throws Error if any required field is missing
   */
  private validateWithdrawalRequirements(currency: string, input: RupeepayWithdrawalInput): void {
    // Get required fields for this currency
    const requiredFields =
      RUPEEPAY_WITHDRAWAL_REQUIREMENTS[currency] || RUPEEPAY_WITHDRAWAL_REQUIREMENTS.default;

    // Check for each required field
    for (const field of requiredFields) {
      if (!(field in input) || input[field as keyof RupeepayWithdrawalInput] === undefined) {
        throw new Error(`Field '${field}' is required for ${currency} withdrawals`);
      }
    }
  }

  /**
   * Create a deposit request to Rupeepay
   */
  async createDepositRequest(input: RupeepayDepositInput) {
    try {
      // Create a unique merchant reference number if not provided
      const merchant_ref_no = input.merchant_ref_no || uuid();

      // Get the payment method configuration with currency
      const { midcode, midsecret } = this.getPaymentMethodConfig(
        input.paymentmethod,
        input.currency,
      );

      // Generate hash for the request
      const hash = this.generateDepositRequestHash(
        midcode,
        merchant_ref_no,
        input.amount,
        input.currency,
        midsecret,
      );

      // Get the appropriate country code based on currency and payment method
      const country = this.getCountryCode(input.currency, input.payby || '', input.country);

      // Get the base URL for this currency
      const baseURL = this.getBaseUrl(input.currency);

      // Prepare request payload
      const payload: RupeepayDepositRequestPayload = {
        request_type: 'deposit',
        data: {
          ...input,
          payby: input.paymentmethod,
          midcode: midcode,
          country,
          merchant_ref_no,
          hash,
          return_url: this.config.returnUrl,
          notification_url: this.config.payinCallbackUrl,
        },
      };

      // Remove any null or undefined values
      const cleanPayload = omitBy(payload, isNil) as RupeepayDepositRequestPayload;

      this.logger.debug(`Creating Rupeepay deposit with payload: ${JSON.stringify(cleanPayload)}`);

      // Make API request with dynamic path and currency-specific base URL
      const { data } = await this.apiClient.post<RupeepayDepositResponse>(
        RUPEEPAY_API_REQUEST_PATH,
        cleanPayload,
        { baseURL }, // Override the base URL for this specific request
      );

      this.logger.debug(`Rupeepay deposit response: ${JSON.stringify(data)}`);

      // Return the transaction ID and payment URL
      return {
        transaction_id: data.data.transaction_id,
        merchant_ref_no: data.merchant_ref_no,
        checkout_url: data.data.checkout_url,
        amount: data.data.amount,
        status: data.data.status,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`Rupeepay deposit request failed: ${errorMessage}`);
      throw new RpcError(`Failed to process payment request: ${errorMessage || 'Unknown error'}`);
    }
  }

  /**
   * Create a withdrawal request to Rupeepay
   */
  async createWithdrawalRequest(
    input: RupeepayWithdrawalInput,
  ): Promise<RupeepayWithdrawalRpcPayload> {
    try {
      this.logger.debug(`Creating Rupeepay withdrawal request: ${JSON.stringify(input)}`);

      // Validate currency-specific requirements
      this.validateWithdrawalRequirements(input.currency, input);

      // Determine which midcode and midsecret to use based on payment method
      let midcode = this.config.payoutMidcode;
      let midsecret = this.config.payoutMidsecret;

      // For wallet payment method, use wallet-specific credentials
      if (input.payby?.toLowerCase() === PAYMENT_METHODS.WALLET) {
        midcode = this.config.walletMidCode;
        midsecret = this.config.walletMidSecret;
        this.logger.debug('Using wallet-specific credentials for withdrawal');
      }

      // Generate the hash for NetBanking withdrawal
      const hash = this.generateNetBankingWithdrawalRequestHash(
        midcode,
        input.account_holder_name,
        input.account_number,
        input.bank_code,
        input.amount,
        input.currency,
        input.bank_name ?? '',
        midsecret,
      );

      // Get the appropriate country code using the same logic as for deposits
      const country = this.getCountryCode(input.currency, input.payby, input.country);

      // Get the base URL for this currency
      const baseURL = this.getBaseUrl(input.currency);

      // Prepare the withdrawal request payload
      const payload: RupeepayWithdrawalRequestPayload = {
        request_type: 'Withdrawal',
        data: {
          ...input,
          hash,
          midcode, // Use the determined midcode based on payment method
          notification_url: this.config.payoutCallbackUrl,
          currency: input.currency.toLowerCase(),
          country,
        },
      };

      this.logger.debug(`Creating Rupeepay withdrawal request payload: ${JSON.stringify(payload)}`);

      // Send the withdrawal request to Rupeepay with dynamic path and currency-specific base URL
      const response = await this.apiClient.post<RupeepayWithdrawalResponse>(
        RUPEEPAY_API_REQUEST_PATH,
        payload,
        { baseURL }, // Override the base URL for this specific request
      );

      this.logger.debug(`Rupeepay withdrawal response: ${JSON.stringify(response.data)}`);

      // If the request was not successful, throw an error
      if (!response.data.success) {
        const errorMessage = response.data.error
          ? response.data.error.map((e) => `${e.errorcode}: ${e.errormessage}`).join(', ')
          : 'Unknown error';
        throw new Error(`Withdrawal request failed: ${errorMessage}`);
      }

      // If no data is returned, throw an error
      if (!response.data.data) {
        throw new Error('Withdrawal response did not contain any data');
      }

      const data = response.data.data;

      // Return the transaction details
      return {
        txId: data.transaction_id,
        status: data.status,
        amount: data.amount.toString(),
        merchantRefNo: data.merchant_ref_no,
        message: data.message,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`Rupeepay withdrawal request failed: ${errorMessage}`);
      throw new RpcError(
        `Failed to process withdrawal request: ${errorMessage || 'Unknown error'}`,
      );
    }
  }

  /**
   * Process a payment callback from Rupeepay
   */
  async processPaymentCallback(payload: any): Promise<RupeepayDepositRpcResponse> {
    try {
      this.logger.debug(`Processing Rupeepay callback: ${JSON.stringify(payload)}`);

      // Get transaction ID from either new or legacy field
      const transactionId = payload.txid || payload.transaction_id;

      if (!transactionId) {
        this.logger.error('Missing transaction ID in callback request');
        throw new Error('Missing transaction ID');
      }

      // Map payload fields from either new or legacy names
      const merchantRefNo = payload.Ref1 || payload.merchant_ref_no;
      const paymentMethod = payload.payby || payload.payment_method;
      const paymentCurrency = payload.currency || payload.payment_currency;

      // Create response payload for internal systems
      const data: RupeepayDepositRpcPayload = {
        txId: transactionId,
        status: payload.status,
        paymentMethod: paymentMethod,
        paymentCurrency: paymentCurrency,
        amount: payload.amount,
        merchantRefNo: merchantRefNo,
        // If vpa field is present (UPI payments), include it
        ...(payload.vpa ? { vpa: payload.vpa } : {}),
      };

      const response = await this.betswap.processRupeepayDeposit<RupeepayDepositRpcResponse>(data);
      this.logger.info(`Deposit event handled: ${response?.result} ${response?.message ?? ''}`);
      return response;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to process Rupeepay callback: ${errorMessage}`);
      throw new RpcError(`Failed to process payment callback: ${errorMessage || 'Unknown error'}`);
    }
  }

  /**
   * Process a withdrawal callback from Rupeepay
   * Format: POST with application/x-www-form-urlencoded content type
   * Following section 4.2.3 Callback Parameters for Withdrawal/Payout
   */
  async processWithdrawalCallback(payload: RupeepayWithdrawalCallbackPayload): Promise<void> {
    try {
      this.logger.debug(`Processing Rupeepay withdrawal callback: ${JSON.stringify(payload)}`);

      // Verify required fields according to section 4.2.3
      if (
        !payload.key ||
        !payload.payoutid ||
        !payload.reference1 ||
        !payload.amount ||
        !payload.status ||
        !payload.hash
      ) {
        this.logger.warn('Missing required fields in withdrawal callback payload');
        throw new Error('Missing required fields in withdrawal callback payload');
      }

      // Determine which midsecret to use based on payment method
      let midsecret = this.config.payoutMidsecret;

      // Check if the payment method is wallet from the payload
      if (payload.payoutby?.toLowerCase() === PAYMENT_METHODS.WALLET) {
        midsecret = this.config.walletMidSecret;
        this.logger.debug('Using wallet-specific midsecret for withdrawal callback verification');
      }

      // Verify the callback hash with appropriate midsecret
      const isHashValid = this.verifyWithdrawalCallbackHash(
        payload.key,
        payload.payoutid,
        payload.amount,
        midsecret,
        payload.hash,
      );

      if (!isHashValid) {
        this.logger.warn('Rupeepay withdrawal callback hash verification failed');
        throw new Error('Hash verification failed');
      }

      // Map the withdrawal response to a standardized format
      const withdrawalData = {
        txId: payload.payoutid,
        merchantRefNo: payload.reference1,
        amount: payload.amount,
        status: payload.status,
        message: payload.remark,
        utrNumber: payload.utrnumber,
        payoutType: payload.payoutby,
      };

      try {
        this.logger.debug(`Processing withdrawal data: ${JSON.stringify(withdrawalData)}`);
        await this.betswap
          .processRupeepayWithdrawal<unknown>(withdrawalData)
          .catch((err) =>
            this.logger.error(
              `Error in processRupeepayWithdrawal: ${err instanceof Error ? err.message : JSON.stringify(err)}`,
            ),
          );
      } catch (error) {
        this.logger.error(error instanceof Error ? error.message : JSON.stringify(error));
      }

      // Processing complete
    } catch (error) {
      this.logger.error(
        `Error processing withdrawal callback: ${error instanceof Error ? error.message : JSON.stringify(error)}`,
      );
    }
  }
}
