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


test("saves preset cards with an anonymous author and rejects empty content", async () => {
  const { api, getSaved } = setup(null);
  await api.savePresetComment("축하합니다!");
  assert.equal(getSaved().author.provider, "anonymous");
  assert.equal(getSaved().content, "축하합니다!");
  await assert.rejects(api.savePresetComment("  "), /내용/);
});

test("tRPC validates input, enforces login, and delegates to guestbook use cases", async () => {
  const { readFileSync } = await import("node:fs");
  const { createRequire } = await import("node:module");
  const require = createRequire(import.meta.url);
  const ts = require("typescript");
  const source = readFileSync("server/api/trpc/router.ts", "utf8");
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const dependencies = {
    "@/server/api/guestbookApi": { createGuestbookApi: createGuestbookUseCases },
    "@/server/api/comments/dto/commentResponse": { toCommentResponse: value => value },
    "@/server/api/guest/dto/guestResponse": { toGuestResponse: value => value },
    "@/server/domain/guestbook/entity/guestbookCards": { guestbookCards: [{ id: "card", message: "축하해요" }] },
  };
  const exports = {};
  new Function("exports", "require", code)(exports, name => dependencies[name] ?? require(name));
  const { api } = setup({ isAnonymous: false });
  const repositories = {
    guestRepository: { findById: api.getGuest, login: api.login },
    commentRepository: { save: async value => value, listAll: api.listAllComments },
  };
  const anonymous = exports.appRouter.createCaller({ guestId: null, repositories });
  await assert.rejects(anonymous.guestbook.create({ content: "hello" }), error => error.code === "UNAUTHORIZED");
  await assert.rejects(anonymous.guestbook.create({ content: "  " }), error => error.code === "BAD_REQUEST");
  await assert.rejects(anonymous.guestbook.card({ cardId: "unknown" }), error => error.code === "BAD_REQUEST");
  const signedIn = exports.appRouter.createCaller({ guestId: "guest", repositories });
  assert.equal((await signedIn.guestbook.create({ content: " 안녕하세요 " })).comment.content, "안녕하세요");
  assert.equal((await anonymous.guestbook.card({ cardId: "card" })).comment.content, "축하해요");
});
