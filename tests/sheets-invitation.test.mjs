import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SheetsInvitationRepository } from '../server/data/google/invitation/repository/SheetsInvitationRepository.ts';

function fake(initial = [], optionValues = []) {
  let values = initial, options = optionValues;
  return {
    getValues: async range => range === 'A1:K1000' ? values : options,
    batchUpdateValues: async updates => {
      assert.deepEqual(updates.map(item => item.range), ['A1:K1000', 'Q1:S1000']);
      values = updates[0].values;
      options = updates[1].values.map(row => ['', ...row]);
    },
    rows: () => values, options: () => options,
  };
}
const media = (id, url) => ({ id, url, type: 'image', alt: '=not a formula' });
test('database stores section order, media and per-section display options', async () => {
  const client = fake(); const repo = new SheetsInvitationRepository(client);
  assert.equal(await repo.getPublished(), null);
  const data = { updatedAt: '2026-11-29T00:00:00Z', sections: [{ id: 'a', component: 'invitation', displayMode: 'text', media: [media('one', 'https://example.com/1'), media('two', 'https://example.com/2')] }, { id: 'b', component: 'photo-book', displayMode: 'thumbnail', media: [] }] };
  await repo.publish(data); assert.deepEqual(await repo.getPublished(), data);
  assert.equal(client.rows()[0][4], ''); assert.equal(client.rows()[1][9], '=not a formula');
  assert.deepEqual(client.options()[1], ['', 'a', 'display_mode', 'text']);
  const changed = { ...data, sections: [{ ...data.sections[1], displayMode: 'gallery' }, { ...data.sections[0], media: [data.sections[0].media[1]] }] };
  await repo.publish(changed); assert.deepEqual(await repo.getPublished(), changed);
  assert.deepEqual(client.rows()[2].slice(5), ['', '', '', '', '', '']);
});
test('legacy sheets without display options retain default behavior', async () => {
  const base = fake(); const repo = new SheetsInvitationRepository(base);
  const data = { updatedAt: 'x', sections: [{ id: 'a', component: 'cover', media: [] }] };
  await repo.publish(data);
  const legacy = fake(base.rows(), []);
  assert.deepEqual(await new SheetsInvitationRepository(legacy).getPublished(), data);
});
test('rejects occupied foreign data and separator columns without overwriting', async () => {
  for (const client of [fake([['other data']]), fake([], [['', 'other']]), fake([], [['occupied']]), fake([], [['', '', '', '', 'occupied']])]) {
    await assert.rejects(new SheetsInvitationRepository(client).publish({ updatedAt: 'x', sections: [{ id: 'a', component: 'cover', media: [] }] }));
  }
});
