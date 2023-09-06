import { RabbitmqComponent } from '@bsgg/components/rabbitmq';
import {
  IncomingMessage,
  IncomingRpcMessage,
  RpcMessagePayload,
} from '@bsgg/components/rabbitmq/rabbitmq.types';
import {
  ERC20_ABI,
  RPC_URLS,
  SAVVIX_PAY_REQUEST,
  SAVVIX_PAY_REQUEST_WORKER,
  SAVVIX_PAY_RESPONSE_INTERNAL,
  SavvixPayNetwork,
  SavvixPayRpcCommands,
} from '@bsgg/components/savvix-pay/savvix-pay.constants';
import { SavvixPayInterface } from '@bsgg/components/savvix-pay/savvix-pay.interface';
import {
  Address,
  AddressMeta,
  BalanceResponse,
  Currency,
  CurrencyResponse,
  DepositRecord,
  DepositRequest,
  DepositRequestRecord,
  DepositRequestResponseData,
  GasTankBalanceResponse,
  GatheringDetailsResponse,
  Mode,
  NetworkResponse,
  ResendCallbackRequest,
  ResendCallbackResponse,
  SignData,
  TransactionCallbackBody,
  WithdrawalOrder,
  WithdrawalRequest,
  WithdrawalResponse,
} from '@bsgg/components/savvix-pay/savvix-pay.types';
import config from '@bsgg/config';
import { Logger } from '@bsgg/lib/logger';
import axios from 'axios';
import { createHash } from 'crypto';
import * as EC from 'elliptic';
import { ethers } from 'ethers';
import TronWeb from 'tronweb';

const ec = new EC.ec('secp256k1');

export class SavvixPayComponent implements SavvixPayInterface {
  private readonly logger: Logger;
  private readonly rabbitmq: RabbitmqComponent;
  private apiKey: string;
  private privateKey: string;
  private httpClient = axios.create();
  private usdtTokens = new Set(['USDT_ETH', 'USDT_TRX', 'USDT_BNB']);
  private cryptoTokens = new Set(['ETH', 'TRX', 'BNB']);

  private commandHandlers = {
    [SavvixPayRpcCommands.CreateGenericAddress]: this.createGenericAddress,
    [SavvixPayRpcCommands.GetAllAddresses]: this.getAllAddresses,
    [SavvixPayRpcCommands.GetAllDepositRecords]: this.getAllDepositRecords,
    [SavvixPayRpcCommands.SubmitDepositRequest]: this.submitDepositRequest,
    [SavvixPayRpcCommands.GetAllDepositRequests]: this.getAllDepositRequests,
    [SavvixPayRpcCommands.CreateWithdrawal]: this.createWithdrawal,
    [SavvixPayRpcCommands.GetAllWithdrawalOrders]: this.getAllWithdrawalOrders,
    [SavvixPayRpcCommands.GetAllGatheringDetails]: this.getAllGatheringDetails,
    [SavvixPayRpcCommands.ResendCallback]: this.resendCallback,
    [SavvixPayRpcCommands.CheckGasTankBalance]: this.checkGasTankBalance,
    [SavvixPayRpcCommands.CheckSupportNetwork]: this.checkSupportNetwork,
    [SavvixPayRpcCommands.QueryBalances]: this.queryBalances,
    [SavvixPayRpcCommands.QuerySupportedCurrencies]: this.querySupportedCurrencies,
  };

  constructor(rabbitmq: RabbitmqComponent) {
    this.logger = new Logger('SavvixPay');
    this.rabbitmq = rabbitmq;
    this.apiKey = config.get('savvixPay.apiKey');
    this.privateKey = config.get('savvixPay.privateKey');
    this.httpClient.defaults.baseURL = config.get('savvixPay.baseURL');

    this.httpClient.interceptors.request.use((config) => {
      config.headers['X-API-KEY'] = this.apiKey;
      if (config.method === 'post') {
        config.data['signature'] = this.signData(config.data);
      }
      return config;
    });
    Object.keys(this.commandHandlers).forEach((key) => {
      this.commandHandlers[key] = this.commandHandlers[key].bind(this);
    });
  }

