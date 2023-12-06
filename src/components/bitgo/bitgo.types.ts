export interface Address {
  address: string;
  label: string;
}

export type CreateAddressInput = {
  coin: string;
  label: string;
  network: string;
};

export interface CreateAddressResponse {
  id: string;
  address: string;
  chain: string;
  index: number;
  coin: string;
  wallet: string;
  label: string;
  coinSpecific: {
    redeemScript: string;
    witnessScript: string;
  };
}

export interface DepositRecord {
  id: number;
  hash: string;
  from: string;
  to: string;
  amount: string;
  status: string;
  fee_usd: string;
  service_fee: string;
  actual_gas: string;
  block_num: number;
}

export interface AddressMeta {
  page: number;
  take: number;
  itemCount: number;
  pageCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface SignData {
  api_symbol: string;
  label: string[];
}

export interface DepositRequest {
  deposit_id: string;
  api_symbol: string;
  amount: number;
  redirect_url: string;
  signature: string;
  label: string[];
}

export interface DepositRequestResponseData {
  address: string;
  token: string;
  amount: number;
  url: string;
}

export interface DepositRequestRecord {
  id: number;
  deposit_id: string;
  to: {
    address: string;
    value: string;
    label: string;
    status: string;
    is_activated: boolean;
  };
  token: {
    address: string;
    name: string;
    symbol: string;
    decimal: number;
    price: string;
    status: string;
    volume_decimal: number;
    price_decimal: number;
    api_symbol: string;
    gas_fee_rate: string;
    image: string;
  };
  hash: string | null;
  amount: string;
  status: string;
  currency: string | null;
  fiat: string;
  start: string;
  end: string;
  redirect_url: string;
}

export interface WithdrawalRequest extends SignData {
  to: string;
  api_symbol: string;
  amount: number;
  request_id: string;
  signature: string;
  remarks?: string;
}

export type WithdrawalInput = {
  network: string;
  withdrawalRequest: {
    to: string;
    api_symbol: string;
    amount: number;
    request_id: string;
  };
};

export interface WithdrawalResponse {
  status: string;
  message: string;
}

export interface WithdrawalOrder {
  id: number;
  hash: string;
  from: string;
  to: string;
  amount: string;
  status: string;
  request_id: string;
  fee_usd: string;
  service_fee: string;
  actual_gas: string;
  type: string;
  block_num: number;
  remarks: string;
}

export interface GatheringDetailsResponse {
  status: string;
  id: number;
  hash: string;
  from: string;
  to: string;
  actual_amount: string;
  credited_amount: string;
  token: string;
  type: string;
  actual_gas: string;
}

export interface ResendCallbackRequest extends SignData {
  hash: string;
  type: string;
  address: string;
  signature: string;
  requestId?: string;
  network?: string;
}

export interface ResendCallbackResponse {
  id: number;
  hash: string;
  payload: object;
  tx_id: string;
  type: string;
  from_address: string;
  to_address: string;
  token: string;
  amount: string;
  status: string;
  block_num: number;
  retries: number;
  request_id: string;
  block_timestamp: number;
  next_retry: Date;
}

export interface GasTankBalanceResponse {
  status: string;
  data: {
    total_deposit: string;
    total_withdraw: string;
  };
}

interface Balance {
  api_symbol: string;
  token: string;
  token_image: string;
  withdrawable: string;
  floating_balance: string;
  networth: string;
  network: string;
}

export interface BalanceResponse {
  status: string;
  message: {
    balances: Balance[];
    totalNetworth: number;
  };
}

export interface Network {
  name: string;
  symbol: string;
  coin_price: string;
  decimal: number;
  explorer: string;
  image: string;
}

export interface Currency {
  address: string;
  name: string;
  symbol: string;
  decimal: string;
  price: string;
  volume_decimal: number;
  price_decimal: number;
  api_symbol: string;
  gas_fee_rate: string;
  image: string;
  network: Network;
}

export interface CurrencyResponse {
  status: string;
  message: Currency[];
}

export interface NetworkResponse {
  status: string;
  message: Network[];
}

export interface TxFeeResponse1 {
  feePerKb: number;
  cpfpFeePerKb: number;
  numBlocks: number;
  confidence: number;
  multiplier: number;
  feeByBlockTarget: { [key: string]: number };
}

export interface TxFeeResponse2 {
  feeRate: number;
}

export interface TxFeeResponse3 {
  feeRate: number;
  minimumFee: number;
}

export interface TxFeeResponse4 {
  feeEstimate: string;
  gasLimitEstimate: string;
  minGasPrice: string;
  minGasLimit: string;
  maxGasLimit: string;
  minGasIncreaseBy: string;
  eip1559: Eip1559;
}

export interface Eip1559 {
  baseFee: string;
  gasUsedRatio: string;
  safeLowMinerTip: string;
  normalMinerTip: string;
  standardMinerTip: string;
  fastestMinerTip: string;
  ludicrousMinerTip: string;
}

export interface TxFeeResponse5 {
  fee: number;
  newAccountFee: number;
  netFee: number;
}

export interface TxResponse {
  data: TxFeeResponse1 | TxFeeResponse2 | TxFeeResponse3 | TxFeeResponse4 | TxFeeResponse5;
}

export interface WithdrawFromWalletResponse {
  address: string;
  amount: string;
  walletPassphrase: string;
  prv: string;
  type: string;
  numBlocks: number;
  feeRate: number;
  maxFeeRate: number;
  feeMultiplier: number;
  minConfirms: number;
  enforceMinConfirmsForChange: boolean;
  gasPrice: string;
  eip1559: MaxFeePerGas;
  gasLimit: string;
  targetWalletUnspents: number;
  minValue: string;
  maxValue: string;
  sequenceId: string;
  nonce: string;
  noSplitChange: boolean;
  unspents: string[];
  changeAddress: string;
  instant: boolean;
  memo: Memo;
  comment: string;
  destinationChain: string;
  sourceChain: string;
  addressType: string;
  changeAddressType: string;
  startTime: string;
  consolidateId: string;
  lastLedgerSequence: number;
  ledgerSequenceDelta: number;
  cpfpTxIds: string[];
  cpfpFeeRate: number;
  maxFee: number;
  strategy: string;
  validFromBlock: number;
  validToBlock: number;
  trustlines: Trustline[];
  stakingOptions: StakingOptions;
  unstakingOptions: UnstakingOptions;
  refundOptions: RefundOptions;
  messageKey: string;
  reservation: Reservation;
  data: string;
  hop: boolean;
}

export interface MaxFeePerGas {
  maxPriorityFeePerGas: string;
  maxFeePerGas: string;
}

export interface Memo {
  type: string;
  value: string;
}

export interface RefundOptions {
  address: string;
}

export interface Reservation {
  expireTime: Date;
}

export interface StakingOptions {
  amount: string;
  validator: string;
}

export interface Trustline {
  token: string;
  action: string;
  limit: string;
}

export interface UnstakingOptions {
  from: string;
  receiver: string;
  unstakeCpuQuantity: string;
  unstakeNetQuantity: string;
}

export type TransactionCallbackBody = {
  hash: string;
  transfer: string;
  coin: string;
  type: string;
  state: string;
  wallet: string;
};

export interface SingleTransaction {
  address: string;
  wallet: string;
  value: number;
  valueString: string;
  isPayGo: boolean;
  token: string;
  tokenContractHash: string;
  label: string;
}
