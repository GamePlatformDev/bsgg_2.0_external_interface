// From vyking to platform
export enum BetswapCommands {
  Transfer = 'Transfer',
  Rollback = 'Rollback',
  GetUserBalance = 'GetUserBalance',
  UpdateUserBalance = 'UpdateUserBalance',
  TerminateUserSession = 'TerminateUserSession',
  ProcessCasinoRequest = 'ProcessCasinoRequest',
  ProcessBitgoCallback = 'ProcessBitgoCallback',
  ProcessBitgoDeposit = 'ProcessBitgoDeposit',
  ProcessBitgoWithdrawal = 'ProcessBitgoWithdrawal',
  GetUser = 'GetUser',
  GetUserWallets = 'GetUserWallets',
  UpdateBitbloxTransaction = 'UpdateBitbloxTransaction',
  GetUserWallet = 'GetUserWallet',
}

// From platform to vyking
export enum VykingCommands {
  playerList = 'playerList',
  playerToken = 'playerToken',
  RegisterUser = 'RegisterUser',
}
