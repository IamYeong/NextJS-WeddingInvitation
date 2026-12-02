import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correctedFamilyAccountName } from '../server/domain/family-accounts/entity/FamilyAccount.ts';

test('corrects the documented groom spelling without changing other account holders', () => {
  assert.equal(correctedFamilyAccountName('groom', '김광영'), '김진영');
  assert.equal(correctedFamilyAccountName('groom', '진영'), '진영');
  assert.equal(correctedFamilyAccountName('bride', '김광영'), '김광영');
});
