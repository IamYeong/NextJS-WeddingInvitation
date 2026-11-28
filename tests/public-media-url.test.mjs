import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPublicMediaUrl } from '../server/domain/invitation/entity/publicMediaUrl.ts';
test('accepts HTTPS URLs without credentials and rejects non-public local URLs', () => {
  assert.equal(isPublicMediaUrl('https://images.example.com/a.jpg'), true);
  for (const value of ['http://example.com/a.jpg', 'javascript:alert(1)', '/api/admin/media/1/thumbnail', 'https://user:pass@example.com/a', 'https://localhost/a', 'https://machine.local/a']) assert.equal(isPublicMediaUrl(value), false, value);
});
