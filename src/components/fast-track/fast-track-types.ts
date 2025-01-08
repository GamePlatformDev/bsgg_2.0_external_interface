export interface Segmentation {
  vip_level?: number;
  special_segmentation?: string;
}

export interface UserDetails {
  address: string;
  affiliate_reference: string;
  birth_date: string; // Format: YYYY-MM-DD
  city: string;
  country: string; // ISO alpha-2 format
  currency: string;
  deleted_at?: string; // RFC3339 format
  email: string;
  first_name: string;
  is_blocked: boolean;
  is_excluded: boolean;
  language: string;
  last_name: string;
  mobile: string;
  mobile_prefix: string;
  origin: string;
  postal_code: string;
  registration_code: string;
  registration_date: string; // RFC3339 format
  roles: string[];
  sex: string;
  title: string;
  user_id: string;
  username: string;
  verified_at?: string; // RFC3339 format
  market?: string;
  segmentation?: Segmentation;
}

export interface UserBlock {
  active: boolean;
  type: 'Blocked' | 'Excluded';
  note: string;
}

export interface UserConsent {
  opted_in: boolean;
  type: 'email' | 'sms' | 'telephone' | 'postMail' | 'siteNotification' | 'pushNotification';
}

export type UpdateUserConsentsResponse = 'OK' | { error: string };

export type ReconciliationField =
  | 'blocked'
  | 'excluded'
  | 'consent_email'
  | 'consent_sms'
  | 'consent_telephone'
  | 'consent_post_mail'
  | 'consent_site_notification'
  | 'consent_push_notification';

export interface ReconciliationResponse {
  users: string[];
  timestamp: string;
  error?: string;
}

export interface BonusCredit {
  user_id: string;
  bonus_code: string;
}

export interface GrantCrmDropBonusRpcInput {
  userId: string;
  bonusCode: string;
  amount: number;
  currency: string;
}


export interface BonusCreditFunds extends BonusCredit {
  amount: number;
  currency: string;
}

export interface BonusListWorkerResponse {
  bonuses: Array<{
    text: string;
    value: string;
  }>;
}

export interface BonusListResponse {
  Data: Array<{
    text: string;
    value: string;
  }>;
  Success: boolean;
  Errors: string[];
}