  async init() {
    await this.rabbitmq.setup(SAVVIX_PAY_REQUEST);
    await this.rabbitmq.setup(SAVVIX_PAY_RESPONSE_INTERNAL);
    await this.rabbitmq.consume(SAVVIX_PAY_RESPONSE_INTERNAL, async (message) => {
      const { cmd } = (message as IncomingRpcMessage).payload;
      this.logger.debug(`[SavvixPay]: Response received for ${cmd}`);
    });
    await this.rabbitmq.consume(SAVVIX_PAY_REQUEST, async (message: IncomingMessage) => {
      const { payload, replyTo } = message as IncomingRpcMessage;
      const { id, cmd = '' } = payload;
      console.log(payload);
      if (!replyTo) {
        this.logger.warn(this.logMessage(cmd, id, 'with no replyTo skipped'));
        return;
      }

      this.logger.info(this.logMessage(cmd, id, 'Incoming rpc call'));

      let data: unknown | Error;
      try {
        data = await this.handleMessage(payload);
        this.logger.debug(this.logMessage(cmd, id, 'handled'));
      } catch (error) {
        console.log(`Message handle error: ${(error as Error).message}`);
        this.logger.info(`Message handle error: ${(error as Error).message}`);
        data = { error: (error as Error).message };
      }

      await this.rabbitmq.publish('', replyTo, { id, cmd, data });
      this.logger.info(this.logMessage(cmd, id, `published to ${replyTo}`));
    });

    this.logger.info('RPC server is up and running');
  }

  private logMessage(cmd: string, id: string, msg: string) {
    return `Message ${cmd}(${id}) ${msg}`;
  }

  /**
   * The function `handleMessage` handles incoming RPC messages by executing the corresponding command handler or returning
   * an error if the command is unknown.
   * @param {RpcMessagePayload} payload - The `payload` parameter is an object that represents a message payload for a
   * remote procedure call (RPC). It contains the following properties:
   * @returns The function `handleMessage` returns either the result of calling the command handler function corresponding
   * to the given payload command, or an object with an error message if there is no handler for the command.
   */
  private async handleMessage(payload: RpcMessagePayload): Promise<unknown | Error> {
    const handler = this.commandHandlers[payload.cmd];

    if (handler) {
      return handler(...Object.values(payload.data));
    } else {
      return { error: `Unknown command ${payload.cmd}` };
    }
  }

  /**
   * This function signs data using a private key and returns the signature in hexadecimal format.
   * @param {SignData} data - The `data` parameter is an object of type `SignData` that contains the data to be signed. The
   * specific properties of this object are not shown in the code snippet, but they would likely include information such
   * as the message to be signed, the sender's public key, and any additional metadata
   * @returns a string which is the signature of the hashed message using the private key of the current object. The
   * signature is encoded in hexadecimal format.
   */
  private signData(data: SignData): string {
    const message = JSON.stringify(data);
    const hashed = createHash('sha256').update(message).digest('hex');
    const key = ec.keyFromPrivate(this.privateKey);
    return Buffer.from(key.sign(hashed).toDER(), 'hex').toString('hex');
  }

  /**
   * This is a TypeScript function that sends a POST request to an endpoint with data and returns a Promise of type T.
   * @param {string} endpoint - The endpoint parameter is a string that represents the URL of the API endpoint that the
   * HTTP POST request will be sent to.
   * @param {SignData} data - The `data` parameter is of type `SignData` and is the data that will be sent in the HTTP
   * request body when making a POST request to the specified `endpoint`. The type `SignData` is not defined in the code
   * snippet provided, so it is unclear what properties or data it
   * @returns The `post` method is returning a Promise that resolves to a value of type `T`. The value returned is the
   * `data` property of the response object received from the HTTP POST request made to the `endpoint` URL with the
   * provided `data` payload.
   */
  public async post<T>(endpoint: string, data: SignData): Promise<T> {
    const response = await this.httpClient.post<T>(endpoint, data);
    return response.data;
  }

