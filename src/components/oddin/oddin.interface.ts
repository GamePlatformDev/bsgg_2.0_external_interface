import {
  OddinCreditOperation,
  OddinDebitOperation,
  OddinUser,
  ProcessOddinTxResult,
} from '@bsgg/components/oddin/oddin.types';

export interface OddinInterface {
  getBetswapUser(token: string): Promise<OddinUser>;
  creditUser(input: OddinCreditOperation): Promise<ProcessOddinTxResult>;
  debitUser(input: OddinDebitOperation): Promise<ProcessOddinTxResult>;
  authorizeOddinRequest(request: { ip: string; apiKey: string }): boolean;
}
