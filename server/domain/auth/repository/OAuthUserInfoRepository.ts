import type { OAuthProvider, OAuthUserInfo } from "../entity/OAuthIdentity";

export interface OAuthUserInfoRepository {
  readonly provider: OAuthProvider;
  findUserInfo(accessToken: string): Promise<OAuthUserInfo>;
}