  /**
   * This is an asynchronous function that sends a GET request to an endpoint with specified parameters and returns the
   * response data.
   * @param {string} endpoint - The endpoint is a string that represents the URL of the API endpoint that the HTTP client
   * will send a GET request to.
   * @param params - The `params` parameter is an object that contains three properties: `order`, `page`, and `take`. These
   * properties are used to specify the order in which the data should be returned, the page number of the data to be
   * returned, and the number of items to be returned per page,
   * @returns The `get` method is returning a `Promise` that resolves to a generic type `T`. The actual value returned is
   * the `data` property of the `response` object obtained from making an HTTP GET request to the specified `endpoint` with
   * the given `params`.
   */
  public async get<T>(
    endpoint: string,
    params: { order: string; page: number; take: number },
  ): Promise<T> {
    const response = await this.httpClient.get<T>(endpoint, { params });
    return response.data;
  }

  /**
   * This function creates a generic address with a specified label on a given network using an API symbol.
   * @param {string} network - a string representing the network on which the address will be created (e.g. "mainnet",
   * "testnet", etc.)
   * @param {string} api_symbol - The `api_symbol` parameter is a string that represents the symbol or abbreviation of the
   * cryptocurrency network for which the address is being created. For example, "BTC" for Bitcoin or "ETH" for Ethereum.
   * @param {string[]} label - The `label` parameter is an array of strings that represents the label or name of the
   * address being created. It can contain one or more labels.
   * @returns a Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that is an array of Address objects and a "label" property that is a
   * string.
   */
  public async createGenericAddress(
    network: string,
    api_symbol: string,
    label: string[],
  ): Promise<{
    status: string;
    message: {
      data: Address[];
      label: string;
    };
  }> {
    const endpoint = `/${network}/addresses/create`;
    const data = {
      api_symbol,
      label,
    };
    return this.post<{ status: string; message: { data: Address[]; label: string } }>(
      endpoint,
      data,
    );
  }

  /**
   * This function retrieves all addresses for a given network with optional pagination and sorting parameters.
   * @param {string} network - The network parameter is a string that specifies the blockchain network for which the
   * addresses are being retrieved. It could be the name of a specific blockchain network such as "ethereum" or "bitcoin".
   * @param [order=DESC] - The order in which the addresses should be returned. It can be either 'ASC' for ascending order
   * or 'DESC' for descending order.
   * @param [page=1] - The page parameter is used to specify which page of results to retrieve. It is typically used in
   * conjunction with the take parameter to control the number of results per page. For example, if take is set to 10 and
   * page is set to 2, the API will return results 11-20
   * @param [take=10] - The `take` parameter is used to specify the number of items to retrieve per page. In this case, it
   * is set to 10, which means that the API will return 10 addresses per page.
   * @returns A Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that contains an array of Address objects and a "meta" property that
   * contains metadata about the addresses.
   */
  public async getAllAddresses(
    network: string,
    order = 'DESC',
    page = 1,
    take = 10,
  ): Promise<{
    status: string;
    message: { data: Address[]; meta: AddressMeta };
  }> {
    const endpoint = `/${network}/addresses/all-address`;
    const params = { order, page, take };
    return this.get<{ status: string; message: { data: Address[]; meta: AddressMeta } }>(
      endpoint,
      params,
    );
  }

