import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accountNumberForCopy } from '../server/domain/family-accounts/entity/accountNumber.ts';
import { FamilyAccountRepositoryImpl } from '../server/data/google/family-accounts/repository/FamilyAccountRepositoryImpl.ts';

test('copies only a single account number from an existing combined bank and account value', () => {
  assert.equal(accountNumberForCopy('국민은행 123-456-789012'), '123-456-789012');
  assert.equal(accountNumberForCopy('카카오뱅크 3333 12 3456789'), '3333 12 3456789');
  assert.equal(accountNumberForCopy('정보 없음'), null);
  assert.equal(accountNumberForCopy('123-456-789 / 456-123-789'), null);
});

test('changes only the intended account cell and refuses stale changes', async () => {
  const rows = [['신부 어머니', '은행 111-222-333'], ['신부 아버지', '은행 444-555-666'], ['신랑 어머니', ''], ['신랑 아버지', ''], ['신부', ''], ['신랑', '은행 777-888-999']];
  const writes = [];
  const client = { getValues: async () => rows, updateValues: async (...args) => writes.push(args) };
  const repository = new FamilyAccountRepositoryImpl(client);
  await repository.updateAccountNumber('groom', '은행 777-888-999', '은행 999-888-777');
  assert.deepEqual(writes, [['C6', [['은행 999-888-777']], 'RAW']]);
  await assert.rejects(repository.updateAccountNumber('groom', '오래된 값', '다른 값'), /변경되었습니다/);
  assert.equal(writes.length, 1);
});
