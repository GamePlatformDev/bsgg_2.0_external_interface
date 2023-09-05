export interface UserDetails {
  userId: string;
  nickname?: string;
  currency: string;
  language: string;
  expirationSeconds?: number;
  errorCode: number;
  errorMessage?: string;
}