  /**
   * This function retrieves all deposit records for a given network with optional pagination and sorting parameters.
   * @param {string} network - The network parameter is a string that specifies the blockchain network for which the
   * deposit records are being retrieved.
   * @param [order=DESC] - The order in which the deposit records should be returned. It can be either 'ASC' for ascending
   * order or 'DESC' for descending order.
   * @param [page=1] - The page parameter is used to specify which page of results to retrieve. It is used in conjunction
   * with the take parameter to determine how many results to retrieve per page.
   * @param [take=10] - The `take` parameter is used to specify the number of records to retrieve per page. In this case,
   * it is set to 10, which means that the API will return 10 deposit records per page.
   * @returns A Promise that resolves to an object with a `status` property and a `message` property. The `message`
   * property is an object with a `data` property that contains an array of `DepositRecord` objects and a `meta` property
   * that contains metadata about the address.
   */
  public async getAllDepositRecords(
    network: string,
    order = 'DESC',
    page = 1,
    take = 10,
  ): Promise<{
    status: string;
    message: { data: DepositRecord[]; meta: AddressMeta };
  }> {
    const endpoint = `/${network}/deposits`;
    const params = { order, page, take };
    return await this.get<{
      status: string;
      message: { data: DepositRecord[]; meta: AddressMeta };
    }>(endpoint, params);
  }

  /**
   * This function submits a deposit request to a specified network and returns a promise with the status and message data
   * of the request.
   * @param {string} network - a string representing the network on which the deposit request is being made.
   * @param {DepositRequest} depositRequest - `depositRequest` is an object that contains the information needed to create
   * a deposit request. The exact properties of this object will depend on the requirements of the API being used.
   * @returns A Promise that resolves to an object with two properties: "status" (a string) and "message" (an object with a
   * "data" property that contains the response data for the deposit request).
   */
  public async submitDepositRequest(
    network: string,
    depositRequest: DepositRequest,
  ): Promise<{
    status: string;
    message: { data: DepositRequestResponseData };
  }> {
    const endpoint = `/${network}/deposit-request/create-request`;
    return await this.post<{ status: string; message: { data: DepositRequestResponseData } }>(
      endpoint,
      depositRequest,
    );
  }

  /**
   * This function retrieves all deposit requests with optional filters and pagination.
   * @param {string} network - a string representing the network for which deposit requests are being retrieved.
   * @param [order=DESC] - The order in which the deposit requests should be returned. It can be either 'ASC' for ascending
   * order or 'DESC' for descending order.
   * @param [page=1] - The page number of the results to retrieve. Default value is 1.
   * @param [take=10] - The number of deposit requests to retrieve per page.
   * @param {string} [api_symbol] - The symbol of the cryptocurrency for which deposit requests are being fetched.
   * @param {string} [status] - The status parameter is an optional parameter that can be used to filter the deposit
   * requests based on their status. It can be used to retrieve only the deposit requests that are in a specific status,
   * such as "pending", "approved", "rejected", etc. If this parameter is not provided, all deposit
   * @returns A Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that contains an array of DepositRequestRecord objects and a "meta"
   * property that contains AddressMeta data.
   */
  public async getAllDepositRequests(
    network: string,
    order = 'DESC',
    page = 1,
    take = 10,
    api_symbol?: string,
    status?: string,
  ): Promise<{
    status: string;
    message: { data: DepositRequestRecord[]; meta: AddressMeta };
  }> {
    const endpoint = `/${network}/deposit-request/get-all`;
    const params = { order, page, take, api_symbol, status };
    return await this.get<{
      status: string;
      message: { data: DepositRequestRecord[]; meta: AddressMeta };
    }>(endpoint, params);
  }

  /**
   * This function creates a withdrawal request for a specified network and returns a promise of a withdrawal response.
   * @param {string} network - A string representing the network on which the withdrawal is being created.
   * @param {WithdrawalRequest} withdrawalRequest - WithdrawalRequest is an object that contains the necessary information
   * to create a withdrawal request. It could include fields such as the amount to withdraw, the destination address, and
   * any additional information required by the specific network.
   * @returns The `createWithdrawal` function returns a Promise that resolves to a `WithdrawalResponse` object.
   */
  public async createWithdrawal(
    network: string,
    withdrawalRequest: WithdrawalRequest,
  ): Promise<WithdrawalResponse> {
    const endpoint = `/${network}/withdrawals/create`;
    return await this.post<WithdrawalResponse>(endpoint, withdrawalRequest);
  }

