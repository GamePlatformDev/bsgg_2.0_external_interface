export type SoftswissComponentConfig = {
  baseUrl: string;
  secretKey: string;
  cmsToken: string;
  casinoId: string;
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

export type SoftswissFreespinsRequest = {
  issue_id?: string;
  bonus_id?: string;
  status: 'active' | 'expired' | 'played';
  total_amount: number;
  currency?: string;
};

export type SoftswissFreespinIssueInput = {
  issueId: string;
  currencyCode: string;
  gameCurrencyCode: string;
  games: string[];
  freespinsQuantity: number;
  betLevel?: number;
  validUntil: string;
  userId: string;
  profile: {
    email: string;
    firstName: string;
    lastName: string;
    userName: string;
    city: string;
    country: string;
    dateOfBirth: Date | null;
    gender: string;
    registeredAt: Date;
  };
};

export type SoftswissFreespinCancelInput = {
  issueId: string;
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

export type SoftswissFreespinsResponse = {
  balance: number;
};

export type SoftswissTransaction = {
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

type CmsGameAsset = {
  id: number;
  filename: string;
  fieldtype: string;
};

export type SoftswissCmsGameContent = {
  enabled: boolean;
  bonusEnabled: boolean;
  isLive?: boolean;
  identifier: string;
  producer: string;
  provider: string;
  portrait_image: CmsGameAsset | null;
};

export type SoftswissCmsGame = {
  name: string;
  slug: string;
  content: SoftswissCmsGameContent;
};

export type SoftswissCmsGamesResponse = {
  stories: SoftswissCmsGame[];
  cv: number;
};

export type SoftswissCmsGameResponse = {
  story: SoftswissCmsGame;
  cv: number;
};

export type SoftswissGame = {
  id: string;
  name: string;
  enabled: boolean;
  bonusEnabled: boolean;
  isLive: boolean;
  portraitImage: string | null;
};

export type CreateCasinoSessionInput = {
  game: string;
  gameCode?: string;
  gameProvider?: string;
  userId: string;
  currencyCode: string;
  gameCurrencyCode: string;
  balance: number;
  isDemo?: boolean;
  profile: {
    email: string;
    firstName: string;
    lastName: string;
    userName: string;
    city: string;
    dateOfBirth: Date | null;
    gender: string;
    registeredAt: Date;
  };
  session: {
    ip: string;
    country: string;
    client: string;
    locale: string;
  };
  urls: {
    deposit: string;
    return: string;
  };
};

export type SoftswissSession = {
  launch_options: {
    game_url?: string;
    strategy?: string;
    desktop_url?: string;
    mobile_url?: string;
    return_url?: string;
    origin?: string;
    client_type?: 'mobile' | 'desktop';
  };
};

export type CreateCasinoSessionResponse = {
  link: string;
};
