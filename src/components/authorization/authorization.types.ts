export type CustodialRegistrationInput = {
  email?: string | null;
  phone?: string | null;
  password?: string | null;
  userName?: string | null;
  voucherCode?: string | null;
  activationCode?: string | null;
  affiliateSlug?: string | null;
  swapAffiliateStag?: string | null;
  ip: string;
};

export type UserTwitterInfo = {
  id: string;
  username: string;
  isBrandFollower: boolean;
};

export type UserInstagramInfo = {
  id?: string;
  username: string;
  authorized?: boolean;
  authorizedAt?: string;
};

export type UserResponse = {
  id: string;
  firstName?: string;
  lastName?: string;
  userName: string;
  userType: string;
  email?: string;
  address?: string;
  country?: string;
  city?: string;
  phone?: string;
  blockchainAddress: string;
  active: boolean;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
  dateOfBirth?: Date;
  twitter?: UserTwitterInfo;
  instagram?: UserInstagramInfo;
};

export type ActivateAccountType = {
  result: string;
  accessToken: string;
  refreshToken: string;
  chatAccessToken: string;
  User: UserResponse;
};

export type PartnerDetails = {
  company_name: string;
  email: string;
  full_name: string;
  password: string;
  password_confirmation: string;
  terms_accepted: boolean;
  skype?: string;
  traffic_sources?: string;
  referral_source?: string;
  stack?: string;
};

export type AffiliateResponse = {
  registration: {
    verified: boolean;
  };
  authorization?: {
    token: string;
  };
  stagInstallation?: {
    status: string;
  };
};

