import assert from "node:assert/strict";
import test from "node:test";
import { authorizeAdmin } from "../server/domain/admin-auth/usecase/authorizeAdmin.ts";
import { signAdminSession, verifyAdminSession } from "../server/data/local/admin-auth/repository/adminSession.ts";

const identity = { subject: "google-id", email: "admin@example.com", emailVerified: true };
const secret = "a".repeat(32);

test("only a verified Google account matching the configured administrator is accepted", () => {
  assert.equal(authorizeAdmin(identity, "ADMIN@example.com"), true);
  assert.equal(authorizeAdmin(identity, "other@example.com"), false);
  assert.equal(authorizeAdmin({ ...identity, emailVerified: false }, identity.email), false);
  assert.equal(authorizeAdmin(identity, ""), false);
  assert.equal(authorizeAdmin({ ...identity, subject: "" }, identity.email), false);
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

test('Google subject takes precedence over email and supports an email-free session', () => {
  assert.equal(authorizeAdmin(identity, '', 'google-id'), true);
  assert.equal(authorizeAdmin(identity, identity.email, 'someone-else'), false);
  assert.equal(authorizeAdmin({ ...identity, subject: '' }, identity.email, 'google-id'), false);
  const subjectSession = { subject: identity.subject, expiresAt: Date.now() + 60_000 };
  const signed = signAdminSession(subjectSession, secret);
  assert.deepEqual(verifyAdminSession(signed, secret, '', 'google-id'), subjectSession);
  assert.equal(verifyAdminSession(signed, secret, identity.email, 'someone-else'), null);
  assert.equal(verifyAdminSession(signed, secret, identity.email), null);
  assert.equal(JSON.parse(Buffer.from(signed.split('.')[0], 'base64url').toString()).email, undefined);
});

test('Google userinfo may omit email when only the subject is requested', async () => {
  const { GoogleAdminIdentityProvider } = await import('../server/data/google/admin-auth/repository/GoogleAdminIdentityProvider.ts');
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => ({ ok: true, json: async () => ++calls === 1 ? { access_token: 'fixture' } : { sub: 'google-id' } });
  try {
    const provider = new GoogleAdminIdentityProvider({ clientId: 'fixture', clientSecret: 'fixture', redirectUri: 'https://example.test/callback' });
    const result = await provider.getIdentity('code', 'verifier');
    assert.equal(authorizeAdmin(result, '', 'google-id'), true);
    assert.equal(authorizeAdmin(result, 'admin@example.com'), false);
  } finally { globalThis.fetch = originalFetch; }
});
