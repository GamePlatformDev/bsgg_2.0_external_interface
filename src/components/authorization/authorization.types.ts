export type CustodialRegistrationInput = {
  email?: string | null;
  phone?: string | null;
  password?: string | null;
  userName?: string | null;
  voucherCode?: string | null;
  activationCode?: string | null;
  affiliateSlug?: string | null;
  swapAffiliateStag?: string | null;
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
