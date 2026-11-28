import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SqliteInvitationRepository } from '../server/data/local/invitation/repository/SqliteInvitationRepository.ts';
import { createPublishInvitation } from '../server/domain/invitation/usecase/publishInvitation.ts';

test('publishing persists ordered sections and replaces the previous version', async () => {
  const repository = new SqliteInvitationRepository(':memory:');
  const publish = createPublishInvitation(repository);
  assert.equal(await repository.getPublished(), null);
  await publish([{ id: 'a', component: 'cover', media: [] }, { id: 'b', component: 'calendar', media: [] }]);
  await publish([{ id: 'b', component: 'calendar', media: [] }, { id: 'a', component: 'cover', media: [] }]);
  assert.deepEqual((await repository.getPublished()).sections.map(section => section.id), ['b', 'a']);
});

test('invalid or duplicate sections are rejected before storage', async () => {
  const repository = new SqliteInvitationRepository(':memory:');
  const publish = createPublishInvitation(repository);
  await assert.rejects(publish([{ id: 'x', component: 'cover', media: [] }, { id: 'x', component: 'cover', media: [] }]));
  assert.equal(await repository.getPublished(), null);
});
