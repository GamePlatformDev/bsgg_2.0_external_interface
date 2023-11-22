export type SoftswissComponentConfig = {
  secretKey: string;
};

export type PostRequestValidationInput = {
  body: SoftswissRequest;
  response: SoftswissResponse | SoftswissErrorBody;
};

export type SoftswissRequest = {
  user_id: string;
  game: string;
  game_id?: string;
  currency: string;
  finished?: boolean;
  actions?: SoftswissAction[];
};

type SoftswissAction = {
  action: 'bet' | 'win' | 'rollback';
  amount: number;
  action_id: string;
  original_action_id: string;
  jackpot_contribution: number;
  jackpot_win: number;
};

export type SoftswissResponse = {
  balance: number;
  game_id: string;
  transactions: SoftswissTransaction[];
};

type SoftswissTransaction = {
  action_id: string;
  tx_id: string;
  processed_at: string;
  bonus_amount?: number;
};

export type SoftswissErrorBody = {
  code: number;
  message: string;
  description: string;
  balance?: number;
};

export interface SoftswissError {
  status: number;
  body: SoftswissErrorBody;
}
