export type TwitterConfig = {
  clientId: string;
  clientSecret: string;
  brandId: string;
  platformUrl: string;
};

export type TwitterOAuth2LinkInput = {
  userId: string;
  callbackPath: string;
};

export type TwitterOAuth2Input = {
  userId: string;
  code: string;
  state: string;
};

export type TwitterFollowInput = {
  userId: string;
};

export type TwitterSession = {
  authorized: boolean;
  codeVerifier: string;
  state: string;
  accountId?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt: number;
  callbackUrl: string;
};

export type TwitterAccount = {
  id: string;
  name: string;
  username: string;
};
