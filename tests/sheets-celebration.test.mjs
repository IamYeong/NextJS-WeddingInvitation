import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SheetsCelebrationRepository } from '../server/data/google/celebration/repository/SheetsCelebrationRepository.ts';
import { parseCelebrationBatch } from '../server/domain/celebration/celebration.ts';

const id = '57f2fdbf-ce31-4aae-b015-3f330b4b1331';
function fake(initial = []) {
  let rows = initial;
  return {
    getValues: async range => { assert.equal(range, 'L:P'); return rows; },
    updateValues: async (range, values, mode) => { assert.equal(range, 'M1:O1'); assert.equal(mode, 'RAW'); rows[0] = ['', ...values[0]]; },
    appendValues: async (range, values, options) => { assert.equal(range, 'M1:O'); assert.deepEqual(options, { inputOption: 'RAW', insertDataOption: 'OVERWRITE' }); rows.push(['', ...values[0]]); },
    rows: () => rows,
  };
}
test('batched hearts are counted once when an acknowledged request is retried', async () => {
  const client = fake(); const repository = new SheetsCelebrationRepository(client);
  assert.equal(await repository.total(), 0);
  assert.equal(await repository.record({ id, count: 3 }), 3);
  assert.equal(await repository.record({ id, count: 3 }), 3);
  assert.equal(client.rows().length, 2);
  client.rows().push(['', id, '3', new Date().toISOString()]);
  assert.equal(await repository.total(), 3);
  await assert.rejects(repository.record({ id, count: 4 }));
});
test('foreign cells, mismatched headers and disconnected rows fail without writing', async () => {
  for (const rows of [[['occupied']], [['', 'other']], [['', 'batch_id', 'heart_count', 'created_at'], [], ['', id, '2', 'time']], [['', '', '', '', 'occupied']]]) {
    const client = fake(rows); const before = structuredClone(rows);
    await assert.rejects(new SheetsCelebrationRepository(client).record({ id, count: 1 }));
    assert.deepEqual(client.rows(), before);
  }
});
test('request batch validates UUID and bounds', () => {
  assert.deepEqual(parseCelebrationBatch({ id, count: 20 }), { id, count: 20 });
  for (const payload of [{ id: '=formula', count: 1 }, { id, count: 0 }, { id, count: 21 }, { id, count: 1.5 }]) assert.equal(parseCelebrationBatch(payload), null);
});
