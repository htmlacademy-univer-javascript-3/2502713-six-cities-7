export enum SessionStatus {
  Unknown = 'unknown',
  Ready = 'ready',
  Error = 'error',
  Expired = 'expired',
}

export const AuthorizationStatus = {
  Unknown: SessionStatus.Unknown,
  Authorized: 'authorized',
  Guest: 'guest',
  Error: SessionStatus.Error,
} as const;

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
