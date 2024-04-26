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
  CreateBitbloxTransaction = 'CreateBitbloxTransaction',
  GetUserWallet = 'GetUserWallet',
  ProcessOddinCredit = 'ProcessOddinCredit',
  ProcessOddinDebit = 'ProcessOddinDebit',
  ProcessPayazaDeposit = 'ProcessPayazaDeposit',
  ProcessPayazaWithdrawal = 'ProcessPayazaWithdrawal',
  ProcessKiberpayDeposit = 'ProcessKiberpayDeposit',
  ProcessKiberpayWithdrawal = 'ProcessKiberpayWithdrawal',
  ProcessPaycosDeposit = 'ProcessPaycosDeposit',
  ProcessPaycosWithdrawal = 'ProcessPaycosWithdrawal',
  ProcessBetapayDeposit = 'ProcessBetapayDeposit',
}

// From platform to vyking
export enum VykingCommands {
  playerList = 'playerList',
  playerToken = 'playerToken',
  RegisterUser = 'RegisterUser',
}
