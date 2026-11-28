import { NextRequest, NextResponse } from "next/server";
import { guestbookCards } from "@/server/domain/guestbook/entity/guestbookCards";
import { toCommentResponse } from "@/server/api/comments/dto/commentResponse";
import { getRepositories } from "@/server/data/repositoryStore";
import { createGuestbookApi } from "@/server/api/guestbookApi";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const card = guestbookCards.find((item) => item.id === body?.cardId);

  if (!card) {
    return NextResponse.json({ message: "카드를 선택해주세요." }, { status: 400 });
  }

  try {
    const comment = await createGuestbookApi(getRepositories()).savePresetComment(card.message);

    return NextResponse.json({ comment: toCommentResponse(comment) });
  } catch {
    return NextResponse.json({ message: "카드를 저장하지 못했습니다." }, { status: 500 });
  }
}
