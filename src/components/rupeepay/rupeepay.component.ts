import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcError } from '@bsgg/components/common/rabbitmq';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import { RUPEEPAY_API_REQUEST_PATH } from '@bsgg/components/rupeepay/rupeepay.constants';
import {
  RupeepayConfig,
  RupeepayDepositInput,
  RupeepayDepositRequestPayload,
  RupeepayDepositResponse,
  RupeepayDepositRpcPayload,
  RupeepayDepositRpcResponse,
  RupeepayWithdrawalCallbackPayload,
  RupeepayWithdrawalInput,
  RupeepayWithdrawalPaymentMethod,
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

  constructor(rpc: RpcComponent, betswap: BetswapComponent, config: RupeepayConfig) {
    this.betswap = betswap;
    this.config = config;
    this.logger = new Logger('rupeepay');

    // Register RPC handlers
    rpc.registerHandler(RpcCommand.CreateRupeepayDeposit, (data) =>
      this.createDepositRequest(data as RupeepayDepositInput),
    );
    rpc.registerHandler(RpcCommand.CreateRupeepayWithdrawal, (data) =>
      this.createWithdrawalRequest(data as RupeepayWithdrawalInput),
    );

    // Initialize the API client with base URL only (without path)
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
   * Verify the response hash from the API
   * Format: SHA256(midcode + "~" + transaction_id + "~" + merchant_ref_no + "~" + status + "~" + amount + "~" + checkout_url + "~" + midsecret)
   */
  verifyDepositResponseHash(
    midcode: string,
    transaction_id: string,
    merchant_ref_no: string,
    status: string,
    amount: string,
    checkout_url: string,
    midsecret: string,
    receivedHash: string,
  ): boolean {
    const formattedAmount = parseFloat(amount).toFixed(2);
    const plaintext = `${midcode}~${transaction_id}~${merchant_ref_no}~${status}~${formattedAmount}~${checkout_url}~${midsecret}`;
    const calculatedHash = crypto.createHash('sha256').update(plaintext).digest('hex');
    return calculatedHash === receivedHash;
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
    const plaintext = `${midcode}~${account_holder_name}~${account_number}~${bank_code}~${amount}~${currency}~${bank_name}~${midsecret}`;
    return crypto.createHash('sha256').update(plaintext).digest('hex');
  }

  /**
   * Generate the hash for a BankTransfer withdrawal request using SHA-256 algorithm
   * Format: SHA256(midcode + "~" + account_holder_name + "~" + account_number + "~" + bank_code + "~" + amount + "~" + currency + "~" + midsecret)
   */
  generateBankTransferWithdrawalRequestHash(
    midcode: string,
    account_holder_name: string,
    account_number: string,
    bank_code: string,
    amount: string,
    currency: string,
    midsecret: string,
  ): string {
    const plaintext = `${midcode}~${account_holder_name}~${account_number}~${bank_code}~${amount}~${currency}~${midsecret}`;
    return crypto.createHash('sha256').update(plaintext).digest('hex');
  }

  /**
   * Generate the hash for a Wallet withdrawal request using SHA-256 algorithm
   * Format: SHA256(midcode + "~" + merchant_ref_no + "~" + phone + "~" + city + "~" + amount + "~" + currency + "~" + midsecret)
   */
  generateWalletWithdrawalRequestHash(
    midcode: string,
    merchant_ref_no: string,
    phone: string,
    city: string,
    amount: string,
    currency: string,
    midsecret: string,
  ): string {
    const plaintext = `${midcode}~${merchant_ref_no}~${phone}~${city}~${amount}~${currency}~${midsecret}`;
    return crypto.createHash('sha256').update(plaintext).digest('hex');
  }

  /**
   * Verify the withdrawal response hash
   * Format: SHA256(midcode + "~" + transaction_id + "~" + merchant_ref_no + "~" + status + "~" + amount + "~" + midsecret)
   */
  verifyWithdrawalResponseHash(
    midcode: string,
    transaction_id: string,
    merchant_ref_no: string,
    status: string,
    amount: string,
    midsecret: string,
    receivedHash: string,
  ): boolean {
    const plaintext = `${midcode}~${transaction_id}~${merchant_ref_no}~${status}~${amount}~${midsecret}`;
    const computedHash = crypto.createHash('sha256').update(plaintext).digest('hex');
    return computedHash === receivedHash;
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
    const plaintext = `${key}${payoutid}${formattedAmount}${midsecret}`;
    const computedHash = crypto.createHash('sha256').update(plaintext).digest('hex');
    return computedHash === receivedHash;
  }

  /**
   * Create a deposit request to Rupeepay
   */
  async createDepositRequest(input: RupeepayDepositInput) {
    try {
      // Create a unique merchant reference number if not provided
      const merchant_ref_no = input.merchant_ref_no || uuid();

      // Generate hash for the request
      const hash = this.generateDepositRequestHash(
        this.config.midcode,
        merchant_ref_no,
        input.amount,
        input.currency,
        this.config.midsecret,
      );

      // Prepare request payload
      const payload: RupeepayDepositRequestPayload = {
        request_type: 'deposit',
        data: {
          ...input,
          midcode: this.config.midcode,
          country: this.config.sandboxMode ? 'in' : input.country,
          merchant_ref_no,
          hash,
          return_url: this.config.returnUrl,
          notification_url: this.config.payinCallbackUrl,
        },
      };

      // Remove any null or undefined values
      const cleanPayload = omitBy(payload, isNil) as RupeepayDepositRequestPayload;

      this.logger.debug(`Creating Rupeepay deposit with payload: ${JSON.stringify(cleanPayload)}`);

      // Make API request with dynamic path
      const { data } = await this.apiClient.post<RupeepayDepositResponse>(
        RUPEEPAY_API_REQUEST_PATH,
        cleanPayload,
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

      // Validate the withdrawal request
      if (!input.amount || parseFloat(input.amount) <= 0) {
        throw new Error('Invalid amount');
      }

      if (!input.currency) {
        throw new Error('Currency is required');
      }

      if (!input.merchant_ref_no) {
        throw new Error('Merchant reference number is required');
      }

      // Generate the appropriate hash based on payment method
      let hash: string;

      switch (input.payby) {
        case RupeepayWithdrawalPaymentMethod.NETBANKING:
          if (!input.bank_name) {
            throw new Error('Bank name is required for NetBanking withdrawals');
          }
          hash = this.generateNetBankingWithdrawalRequestHash(
            this.config.midcode,
            input.account_holder_name,
            input.account_number,
            input.bank_code,
            input.amount,
            input.currency.toLowerCase(),
            input.bank_name,
            this.config.midsecret,
          );
          break;

        case RupeepayWithdrawalPaymentMethod.BANK_TRANSFER:
          hash = this.generateBankTransferWithdrawalRequestHash(
            this.config.midcode,
            input.account_holder_name,
            input.account_number,
            input.bank_code,
            input.amount,
            input.currency.toLowerCase(),
            this.config.midsecret,
          );
          break;

        case RupeepayWithdrawalPaymentMethod.WALLET:
          if (!input.city) {
            throw new Error('City is required for Wallet withdrawals');
          }
          hash = this.generateWalletWithdrawalRequestHash(
            this.config.midcode,
            input.merchant_ref_no,
            input.phone,
            input.city,
            input.amount,
            input.currency.toLowerCase(),
            this.config.midsecret,
          );
          break;

        default:
          throw new Error(`Unsupported payment method: ${input.payby}`);
      }

      // Prepare the withdrawal request payload
      const payload: RupeepayWithdrawalRequestPayload = {
        request_type: 'Withdrawal',
        data: {
          ...input,
          hash,
          midcode: this.config.midcode,
          notification_url: this.config.payoutCallbackUrl,
          // Convert currency to lowercase as per API requirements
          currency: input.currency.toLowerCase(),
        },
      };

      // Send the withdrawal request to Rupeepay with dynamic path
      const response = await this.apiClient.post<RupeepayWithdrawalResponse>(
        RUPEEPAY_API_REQUEST_PATH,
        payload,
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

      // Verify the response hash
      const isHashValid = this.verifyWithdrawalResponseHash(
        this.config.midcode,
        data.transaction_id,
        data.merchant_ref_no,
        data.status,
        data.amount.toString(),
        this.config.midsecret,
        data.hash,
      );

      if (!isHashValid) {
        this.logger.warn('Rupeepay withdrawal response hash verification failed');
        throw new Error('Hash verification failed');
      }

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
   * Handling both new field names (sid, txid, Ref1, etc.) and legacy field names (transaction_id, merchant_ref_no, etc.)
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

      // Verify callback hash
      const isHashValid = this.verifyCallbackHash(
        this.config.midcode,
        transactionId,
        payload.amount,
        this.config.midsecret,
        payload.hash,
      );

      if (!isHashValid) {
        this.logger.error('Rupeepay callback hash verification failed');
        throw new Error('Callback validation failed');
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
   */
  async processWithdrawalCallback(payload: RupeepayWithdrawalCallbackPayload): Promise<void> {
    try {
      this.logger.debug(`Processing Rupeepay withdrawal callback: ${JSON.stringify(payload)}`);

      // Verify the callback hash
      const isHashValid = this.verifyWithdrawalCallbackHash(
        payload.key,
        payload.payoutid,
        payload.amount,
        this.config.midsecret,
        payload.hash,
      );

      if (!isHashValid) {
        this.logger.warn('Rupeepay withdrawal callback hash verification failed');
        throw new Error('Hash verification failed');
      }

      try {
        this.logger.debug(`data: ${JSON.stringify(payload)}`);
        await this.betswap
          .processRupeepayWithdrawal<unknown>(payload)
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
