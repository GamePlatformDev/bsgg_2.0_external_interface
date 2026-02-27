export enum RpcCommand {
  // Casino
  GetCasinoGames = 'GetCasinoGames',
  GetCasinoGame = 'GetCasinoGame',
  CreateCasinoSession = 'CreateCasinoSession',
  CreateCasinoSessionLink = 'CreateCasinoSessionLink',
  TigerCreateCasinoSessionLink = 'TigerCreateCasinoSessionLink',

  // Alea games
  AleaCreateCasinoSessionLink = 'AleaCreateCasinoSessionLink',
  AleaGamesGetGames = 'AleaGamesGetGames',

  // Currency
  GetCurrencyRates = 'GetCurrencyRates',
  GetCurrencyRate = 'GetCurrencyRate',

  // Astropay Request
  CreateAstropayDeposit = 'CreateAstropayDeposit',
  CreateAstropayWithdrawal = 'CreateAstropayWithdrawal',
  GetAstropayBalance = 'GetAstropayBalance',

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
  //Paycos
  RequestPaycosDeposit = 'RequestPaycosDeposit',
  RequestPaycosCashout = 'RequestPaycosCashout',
  GetPaycosTransactionStatus = 'GetPaycosTransactionStatus',
  GetPaycosMerchantBalance = 'GetPaycosMerchantBalance',
  //Betapay
  RequestBetapayDeposit = 'RequestBetapayDeposit',
  GetBetapayTransactionStatus = 'GetBetapayTransactionStatus',
  GetBetapayMerchantBalance = 'GetBetapayMerchantBalance',
  //Interkassa
  CreateInterkassaDeposit = 'CreateInterkassaDeposit',
  RequestInterkassaCashout = 'RequestInterkassaCashout',
  GetInterkassaMerchantBalance = 'GetInterkassaMerchantBalance',
  GetInterkassaTransactionStatus = 'GetInterkassaTransactionStatus',
  GetMid88MerchantBalance = 'GetMid88MerchantBalance',

  //Mid88
  RequestMid88Deposit = 'RequestMid88Deposit',
  RequestMid88Cashout = 'RequestMid88Cashout',
  GetMid88TransactionStatus = 'GetMid88TransactionStatus',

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
  // GR8
  GetGR8Token = 'GetGR8Token',
  GrantGR8Bonus = 'GrantGR8Bonus',
  VoidGR8Bonus = 'VoidGR8Bonus',
  // Free spins
  GetFreeSpins = 'GetFreeSpins',
  CanselFreeSpins = 'CanselFreeSpins',
  GetTigerFreeSpins = 'GetTigerFreeSpins',
  CancelTigerFreeSpins = 'CancelTigerFreeSpins',
  GetAleaFreeSpins = 'GetAleaFreeSpins',
  CancelAleaFreeSpins = 'CancelAleaFreeSpins',
  // Fingerprint
  VerifyVisitorRequest = 'VerifyVisitorRequest',

  // KYC verification
  GetSumSubAccessToken = 'GetSumSubAccessToken',

  //Mandato
  RequestMandatoDeposit = 'RequestMandatoDeposit',

  //Contiant
  RequestContiantDeposit = 'RequestContiantDeposit',

  //Rupeepay
  CreateRupeepayDeposit = 'CreateRupeepayDeposit',
  RequestRupeepayCashout = 'RequestRupeepayCashout',

  // Translations
  GenerateTranslationsUsingChatGPT = 'GenerateTranslationsUsingChatGPT',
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
