import { BetswapComponent } from '@bsgg/components/betswap';
import { RpcCommand, RpcComponent } from '@bsgg/components/common/rpc';
import {
  CallbackBody,
  PayneteasyResponse,
  RequestDeposit,
} from '@bsgg/components/mandato/mandato.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import crypto from 'crypto';

export class MandatoComponent {
  private readonly logger: Logger;
  private readonly rpc: RpcComponent;
  private readonly betswap: BetswapComponent;
  private apiClient: AxiosInstance;
  private readonly payinCallbackUrl: string;
  private readonly defaultReturnUrl: string;
  private readonly defaultFailUrl: string;
  private readonly saleFormEndpoint: string;
  private readonly endpointId: string;
  private readonly isGroupEndpoint: boolean;
  private readonly secretKey: string;

  constructor(rpc: RpcComponent, betswap: BetswapComponent) {
    this.rpc = rpc;
    this.betswap = betswap;
    this.logger = new Logger('mandato');
    this.payinCallbackUrl = config.get('mandato.payinCallbackUrl') as string;
    this.defaultReturnUrl = config.get('mandato.returnUrl') as string;
    this.defaultFailUrl = config.get('mandato.returnUrl') as string;
    this.endpointId = config.get('mandato.endpointId') as string;
    this.isGroupEndpoint = (config.get('mandato.isGroupEndpoint') as string) === 'true';
    this.secretKey = config.get('mandato.secretKey') as string;

    // Use the appropriate endpoint URL based on whether it's a group endpoint or not
    this.saleFormEndpoint = this.isGroupEndpoint
      ? `/paynet/api/v2/sale-form/group/${this.endpointId}`
      : `/paynet/api/v2/sale-form/${this.endpointId}`;

    this.apiClient = this.createApiClient();
    this.logger.info(
      `Initialized MandatoComponent with base URL: ${config.get('mandato.baseURL')}`,
    );
  }

  private createApiClient(): AxiosInstance {
    const client = axios.create({
      baseURL: config.get('mandato.baseURL'),
    });
    client.interceptors.request.use(this.requestInterceptor.bind(this));
    return client;
  }

  private requestInterceptor(
    requestConfig: InternalAxiosRequestConfig,
  ): InternalAxiosRequestConfig {
    // For Payneteasy API v2, we need to use application/x-www-form-urlencoded
    requestConfig.headers.set('Content-Type', 'application/x-www-form-urlencoded');
    requestConfig.headers.set('Accept', '*/*');

    this.logger.debug(`Request headers: ${JSON.stringify(requestConfig.headers)}`);

    // Transform JSON data to form-urlencoded format if it's a POST request
    if (requestConfig.method?.toUpperCase() === 'POST' && requestConfig.data) {
      const formData = new URLSearchParams();
      for (const [key, value] of Object.entries(requestConfig.data)) {
        if (value !== undefined && value !== null) {
          formData.append(key, String(value));
        }
      }
      requestConfig.data = formData.toString();
    }

    return requestConfig;
  }

  public async init(): Promise<void> {
    this.rpc.registerHandler(RpcCommand.RequestMandatoDeposit, (data) =>
      this.requestDeposit(data as RequestDeposit),
    );
  }

  public async requestDeposit(depositData: RequestDeposit): Promise<unknown> {
    try {
      this.logger.info(`Request deposit data: ${JSON.stringify(depositData)}`);
      return this.performSaleFormRequest(depositData);
    } catch (error) {
      this.logger.error('Request deposit failed:', (error as Error).message);
      throw error;
    }
  }

  private generateControlHash(data: Record<string, string>): string {
    // According to Payneteasy documentation, the control hash is calculated as:
    // SHA1(endpointid + client_orderid + amount_in_cents + email + merchant_control)

    // Extract the required fields
    const endpointId = this.endpointId;
    const clientOrderId = data.client_orderid;

    // Convert amount to minimal monetary units (cents) as required by the documentation
    // "Use minimal monetary units for amount (i.e. cent, penny etc. For amount of 0.94 USD value in signing string will be 94, for 10.15 USD value in signing string will be 1015)"
    let amountInCents: string;

    // Ensure amount is a string and handle various formats
    const amountStr = String(data.amount);

    // Check if the amount contains a decimal point
    if (amountStr.includes('.')) {
      const amountFloat = parseFloat(amountStr);
      amountInCents = Math.round(amountFloat * 100).toString();
    } else {
      // If amount is already an integer, multiply by 100
      amountInCents = (parseInt(amountStr, 10) * 100).toString();
    }

    this.logger.debug(`Converted amount ${amountStr} to cents: ${amountInCents}`);

    const email = data.email;

    // Concatenate the values in the required order exactly as shown in the documentation
    const stringToHash = `${endpointId}${clientOrderId}${amountInCents}${email}${this.secretKey}`;

    this.logger.debug(`Generating control hash with: ${stringToHash}`);

    // Generate SHA-1 hash
    return crypto.createHash('sha1').update(stringToHash).digest('hex');
  }

