import assert from "node:assert/strict";
import test from "node:test";
import { authorizeAdmin } from "../server/domain/admin-auth/usecase/authorizeAdmin.ts";
import { deriveAdminSessionKey, signAdminSession, verifyAdminSession } from "../server/data/local/admin-auth/repository/adminSession.ts";

const identity = { subject: "google-id", email: "admin@example.com", emailVerified: true };
const secret = "a".repeat(32);

test("only a verified Google account matching the configured administrator is accepted", () => {
  assert.equal(authorizeAdmin(identity, "ADMIN@example.com"), true);
  assert.equal(authorizeAdmin(identity, "other@example.com"), false);
  assert.equal(authorizeAdmin({ ...identity, emailVerified: false }, identity.email), false);
  assert.equal(authorizeAdmin(identity, ""), false);
  assert.equal(authorizeAdmin({ ...identity, subject: "" }, identity.email), false);
});

test("the Google client secret derives an isolated, stable session key", () => {
  const key = deriveAdminSessionKey("google-client-secret");
  assert.equal(key.length, 64);
  assert.equal(key, deriveAdminSessionKey("google-client-secret"));
  assert.notEqual(key, deriveAdminSessionKey("another-client-secret"));
  assert.throws(() => deriveAdminSessionKey(""));
  assert.throws(() => deriveAdminSessionKey("short"));
  const signed = signAdminSession({ subject: identity.subject, email: identity.email, expiresAt: Date.now() + 60_000 }, key);
  assert.ok(verifyAdminSession(signed, key, identity.email));
  assert.equal(verifyAdminSession(signed, deriveAdminSessionKey("another-client-secret"), identity.email), null);
});

test("signed sessions reject tampering, expiry, weak secrets and changed allowlists", () => {
  const session = { subject: identity.subject, email: identity.email, expiresAt: Date.now() + 60_000 };
  const signed = signAdminSession(session, secret);
  assert.deepEqual(verifyAdminSession(signed, secret, identity.email), session);
  assert.equal(verifyAdminSession(`${signed}x`, secret, identity.email), null);
  assert.equal(verifyAdminSession(signed, secret, "other@example.com"), null);
  assert.equal(verifyAdminSession(signed, "short", identity.email), null);
  assert.equal(verifyAdminSession(signAdminSession({ ...session, expiresAt: Date.now() - 1 }, secret), secret, identity.email), null);
});
