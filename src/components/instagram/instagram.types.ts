export type InstagramConfig = {
  clientId: string;
  clientSecret: string;
  callbackPath: string;
  platformUrl: string;
};

export type InstagramSession = {
  authorized: boolean;
  accountId?: number;
  accessToken?: string;
  redirectUrl: string;
  expiresAt: number;
};

export type InstagramAccount = {
  id: string;
  username: string;
};

export type InstagramOAuth2Response = {
  user_id: number;
  access_token: string;
};

export type InstagramOAuth2LinkInput = { userId: string; origin: string };
export type InstagramOAuth2Input = { userId: string; code: string };
