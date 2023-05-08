// From vyking to platform
export enum BetswapCommands {
  GetUserBalance = 'GetUserBalance',
  UpdateUserBalance = 'UpdateUserBalance',
  ProcessTransactions = 'ProcessTransactions',
  TerminateUserSession = 'TerminateUserSession'
}

// From platform to vyking
export enum VykingCommands {
  playerList = 'playerList',
  playerToken = 'playerToken',
  RegisterUser = 'RegisterUser'
}