  /**
   * This function retrieves all withdrawal orders with optional filters and pagination.
   * @param {string} network - a string representing the network to retrieve withdrawal orders from.
   * @param [order=DESC] - The order in which the withdrawal orders should be returned. It can be either 'ASC' for
   * ascending order or 'DESC' for descending order.
   * @param [page=1] - The page number of the results to retrieve. Default is 1.
   * @param [take=10] - The number of withdrawal orders to retrieve per page.
   * @param {string} [api_symbol] - This parameter is optional and is used to filter withdrawal orders by a specific
   * cryptocurrency symbol. For example, if you only want to retrieve withdrawal orders for Bitcoin, you can pass 'BTC' as
   * the value for this parameter.
   * @param {string} [status] - A string parameter that can be used to filter withdrawal orders by their status. For
   * example, "pending", "completed", "failed", etc.
   * @param {Date} [start] - A Date object representing the start date for filtering withdrawal orders. Only orders created
   * after this date will be returned. Optional parameter.
   * @param {Date} [end] - The "end" parameter is a Date object that represents the end date for filtering withdrawal
   * orders. It is an optional parameter that can be used to filter withdrawal orders based on their creation date. If
   * provided, only withdrawal orders created before this date will be returned.
   * @returns A Promise that resolves to an object with a "status" property and a "message" property. The "message"
   * property is an object with a "data" property that contains an array of WithdrawalOrder objects and a "meta" property
   * that contains AddressMeta data.
   */
  public async getAllWithdrawalOrders(
    network: string,
    order = 'DESC',
    page = 1,
    take = 10,
    api_symbol?: string,
    status?: string,
    start?: Date,
    end?: Date,
  ): Promise<{ status: string; message: { data: WithdrawalOrder[]; meta: AddressMeta } }> {
    const endpoint = `/${network}/withdrawals`;
    const params = { order, page, take, api_symbol, status, start, end };
    return await this.get<{
      status: string;
      message: { data: WithdrawalOrder[]; meta: AddressMeta };
    }>(endpoint, params);
  }

  /**
   * This function retrieves all gathering details for a given network with specified order, page, and take parameters.
   * @param {string} network - A string parameter that specifies the network for which the gathering details are being
   * fetched.
   * @param order - The order in which the gathering details should be returned. It can be either 'DESC' for descending
   * order or 'ASC' for ascending order.
   * @param page - The page parameter is used to specify which page of results to retrieve. It is set to 1 by default,
   * meaning the first page of results will be returned.
   * @param take - The `take` parameter is used to specify the number of items to retrieve per page in a paginated API
   * response. In this case, it is set to 1, which means that only one item will be retrieved per page.
   * @returns a Promise that resolves to a `GatheringDetailsResponse` object.
   */
  public async getAllGatheringDetails(
    network: string,
    order: 'DESC',
    page: 1,
    take: 1,
  ): Promise<GatheringDetailsResponse> {
    const endpoint = `/${network}/gathers`;
    const params = {
      order,
      page,
      take,
    };
    return await this.get(endpoint, params);
  }

  /**
   * The `resendCallback` function takes in a `ResendCallbackRequest` object, constructs a payload with necessary
   * properties, and sends a POST request to a specific endpoint.
   * @param {ResendCallbackRequest} requestData - The requestData parameter is an object that contains the necessary data
   * for the resendCallback function. It has the following properties:
   * @returns a Promise of type ResendCallbackResponse.
   */
  public async resendCallback(requestData: ResendCallbackRequest): Promise<ResendCallbackResponse> {
    const { hash, type } = requestData;
    const { address } = requestData;

    if (!hash) {
      throw new Error(
        'Unable to process the request due to missing hash and insufficient data to fetch it.',
      );
    }

    // Construct the payload with only the necessary properties.
    const dataToSend = {
      hash: hash,
      type,
      address: address,
    } as ResendCallbackRequest;

    const endpoint = '/api/notifications/resend/detail';
    return this.post<ResendCallbackResponse>(endpoint, dataToSend);
  }

