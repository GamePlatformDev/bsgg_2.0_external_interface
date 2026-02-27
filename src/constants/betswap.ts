export enum BetswapCommands {
  Transfer = 'Transfer',
  Rollback = 'Rollback',
  GetUserBalance = 'GetUserBalance',
  UpdateUserBalance = 'UpdateUserBalance',
  TerminateUserSession = 'TerminateUserSession',
  ProcessCasinoRequest = 'ProcessCasinoRequest',
  ProcessPlayerInfoRequest = 'ProcessPlayerInfoRequest',
  ProcessInjuryRequest = 'ProcessInjuryRequest',
  ProcessCasinoFreespinsRequest = 'ProcessCasinoFreespinsRequest',
  // Astropay
  ProcessAstropayDeposit = 'ProcessAstropayDeposit',
  ProcessAstropayWithdrawal = 'ProcessAstropayWithdrawal',
  // Bitgo
  ProcessBitgoDeposit = 'ProcessBitgoDeposit',
  ProcessBitgoWithdrawal = 'ProcessBitgoWithdrawal',
  // User
  GetUser = 'GetUser',
  GetUserWallets = 'GetUserWallets',
  CreateBitbloxTransaction = 'CreateBitbloxTransaction',
  GetUserWallet = 'GetUserWallet',
  ProcessOddinCredit = 'ProcessOddinCredit',
  ProcessOddinDebit = 'ProcessOddinDebit',
  ProcessPayazaDeposit = 'ProcessPayazaDeposit',
  ProcessPayazaWithdrawal = 'ProcessPayazaWithdrawal',
  ProcessPaycosDeposit = 'ProcessPaycosDeposit',
  ProcessPaycosWithdrawal = 'ProcessPaycosWithdrawal',
  ProcessBetapayDeposit = 'ProcessBetapayDeposit',
  ProcessInterkassaDeposit = 'ProcessInterkassaDeposit',
  ProcessInterkassaWithdrawal = 'ProcessInterkassaWithdrawal',
  ProcessMid88Deposit = 'ProcessMid88Deposit',
  ProcessMid88Withdrawal = 'ProcessMid88Withdrawal',
  GetGR8Transaction = 'GetGR8Transaction',
  ProcessGR8Transaction = 'ProcessGR8Transaction',
  ProcessVpayDeposit = 'ProcessVpayDeposit',
  ProcessVpayWithdrawal = 'ProcessVpayWithdrawal',
  ProcessMandatoDeposit = 'ProcessMandatoDeposit',
  ProcessContiantDeposit = 'ProcessContiantDeposit',
  ProcessGR8KafkaMessage = 'ProcessGR8KafkaMessage',
  ProcessRupeepayDeposit = 'ProcessRupeepayDeposit',
  ProcessRupeepayWithdrawal = 'ProcessRupeepayWithdrawal',
}

// From platform to vyking
export enum VykingCommands {
  playerList = 'playerList',
  playerToken = 'playerToken',
  RegisterUser = 'RegisterUser',
}
