import test from "node:test";
import assert from "node:assert/strict";
import { createGuestbookUseCases } from "../server/domain/guestbook/usecase/createGuestbookUseCases.ts";

function setup(guest) {
  let saved;
  const guestRepository = { async findById() { return guest; }, async login(value) { return value; } };
  const commentRepository = {
    async save(value) { saved = value; return value; },
    async list(value) { return value; },
    async listAll() { return []; },
  };
  return { api: createGuestbookUseCases({ guestRepository, commentRepository }), getSaved: () => saved };
}

test("saves a trimmed message for a signed-in guest", async () => {
  const guest = { isAnonymous: false };
  const { api, getSaved } = setup(guest);
  await api.saveComment({ guestId: "guest", content: "  축하해요  " });
  assert.equal(getSaved().content, "축하해요");
  assert.equal(getSaved().author, guest);
  assert.ok(getSaved().createdAt instanceof Date);
});

test("anonymous guests use the fixed message", async () => {
  const { api, getSaved } = setup({ isAnonymous: true });
  await api.saveComment({ guestId: "guest", content: "ignored" });
  assert.equal(getSaved().content, "축하합니다~");
});

test("rejects missing authors and empty messages", async () => {
  await assert.rejects(setup(null).api.saveComment({ guestId: "guest" }), /작성자/);
  await assert.rejects(setup({ isAnonymous: false }).api.saveComment({ guestId: "guest", content: "  " }), /내용/);
});