  /**
   * This function checks the gas tank balance for a given network using an HTTP GET request.
   * @param {string} network - The `network` parameter is a string that represents the name of the network for which the
   * gas tank balance needs to be checked. It is used to construct the endpoint URL for the API call.
   * @returns a Promise that resolves to a `GasTankBalanceResponse` object. The `GasTankBalanceResponse` object likely
   * contains information about the gas tank balance on a specific network.
   */
  public async checkGasTankBalance(network: string): Promise<GasTankBalanceResponse> {
    const endpoint = `/${network}/${network}-gas-summary/read`;
    const response = await this.httpClient.get(endpoint);
    return response.data;
  }

  /**
   * This function checks for network support by making a GET request to an API endpoint.
   * @returns A Promise that resolves to a NetworkResponse object. The NetworkResponse object is likely to contain
   * information about available networks, such as their names, IDs, and other relevant data.
   */
  public async checkSupportNetwork(): Promise<NetworkResponse> {
    const endpoint = '/api/networks';
    return await this.get<NetworkResponse>(endpoint, { order: '', page: 1, take: 10 });
  }

  /**
   * This function queries the balances of a user's deposits and returns a Promise containing a BalanceResponse object.
   * @returns The `queryBalances` function is returning a Promise that resolves to a `BalanceResponse` object. The `get`
   * method is being called with an endpoint and an object containing query parameters. The `get` method is likely making
   * an HTTP request to the specified endpoint and returning the response as a `BalanceResponse` object.
   */
  public async queryBalances(): Promise<BalanceResponse> {
    const endpoint = '/api/deposit-summary';
    return await this.get<BalanceResponse>(endpoint, { order: '', page: 1, take: 10 });
  }

  /**
   * This function queries for all supported currencies through an API endpoint and returns a promise with the response.
   * @returns a Promise that resolves to a `CurrencyResponse` object. The `CurrencyResponse` object likely contains
   * information about supported currencies, which is obtained by making a GET request to the `/api/tokens/get-all`
   * endpoint with some query parameters.
   */
  public async querySupportedCurrencies(): Promise<CurrencyResponse> {
    const endpoint = '/api/tokens/get-all';
    return await this.get<CurrencyResponse>(endpoint, { order: '', page: 1, take: 10 });
  }

  public async processDepositData(data: TransactionCallbackBody) {
    let supportedCurrencies: CurrencyResponse;
    try {
      supportedCurrencies = await this.querySupportedCurrencies();
    } catch (error) {
      throw new Error(`Error while fetching supported currencies: ${(error as Error).message}`);
    }

    if (supportedCurrencies.status !== 'success') {
      return { error: 'Could not fetch supported currencies' };
    }

    const currenciesMap = this.mapCurrencies(supportedCurrencies);
    const conversionRate = this.getConversionRate(data.token, currenciesMap);

    if (conversionRate === undefined) {
      return { error: `Exchange rate for ${data.token} not found` };
    }

    return { ...data, amount: (Number(data.amount) * conversionRate).toString(), token: 'USDT' };
  }

  private getConversionRate(token: string, currenciesMap: { [key: string]: Currency }) {
    if (this.cryptoTokens.has(token)) {
      return Number(currenciesMap[token]?.price);
    } else if (this.usdtTokens.has(token)) {
      return 1;
    }
  }

  public async callBackHandler(data: TransactionCallbackBody): Promise<unknown> {
    console.log(data);

    const mode =
      config.get('env') === 'development' || config.get('env') === 'staging'
        ? 'testnet'
        : 'mainnet';

    // Determine network type based on the token
    let network: SavvixPayNetwork;
    if (data.token.includes('ETH')) {
      network = SavvixPayNetwork.eth;
    } else if (data.token.includes('BNB')) {
      network = SavvixPayNetwork.bsc;
    } else if (data.token.includes('TRX')) {
      network = SavvixPayNetwork.trx;
    } else {
      return { error: 'Invalid token type' };
    }

    const checkTransaction = await this.checkTransactionExistence(
      network,
      data.tx_id,
      data.to_address,
      Number(data.amount),
      mode,
    );
    if (!checkTransaction) {
      throw new Error(`Transaction is not exist`);
    }

    if (data.type === 'deposit') {
      const processedData = await this.processDepositData(data);
      if ('error' in processedData) {
        return processedData;
      }
      data = processedData;
    } else {
      if (!this.usdtTokens.has(data.token)) {
        this.logger.error('Wrong currency', data.token);
        return { error: 'Wrong currency' };
      }
    }

    return await this.rabbitmq.rpc(
      SAVVIX_PAY_REQUEST_WORKER,
      {
        cmd: SavvixPayRpcCommands.CallBackHandler,
        data: { ...data },
      },
      SAVVIX_PAY_RESPONSE_INTERNAL.queue,
    );
  }