  private async performSaleFormRequest(depositData: RequestDeposit): Promise<PayneteasyResponse> {
    // Prepare data according to Payneteasy API v2 sale-form requirements
    const requestData: Record<string, string> = {
      client_orderid: depositData.MerchantTransactionID,
      order_desc: `Deposit for ${depositData.firstname} ${depositData.lastname}`,
      first_name: depositData.firstname,
      last_name: depositData.lastname,
      address1: depositData.Address,
      city: depositData.City,
      state: depositData.State,
      zip_code: depositData.Zip,
      country: depositData.Market || 'US',
      phone: depositData.PhoneNumber,
      email: depositData.Email,
      amount: depositData.Amount,
      currency: depositData.Currency,
      ipaddress: depositData.ip,
      site_url: config.get('mandato.returnUrl') as string,
      redirect_url: depositData.redirectSuccessUrl || this.defaultReturnUrl,
      redirect_success_url: depositData.redirectSuccessUrl || this.defaultReturnUrl,
      redirect_fail_url: this.defaultFailUrl,
      server_callback_url: this.payinCallbackUrl,
    };

    // Generate control hash for authentication
    const control = this.generateControlHash(requestData);
    requestData.control = control;

    this.logger.info(`Sending sale-form request: ${JSON.stringify(requestData)}`);

    const response = await this.apiClient.post(this.saleFormEndpoint, requestData);
    this.logger.debug(`Sale-form response: ${JSON.stringify(response.data)}`);

    // The response from Payneteasy is a string with URL-encoded parameters
    // Parse the response string into a structured object
    let payneteasyResponse: PayneteasyResponse = {};

    if (typeof response.data === 'string') {
      // Split the response by newlines and ampersands
      const lines = response.data.split(/[\n&]/);

      for (const line of lines) {
        if (!line.trim()) continue;

        const [key, value] = line.split('=');
        if (key && value) {
          // Decode URL-encoded values
          payneteasyResponse[key] = decodeURIComponent(value);
        }
      }

      this.logger.debug(`Parsed response: ${JSON.stringify(payneteasyResponse)}`);
    } else {
      // If the response is already an object, use it directly
      payneteasyResponse = response.data;
    }

    // Check if we have a redirect URL in the response
    if (payneteasyResponse && payneteasyResponse['redirect-url']) {
      return payneteasyResponse;
    } else if (payneteasyResponse && payneteasyResponse['error-message']) {
      throw new Error(`Payment error: ${payneteasyResponse['error-message']}`);
    } else if (
      payneteasyResponse['type'] === 'async-form-response' &&
      payneteasyResponse['redirect-url']
    ) {
      return payneteasyResponse;
    } else {
      this.logger.error(`Unexpected response format: ${JSON.stringify(payneteasyResponse)}`);
      throw new Error('Invalid response from payment gateway');
    }
  }

  public async callBackHandler(callbackData: CallbackBody): Promise<void> {
    this.logger.info(`Processing callback data: ${JSON.stringify(callbackData)}`);

    const { status, orderid, merchant_order, control } = callbackData;

    if (!status || !orderid || !merchant_order || !control) {
      throw new Error('Missing required callback parameters');
    }

    const dataToHash = `${status}${orderid}${merchant_order}${this.secretKey}`;
    const expectedControl = crypto.createHash('sha1').update(dataToHash).digest('hex');

    if (control !== expectedControl) {
      this.logger.error('Invalid control parameter in callback');
      throw new Error('Invalid control parameter in callback');
    }

    this.logger.info(`Verified callback for order ${merchant_order} with status ${status}`);
    await this.betswap.processMandatoDeposit<unknown>(callbackData);
  }
}
