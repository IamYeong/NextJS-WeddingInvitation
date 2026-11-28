import type { CommentRepository } from "@/server/domain/guestbook/repository/CommentRepository";
import type {
  GuestLoginRequest,
  GuestRepository,
} from "@/server/domain/guestbook/repository/GuestRepository";
import type { PaginationRequest } from "@/server/domain/guestbook/repository/Pagination";

const ANONYMOUS_COMMENT_CONTENT = "축하합니다~";

export type GuestbookUseCaseDependencies = {
  guestRepository: GuestRepository;
  commentRepository: CommentRepository;
};

export type CreateCommentRequest = {
  guestId: string;
  content?: string;
};

export function createGuestbookUseCases({
  guestRepository,
  commentRepository,
}: GuestbookUseCaseDependencies) {
  return {
    async login(request: GuestLoginRequest) {
      return guestRepository.login(request);
    },

    async getGuest(guestId: string) {
      return guestRepository.findById(guestId);
    },

    async saveComment(request: CreateCommentRequest) {
      const author = await guestRepository.findById(request.guestId);

      if (!author) {
        throw new Error("댓글 작성자를 찾을 수 없습니다.");
      }

      const content = author.isAnonymous
        ? ANONYMOUS_COMMENT_CONTENT
        : request.content?.trim();

      if (!content) {
        throw new Error("댓글 내용이 필요합니다.");
      }

      return commentRepository.save({
        author,
        createdAt: new Date(),
        content,
      });
    },

    async savePresetComment(content: string) {
      if (!content.trim()) throw new Error("카드 내용이 필요합니다.");
      const author = await guestRepository.login({ provider: "anonymous" });
      return commentRepository.save({ author, content, createdAt: new Date() });
    },

    async listComments(request: PaginationRequest) {
      return commentRepository.list(request);
    },

    async listAllComments() {
      return commentRepository.listAll();
    },
  };
}