  private mapCurrencies(supportedCurrencies: CurrencyResponse): { [key: string]: Currency } {
    return supportedCurrencies.message.reduce((map, currency) => {
      map[currency.symbol] = currency;
      map[currency.api_symbol] = currency;
      return map;
    }, {} as { [key: string]: Currency });
  }

  private async delay(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }

  private getRpcUrl = (network: SavvixPayNetwork, mode: Mode): string => {
    return RPC_URLS[network][mode];
  };

  public async isContractAddress(
    address: string,
    provider: ethers.providers.JsonRpcProvider,
  ): Promise<boolean> {
    try {
      const code = await provider.getCode(address);
      return code !== '0x';
    } catch (error) {
      console.error(`Error checking if address is a contract: ${(error as Error).message}`);
      return false;
    }
  }

  // Check Transaction

  /**
   * The function `checkTRXTransactionExistence` checks the existence of a TRX transaction and retrieves the transaction
   * amount and whether the transaction address matches the expected address.
   * @param {string} txHash - The `txHash` parameter is the hash of the transaction you want to check for existence.
   * @param {string} expectedAddress - The `expectedAddress` parameter is the address that you expect to receive the
   * transaction.
   * @param {string} rpcUrl - The `rpcUrl` parameter is the URL of the TRON blockchain node that you want to connect to. It
   * is used to initialize the `TronWeb` instance.
   * @returns an object with two properties: "isAddressMatched" and "transactionAmount".
   */
  private async checkTRXTransactionExistence(
    txHash: string,
    expectedAddress: string,
    rpcUrl: string,
  ): Promise<{
    isAddressMatched: boolean;
    transactionAmount: number;
  }> {
    const tronWeb = new TronWeb(rpcUrl);
    const txInfo = await tronWeb.trx.getTransactionInfo(txHash);
    if (!txInfo) return { isAddressMatched: false, transactionAmount: 0 };

    let isAddressMatched = false;
    let transactionAmount: number;

    const isTokenTransfer = txInfo.contractType === tronWeb.trx.ContractType.TRIGGER_SMART_CONTRACT;
    if (isTokenTransfer) {
      const contract = await tronWeb.contract().at(txInfo.contractAddress);
      const decimal = await contract.decimals();
      const transferEvent = await contract.getPastEvents('Transfer', {
        filter: { transaction_id: txHash },
        fromBlock: 1,
        toBlock: 'latest',
      });

      const event = transferEvent[0];
      const to = event.result.to;
      const amount = event.result.value;

      isAddressMatched = to === expectedAddress;
      transactionAmount = Number(amount) / 10 ** decimal;
    } else {
      transactionAmount = txInfo.amount;
    }

    return { isAddressMatched, transactionAmount };
  }

