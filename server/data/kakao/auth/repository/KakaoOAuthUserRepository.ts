import {
  OAuthUserInfo,
  OAuthUserRepository,
} from "@/server/data/oauth/shared/OAuthUserRepository";

type KakaoUserResponse = {
  id: number;
  properties?: {
    nickname?: string;
  };
  kakao_account?: {
    profile?: {
      nickname?: string;
    };
  };
};

export class KakaoOAuthUserRepository extends OAuthUserRepository<KakaoUserResponse> {
  readonly provider = "kakao";
  protected readonly userInfoUrl = "https://kapi.kakao.com/v2/user/me";

  protected validateConfig() {
    this.requireEnv(process.env.KAKAO_APP_ID, "KAKAO_APP_ID");
  }

  protected toOAuthUserInfo(response: KakaoUserResponse): OAuthUserInfo {
    return {
      provider: this.provider,
      oauthUserId: String(response.id),
      nickname:
        response.kakao_account?.profile?.nickname ??
        response.properties?.nickname,
    };
  }
}
