import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { chromium } from 'playwright';

test('guestbook keeps messages available when the login lookup fails', { timeout: 60000 }, async () => {
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const temp = await mkdtemp(join(tmpdir(), 'guestbook-resilience-'));
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env: { ...process.env, INVITATION_STORAGE: 'sqlite', INVITATION_SQLITE_PATH: join(temp, 'invitation.sqlite'), GOOGLE_SHEETS_ID: '', GOOLGE_SERVICE_ACCOUNT_KEY_JSON: '' },
    stdio: 'ignore',
  });
  let browser;
  try {
    for (let attempt = 0; ; attempt++) {
      if (attempt === 100 || server.exitCode !== null) throw new Error('Next server did not start');
      try { if ((await fetch(origin)).ok) break; } catch { /* Starting. */ }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.route('**/api/trpc/**', route => {
      const names = new URL(route.request().url()).pathname.split('/api/trpc/')[1].split(',');
      const result = names.map(name => name.endsWith('.list')
        ? { result: { data: { comments: [{ id: '1', authorNickname: '하객', content: '축하합니다', createdAt: '' }] } } }
        : { error: { message: 'unavailable', code: -32603, data: { code: 'INTERNAL_SERVER_ERROR', httpStatus: 500 } } });
      return route.fulfill({ status: 207, json: result });
    });
    await page.goto(origin, { waitUntil: 'load' });
    await page.getByRole('button', { name: '불러온 내용 보기' }).click();
    await page.getByText('축하합니다', { exact: true }).waitFor();
    await page.getByRole('button', { name: '축하 메시지 남기기' }).click();
    assert.equal(await page.getByText('로그인 상태를 확인하지 못했어요. 새로고침 후 다시 시도해주세요.').isVisible(), true);
    assert.equal(await page.getByText('축하합니다', { exact: true }).isVisible(), true);
  } finally {
    if (browser) await browser.close();
    if (server.exitCode === null) {
      server.kill('SIGTERM');
      await new Promise(resolve => server.once('exit', resolve));
    }
    await rm(temp, { recursive: true, force: true });
  }
});
