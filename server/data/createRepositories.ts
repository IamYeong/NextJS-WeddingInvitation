import type { FamilyAccountRepository } from "@/server/domain/family-accounts/repository/FamilyAccountRepository";
import { FamilyAccountRepositoryImpl } from "./google/family-accounts/repository/FamilyAccountRepositoryImpl";
import { CommentRepository } from "@/server/domain/guestbook/repository/CommentRepository";
import { CommentRepositoryImpl } from "./google/guestbook/repository/CommentRepositoryImpl";
import {
  getGoogleSheetsConfig,
  GoogleSheetsClient,
} from "./google/shared/GoogleSheetsClient";
import { createOAuthAuthorizationRepositories } from "./oauth/createOAuthAuthorizationRepositories";
import { GoogleOAuthUserRepository } from "./google/auth/repository/GoogleOAuthUserRepository";
import { GuestRepositoryImpl } from "./local/guest/repository/GuestRepositoryImpl";
import { KakaoOAuthUserRepository } from "./kakao/auth/repository/KakaoOAuthUserRepository";
import { NaverOAuthUserRepository } from "./naver/auth/repository/NaverOAuthUserRepository";

export function createRepositories() {
  const guestRepository = new GuestRepositoryImpl([
    new KakaoOAuthUserRepository(),
    new NaverOAuthUserRepository(),
    new GoogleOAuthUserRepository(),
  ]);
  const commentRepository = createCommentRepository();

  return {
    oauthAuthorizationRepositories: createOAuthAuthorizationRepositories(),
    guestRepository,
    commentRepository,
    familyAccountRepository: createFamilyAccountRepository(),
  };
}

function createCommentRepository(): CommentRepository {
  try {
    return new CommentRepositoryImpl(
      new GoogleSheetsClient(getGoogleSheetsConfig()),
    );
  } catch (error) {
    return {
      async save() {
        throw error;
      },
      async list() {
        throw error;
      },
      async listAll() {
        throw error;
      },
    };
  }
}

function createFamilyAccountRepository(): FamilyAccountRepository {
  try {
    const sheetName = process.env.GOOGLE_SHEETS_FAMILY_INFO;
    if (!sheetName?.trim()) {
      throw new Error("GOOGLE_SHEETS_FAMILY_INFO 설정이 필요합니다.");
    }
    return new FamilyAccountRepositoryImpl(
      new GoogleSheetsClient(getGoogleSheetsConfig(sheetName)),
      new GoogleSheetsClient(getGoogleSheetsConfig("database")),
    );
  } catch (error) {
    return { async list() { throw error; }, async updateAccountNumber() { throw error; } };
  }
}
