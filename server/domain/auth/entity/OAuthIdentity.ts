import type { AuthProvider } from "@/server/domain/guestbook/entity/Guest";

export type OAuthProvider = Exclude<AuthProvider, "anonymous">;
export type OAuthUserInfo = {
  provider: OAuthProvider;
  oauthUserId: string;
  nickname?: string;
};
export type OAuthTokenResponse = {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
};
