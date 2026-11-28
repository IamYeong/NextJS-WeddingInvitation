import { initTRPC, TRPCError } from "@trpc/server";
import { z } from "zod";
import { createGuestbookApi } from "@/server/api/guestbookApi";
import { toCommentResponse } from "@/server/api/comments/dto/commentResponse";
import { toGuestResponse } from "@/server/api/guest/dto/guestResponse";
import { guestbookCards } from "@/server/domain/guestbook/entity/guestbookCards";
import type { createRepositories } from "@/server/data/createRepositories";

type Context = { guestId: string | null; repositories: ReturnType<typeof createRepositories> };
const t = initTRPC.context<Context>().create();

export const appRouter = t.router({
  guestbook: t.router({
    current: t.procedure.query(async ({ ctx }) => {
      const guest = ctx.guestId ? await createGuestbookApi(ctx.repositories).getGuest(ctx.guestId) : null;
      return { guest: guest ? toGuestResponse(guest) : null };
    }),
    list: t.procedure.query(async ({ ctx }) => {
      const comments = await createGuestbookApi(ctx.repositories).listAllComments();
      return { comments: comments.map(toCommentResponse) };
    }),
    create: t.procedure.input(z.object({ content: z.string().trim().min(1).max(500) })).mutation(async ({ ctx, input }) => {
      if (!ctx.guestId) throw new TRPCError({ code: "UNAUTHORIZED", message: "로그인이 필요합니다." });
      const comment = await createGuestbookApi(ctx.repositories).saveComment({ guestId: ctx.guestId, content: input.content });
      return { comment: toCommentResponse(comment) };
    }),
    card: t.procedure.input(z.object({ cardId: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      const card = guestbookCards.find(item => item.id === input.cardId);
      if (!card) throw new TRPCError({ code: "BAD_REQUEST", message: "카드를 선택해주세요." });
      const comment = await createGuestbookApi(ctx.repositories).savePresetComment(card.message);
      return { comment: toCommentResponse(comment) };
    }),
  }),
});
export type AppRouter = typeof appRouter;
