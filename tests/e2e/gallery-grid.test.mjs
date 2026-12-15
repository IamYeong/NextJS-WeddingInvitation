import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHmac, hkdfSync } from 'node:crypto';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import { chromium, webkit } from 'playwright';

const clientSecret = 'gallery-fixture-secret';
const sessionSecret = Buffer.from(hkdfSync('sha256', clientSecret, 'wedding-invitation', 'admin-session-v1', 32)).toString('hex');
const email = 'fixture@example.test';
const cookie = () => {
  const payload = Buffer.from(JSON.stringify({ subject: 'fixture', email, expiresAt: Date.now() + 3600000 })).toString('base64url');
  return `${payload}.${createHmac('sha256', sessionSecret).update(payload).digest('base64url')}`;
};

test('gallery settings persist and all items remain reachable across pages', { timeout: 60000 }, async () => {
  const temp = await mkdtemp(join(tmpdir(), 'wedding-gallery-'));
  const portServer = createServer(); await new Promise(resolve => portServer.listen(0, '127.0.0.1', resolve));
  const port = portServer.address().port; await new Promise(resolve => portServer.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const databasePath = join(temp, 'invitation.sqlite');
  const database = new DatabaseSync(databasePath);
  database.exec('CREATE TABLE invitation (id INTEGER PRIMARY KEY, value TEXT NOT NULL)');
  const media = Array.from({ length: 35 }, (_, i) => ({ id: `photo-${i + 1}`, url: `https://images.example.test/${i + 1}.png`, type: 'image', alt: `사진 ${i + 1}` }));
  database.prepare('INSERT INTO invitation VALUES (1, ?)').run(JSON.stringify({ sections: [{ id: 'album', component: 'photo-book', media }], updatedAt: '' }));
  database.close();
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env: { ...process.env, INVITATION_STORAGE: 'sqlite', INVITATION_SQLITE_PATH: databasePath, GOOGLE_SHEETS_ID: '', GOOLGE_SERVICE_ACCOUNT_KEY_JSON: '', ADMIN_GOOGLE_EMAIL: email, ADMIN_OAUTH_ORIGIN: origin, GOOGLE_CLIENT_ID: 'fixture', GOOGLE_CLIENT_SECRET: clientSecret }, stdio: 'ignore',
  });
  let browser;
  try {
    for (let i = 0; ; i++) { if (i >= 100 || server.exitCode !== null) throw Error('server failed'); try { if ((await fetch(origin)).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    const engine = process.env.GALLERY_BROWSER === 'webkit' ? webkit : chromium;
    browser = await engine.launch({ ...(engine === chromium && executablePath ? { executablePath } : {}), headless: true });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const image = await readFile('app/assets/papillon/gallery-01.webp');
    const font = await readFile('node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf');
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'images.example.test') return route.fulfill({ contentType: 'image/webp', body: image });
      if (url.hostname === 'mcard.roarc.kr' && url.pathname.includes('/fonts/')) return route.fulfill({ contentType: 'font/ttf', body: font });
      return url.origin === origin ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    await page.goto(origin);
    await page.getByRole('button', { name: '사진 6 크게 보기', exact: true }).waitFor();
    assert.equal(await page.locator('[class*=PhotoBook_grid] button').count(), 6);
    await page.getByRole('button', { name: '사진 2페이지' }).click();
    await page.getByRole('button', { name: '사진 12 크게 보기', exact: true }).waitFor();
    await page.getByRole('button', { name: '사진 6페이지' }).click();
    await page.getByRole('button', { name: '사진 35 크게 보기', exact: true }).click();
    assert.equal(await page.getByText('35 / 35').isVisible(), true);
    await page.getByRole('button', { name: '사진 닫기' }).click();
    await context.addCookies([{ name: 'admin_session', value: cookie(), url: origin }]);
    await page.goto(`${origin}/admin`);
    await page.getByLabel('갤러리 행 수').selectOption('3');
    await page.getByLabel('갤러리 열 수').selectOption('3');
    await page.getByRole('button', { name: '적용', exact: true }).click();
    await page.getByText('청첩장에 적용했습니다.').waitFor();
    await page.reload();
    assert.equal(await page.getByLabel('갤러리 행 수').inputValue(), '3');
    assert.equal(await page.getByLabel('갤러리 열 수').inputValue(), '3');
    assert.deepEqual((await (await page.request.get(`${origin}/api/admin/layout`)).json()).sections[0].galleryLayout, { rows: 3, columns: 3 });
    await page.goto(origin);
    await page.getByRole('button', { name: '사진 9 크게 보기', exact: true }).waitFor();
    assert.equal(await page.locator('[class*=PhotoBook_grid] button').count(), 9);
    if (process.env.GALLERY_SCREENSHOT) await page.locator('[class*=PhotoBook_book]').screenshot({ path: process.env.GALLERY_SCREENSHOT });
    assert.equal(await page.locator('[class*=PhotoBook_grid]').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 3);
    await page.getByRole('button', { name: '사진 4페이지' }).click();
    assert.equal(await page.locator('[class*=PhotoBook_grid] button').count(), 8);
    await page.getByRole('button', { name: '사진 35 크게 보기', exact: true }).click();
    assert.equal(await page.getByText('35 / 35').isVisible(), true);
    let listCalls = 0;
    const item = (id, name) => ({ id, name, url: `/api/admin/media/${id}/thumbnail`, alt: name, type: 'image', thumbnailUrl: null });
    await context.route('**/api/admin/media?*', route => { listCalls++; return route.fulfill({ json: { items: [item('second', '두 번째 Drive 사진')], nextCursor: null } }); });
    await context.route('**/api/admin/media', route => { listCalls++; return route.fulfill({ json: { items: [item('first', '첫 Drive 사진')], nextCursor: 'next' } }); });
    await page.goto(`${origin}/admin`);
    await page.getByRole('button', { name: 'Drive 사진·영상 추가' }).click();
    await page.getByRole('button', { name: /첫 Drive 사진/ }).waitFor();
    assert.equal(listCalls, 1);
    await page.getByRole('button', { name: '더 보기' }).click();
    await page.getByRole('button', { name: /두 번째 Drive 사진/ }).waitFor();
    assert.equal(listCalls, 2);
    await page.getByRole('region', { name: 'Drive 미디어 선택' }).getByRole('button', { name: '닫기' }).click();
    await page.getByRole('button', { name: 'Drive 사진·영상 추가' }).click();
    await page.getByRole('button', { name: /두 번째 Drive 사진/ }).waitFor();
    assert.equal(listCalls, 2, 'reopening the picker uses the cached list');
    await page.reload();
    await page.getByRole('button', { name: 'Drive 사진·영상 추가' }).click();
    await page.getByRole('button', { name: /두 번째 Drive 사진/ }).waitFor();
    assert.equal(listCalls, 2, 'refreshing the admin page uses both cached pages');
    await page.getByRole('button', { name: '목록 새로고침' }).click();
    await page.getByRole('button', { name: '더 보기' }).waitFor();
    assert.equal(listCalls, 3, 'manual refresh requests a new first page');
    assert.equal(await page.getByRole('button', { name: /두 번째 Drive 사진/ }).count(), 0);
    await page.getByRole('button', { name: '로그아웃' }).click();
    assert.equal(await page.evaluate(() => sessionStorage.getItem('wedding-admin-drive-library-v1')), null);
    await context.close();
  } finally { await browser?.close(); server.kill(); await rm(temp, { recursive: true, force: true }); }
});
