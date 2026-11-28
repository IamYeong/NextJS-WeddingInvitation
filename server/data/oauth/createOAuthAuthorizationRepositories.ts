import { GoogleOAuthAuthorizationRepository } from "../google/auth/repository/GoogleOAuthAuthorizationRepository";
import { KakaoOAuthAuthorizationRepository } from "../kakao/auth/repository/KakaoOAuthAuthorizationRepository";
import { NaverOAuthAuthorizationRepository } from "../naver/auth/repository/NaverOAuthAuthorizationRepository";

export function createOAuthAuthorizationRepositories() {
  const repositories = [
    new KakaoOAuthAuthorizationRepository(),
    new NaverOAuthAuthorizationRepository(),
    new GoogleOAuthAuthorizationRepository(),
  ];

  return Object.fromEntries(
    repositories.map((repository) => [repository.provider, repository]),
  );
}
