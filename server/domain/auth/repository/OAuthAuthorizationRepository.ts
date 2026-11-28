import type { OAuthProvider, OAuthTokenResponse } from "../entity/OAuthIdentity";

export interface OAuthAuthorizationRepository {
  readonly provider: OAuthProvider;
  createAuthorizationUrl(params: { origin: string; state: string }): URL;
  requestAccessToken(params: { origin: string; code: string }): Promise<OAuthTokenResponse>;
}
