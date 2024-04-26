export enum RpcCommand {
  // Casino
  GetCasinoGames = 'GetCasinoGames',
  GetCasinoGame = 'GetCasinoGame',
  CreateCasinoSession = 'CreateCasinoSession',
  // Currency
  GetCurrencyRates = 'GetCurrencyRates',
  GetCurrencyRate = 'GetCurrencyRate',
  // Bitgo requests
  CreateBitgoAddress = 'CreateBitgoAddress',
  CreateBitgoWithdrawal = 'CreateBitgoWithdrawal',
  GetBitgoNetworks = 'GetBitgoNetworks',
  GetBitgoFeeEstimate = 'GetBitgoFeeEstimate',
  GetBitgoSystemInfo = 'GetBitgoSystemInfo',
  GetBitgoOperationInfo = 'GetBitgoOperationInfo',
  CheckBitgoTransfer = 'CheckBitgoTransfer',
  InitiateBitgoConsolidation = 'InitiateBitgoConsolidation',
  StartBitgoConsolidation = 'StartBitgoConsolidation',
  GetBitgoConsolidation = 'GetBitgoConsolidation',
  GetBitgoConsolidations = 'GetBitgoConsolidations',
  ResetBitgoConsolidation = 'ResetBitgoConsolidation',
  // Bitblox commands
  CreateBitbloxToken = 'CreateBitbloxToken',
  // Oddin
  GetOddinToken = 'GetOddinToken',
  //Payaza
  RequestPayazaDeposit = 'RequestPayazaDeposit',
  RequestPayazaCashout = 'RequestPayazaCashout',
  GetPayazaMerchantBalance = 'GetPayazaMerchantBalance',
  //Kiberpay
  RequestKiberpayDeposit = 'RequestKiberPayDeposit',
  RequestKiberpayCashout = 'RequestKiberpayCashout',
  GetKiberpayDepositStatus = 'GetKiberpayDepositStatus',
  GetKiberpayCashoutStatus = 'GetKiberpayCashoutStatus',
  GetKiberpayMerchantBalance = 'GetKiberpayMerchantBalance',
  GetKiberpayTransactionDetails = 'GetKiberpayTransactionDetails',
  KiberpayCallBackHandler = 'KiberpayCallBackHandler',
  KiberpayCashoutCallBackHandler = 'KiberpayCashoutCallBackHandler',
  //Paycos
  RequestPaycosDeposit = 'RequestPaycosDeposit',
  RequestPaycosCashout = 'RequestPaycosCashout',
  GetPaycosTransactionStatus = 'GetPaycosTransactionStatus',
  GetPaycosMerchantBalance = 'GetPaycosMerchantBalance',
  //Betapay
  RequestBetapayDeposit = 'RequestBetapayDeposit',
  GetBetapayTransactionStatus = 'GetBetapayTransactionStatus',
  GetBetapayMerchantBalance = 'GetBetapayMerchantBalance',
  // Affilka
  ExportAffilkaPlayers = 'ExportAffilkaPlayers',
  ExportAffilkaActivity = 'ExportAffilkaActivity',
  // Twitter
  GetTwitterOAuth2Link = 'GetTwitterOAuth2Link',
  AuthorizeTwitterAccount = 'AuthorizeTwitterAccount',
  FollowTwitterBrand = 'FollowTwitterBrand',
  // Instagram
  GetInstagramOAuth2Link = 'GetInstagramOAuth2Link',
  AuthorizeInstagramAccount = 'AuthorizeInstagramAccount',
  UnauthorizeInstagramAccount = 'UnauthorizeInstagramAccount',
}

export type RpcErrorResponse = {
  error: string;
  details: RpcErrorDetails | null;
};

export type RpcErrorDetails = {
  code: number;
  message: string;
  original?: string;
  description: string;
  [key: string]: number | string | undefined;
};
