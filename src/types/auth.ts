export type AuthorizationStatus = 'unknown' | 'authorized' | 'guest' | 'error';

export type AuthCredentials = {
  email: string;
  password: string;
};

export type UserProfile = {
  email: string;
  avatarUrl: string;
  name: string;
  isPro: boolean;
};

export type AuthInfo = UserProfile & { token: string };
