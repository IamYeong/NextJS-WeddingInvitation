import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { chromium } from 'playwright';

test('missing administrator settings show a recovery page instead of raw JSON', { timeout: 60000 }, async () => {
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const temp = await mkdtemp(join(tmpdir(), 'wedding-admin-feedback-'));
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env: { ...process.env, INVITATION_STORAGE: 'sqlite', INVITATION_SQLITE_PATH: join(temp, 'invitation.sqlite'), GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', ADMIN_GOOGLE_EMAIL: '', ADMIN_OAUTH_ORIGIN: '' }, stdio: 'ignore',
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
    const page = await browser.newPage();
    await page.goto(`${origin}/admin`);
    await page.getByRole('link', { name: 'Google 로그인 다시 시도' }).click();
    assert.equal(new URL(page.url()).searchParams.get('auth'), 'config');
    assert.equal(await page.getByRole('alert').getByText('관리자 로그인 설정을 확인해 주세요.').isVisible(), true);
    for (const name of ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'ADMIN_GOOGLE_EMAIL']) assert.equal(await page.getByText(name, { exact: false }).count(), 1);
    assert.equal(await page.getByText('관리자 로그인 주소 설정을 확인해 주세요.').isVisible(), true);
    assert.equal(await page.getByRole('link', { name: 'Google 로그인 다시 시도' }).isVisible(), true);
    await page.goto(`${origin}/admin?auth=denied`);
    assert.equal(await page.getByText('로그인하지 못했습니다.', { exact: false }).isVisible(), true);
  } finally {
    if (browser) await browser.close();
    if (server.exitCode === null) { server.kill('SIGTERM'); await new Promise(resolve => server.once('exit', resolve)); }
    await rm(temp, { recursive: true, force: true });
  }
});

test('production ignores the old origin setting and uses the Vercel project domain', { timeout: 60000 }, async () => {
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const temp = await mkdtemp(join(tmpdir(), 'wedding-admin-origin-'));
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env: { ...process.env, INVITATION_STORAGE: 'sqlite', INVITATION_SQLITE_PATH: join(temp, 'invitation.sqlite'), GOOGLE_CLIENT_ID: 'fixture', GOOGLE_CLIENT_SECRET: 'fixture-long-client-secret', ADMIN_GOOGLE_EMAIL: 'admin@example.test', ADMIN_OAUTH_ORIGIN: 'invalid', VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'example.test' }, stdio: 'ignore',
  });
  try {
    for (let attempt = 0; ; attempt++) {
      if (attempt === 100 || server.exitCode !== null) throw new Error('Next server did not start');
      try { if ((await fetch(origin)).ok) break; } catch { /* Starting. */ }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const response = await fetch(`${origin}/api/admin/auth/login`, { redirect: 'manual' });
    assert.equal(response.headers.get('location'), 'https://example.test/api/admin/auth/login');
    assert.equal(response.headers.get('set-cookie'), null);
    const expired = await fetch(`${origin}/api/admin/auth/callback?state=bad&code=bad`, { redirect: 'manual' });
    assert.equal(expired.headers.get('location'), 'https://example.test/admin?auth=expired');
  } finally {
    if (server.exitCode === null) { server.kill('SIGTERM'); await new Promise(resolve => server.once('exit', resolve)); }
    await rm(temp, { recursive: true, force: true });
  }
});
