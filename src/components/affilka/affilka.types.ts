// User Type
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  userName: string;
  dateOfBirth: Date;
  affiliateSlug: string;
  createdAt: Date;
  country: string;
}

export interface AffilkaUser {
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
