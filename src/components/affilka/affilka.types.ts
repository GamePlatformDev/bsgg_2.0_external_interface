export interface AffilkaPlayer {
  tag: string;
  email: string;
  user_id: string;
  date_of_birth?: string;
  first_name: string;
  last_name: string;
  nickname: string;
  gender: string;
  country: string;
  language: string;
  sign_up_at: string;
  duplicate: boolean;
}

export interface Deposit {
  deposit_id: string;
  amount_cents: number; // Type 'number' is appropriate for a value represented in cents.
  processed_at: string; // The date is given as a string
}

// Defining the main structure of an item, encompassing all properties related to user activity.
export interface UserActivity {
  tag: string;
  user_id: string;
  currency: string;
  bets_sum_cents: number; // Sum values are correctly typed as numbers.
  wins_sum_cents: number;
  deposits: Deposit[]; // The 'deposits' field is an array of 'Deposit' objects.
  deposits_sum_cents: number;
  deposits_count: number;
  cashouts_sum_cents: number;
  cashouts_count: number;
  sb_bets_sum_cents: number;
  sb_settled_bets_sum_cents: number;
  sb_cancelled_bets_sum_cents: number;
  sb_wins_sum_cents: number;
  sb_third_party_fees_sum_cents: number;
  casino_taxes_sum_cents: number;
  casino_bets_count: number;
  casino_bets_rollbacks_sum_cents: number;
  casino_wins_rollbacks_sum_cents: number;
}

export interface ActivityReport {
  from: string;
  to: string;
  items: UserActivity[];
}

export type AffilkaPlayerInfo = {
  id: string;
  stag: string;
};

export type AffilkaExportResponse = {
  result: 'Success' | 'Failure';
  message?: string;
};

export type AffilkaPlayersExportResponse = AffilkaExportResponse & {
  mapping: { [key: string]: string };
};
