import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SheetsInvitationRepository } from '../server/data/google/invitation/repository/SheetsInvitationRepository.ts';

function fake(initial = []) {
  let values = initial;
  return { getValues: async () => values, updateValues: async (range, rows, mode) => { assert.equal(range, 'A1:K1000'); assert.equal(mode, 'RAW'); values = rows; }, rows: () => values };
}
const media = (id, url) => ({ id, url, type: 'image', alt: '=not a formula' });
test('database stores ordered sections and one-to-many media in separate tables', async () => {
  const client = fake(); const repo = new SheetsInvitationRepository(client);
  assert.equal(await repo.getPublished(), null);
  const data = { updatedAt: '2026-11-29T00:00:00Z', sections: [{ id: 'a', component: 'cover', media: [media('one', 'https://example.com/1'), media('two', 'https://example.com/2')] }, { id: 'b', component: 'calendar', media: [] }] };
  await repo.publish(data); assert.deepEqual(await repo.getPublished(), data);
  assert.equal(client.rows()[0][4], ''); assert.equal(client.rows()[1][9], '=not a formula');
  const changed = { ...data, sections: [{ ...data.sections[1] }, { ...data.sections[0], media: [data.sections[0].media[1]] }] };
  await repo.publish(changed); assert.deepEqual(await repo.getPublished(), changed);
  assert.deepEqual(client.rows()[2].slice(5), ['', '', '', '', '', '']);
});
test('rejects unknown occupied sheet instead of overwriting it', async () => {
  const client = fake([['other data']]); const repo = new SheetsInvitationRepository(client);
  await assert.rejects(repo.publish({ updatedAt: 'x', sections: [{ id: 'a', component: 'cover', media: [] }] }));
  assert.deepEqual(client.rows(), [['other data']]);
});
