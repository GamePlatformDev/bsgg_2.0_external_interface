export enum RpcCommand {
  // Casino
  GetCasinoGames = 'GetCasinoGames',
  // Bitgo requests
  CreateBitgoAddress = 'CreateBitgoAddress',
  CreateBitgoWithdrawal = 'CreateBitgoWithdrawal',
  GetBitgoNetworks = 'GetBitgoNetworks',
  GetBitgoFeeEstimate = 'GetBitgoFeeEstimate',
  GetBitgoOperationInfo = 'GetBitgoOperationInfo',
  CheckBitgoTransfer = 'CheckBitgoTransfer',
  // Bitblox commands
  GetBitbloxUser = 'GetBitbloxUser',
  CreateBitbloxTransaction = 'CreateBitbloxTransaction',
}