  /**
   * The function `checkETHTransactionExistence` checks the existence of an Ethereum transaction, verifies if the
   * transaction is a token transfer or a regular ETH transfer, and returns the matched address and transaction amount.
   * @param {string} txHash - The `txHash` parameter is the hash of the Ethereum transaction that you want to check for
   * existence.
   * @param {string} expectedAddress - The `expectedAddress` parameter is the address that you expect the transaction to be
   * sent to.
   * @param {string} rpcUrl - The `rpcUrl` parameter is the URL of the Ethereum JSON-RPC endpoint. It is used to connect to
   * the Ethereum network and retrieve transaction information.
   * @returns an object with two properties: "isAddressMatched" and "transactionAmount".
   */
  private async checkETHTransactionExistence(
    txHash: string,
    expectedAddress: string,
    rpcUrl: string,
  ): Promise<{
    isAddressMatched: boolean;
    transactionAmount: number;
  }> {
    const provider = new ethers.providers.JsonRpcProvider(rpcUrl);
    const ethTx = await provider.getTransactionReceipt(txHash);

    if (!ethTx) return { isAddressMatched: false, transactionAmount: 0 };

    let isAddressMatched = false;
    let transactionAmount: number;

    const isTokenTransfer = await this.isContractAddress(ethTx.to, provider);
    if (isTokenTransfer) {
      const contract = new ethers.Contract(ethTx.to, ERC20_ABI, provider);
      const decimal = await contract.decimals();
      const {
        args: [, to, amount],
      } = contract.interface.parseLog(ethTx.logs[0]);

      isAddressMatched = to === expectedAddress;
      transactionAmount = Number(amount) / 10 ** decimal;
    } else {
      const tx = await provider.getTransaction(txHash);
      transactionAmount = Number(ethers.utils.formatEther(tx.value));
    }

    return { isAddressMatched, transactionAmount };
  }

  /**
   * The function `checkTransactionExistence` checks if a transaction exists on a given network with a specific transaction
   * hash, expected address, and expected amount, with an optional tolerance for the amount.
   * @param {SavvixPayNetwork} network - The `network` parameter is an enum that represents the network type. It can have
   * one of the following values:
   * @param {string} txHash - The `txHash` parameter is a string that represents the transaction hash of the transaction
   * you want to check for existence. This hash uniquely identifies a transaction on the blockchain network.
   * @param {string} expectedAddress - The `expectedAddress` parameter is the address that you expect the transaction to be
   * sent to.
   * @param {number} expectedAmount - The `expectedAmount` parameter is the amount of the transaction that you expect to
   * find. It is of type `number`.
   * @param {Mode} [mode=mainnet] - The `mode` parameter is an optional parameter that specifies the network mode. It has a
   * default value of `'mainnet'`. This parameter is used to determine the RPC URL for fetching transaction data.
   * @param [tolerance=0.02] - The `tolerance` parameter is used to specify the acceptable percentage difference between
   * the expected amount and the actual transaction amount. It is expressed as a decimal value, where 0.02 represents a 2%
   * tolerance.
   * @returns a Promise that resolves to a boolean value.
   */
  public async checkTransactionExistence(
    network: SavvixPayNetwork,
    txHash: string,
    expectedAddress: string,
    expectedAmount: number,
    mode: Mode = 'mainnet',
    tolerance = 0.02, // Default 2% tolerance
  ): Promise<boolean> {
    if (!ethers.utils.isAddress(expectedAddress)) {
      console.error('Invalid expected address');
      return false;
    }

    let transactionData: {
      isAddressMatched: boolean;
      transactionAmount: number;
    };
    const rpcUrl = this.getRpcUrl(network, mode);

    try {
      switch (network) {
        case SavvixPayNetwork.trx:
          transactionData = await this.checkTRXTransactionExistence(
            txHash,
            expectedAddress,
            rpcUrl,
          );
          break;
        case SavvixPayNetwork.eth:
        case SavvixPayNetwork.bsc:
          transactionData = await this.checkETHTransactionExistence(
            txHash,
            expectedAddress,
            rpcUrl,
          );
          break;
        default:
          console.error('Unsupported network type');
          return false;
      }

      const isAmountMatched =
        transactionData.transactionAmount >= (1 - tolerance) * expectedAmount &&
        transactionData.transactionAmount <= (1 + tolerance) * expectedAmount;

      return transactionData.isAddressMatched && isAmountMatched;
    } catch (error) {
      console.error(
        `Error fetching transaction from ${network.toUpperCase()}: ${(error as Error).message}`,
      );
      return false;
    }
  }
}
