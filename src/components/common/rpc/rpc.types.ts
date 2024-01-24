export enum RpcCommand {
  // Casino
  GetCasinoGames = 'GetCasinoGames',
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
  GetBitbloxUser = 'GetBitbloxUser',
  CreateBitbloxTransaction = 'CreateBitbloxTransaction',
}
