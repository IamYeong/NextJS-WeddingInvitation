import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright';
import sharp from 'sharp';

const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a6qQAAAAASUVORK5CYII=', 'base64');

test('invitation remains hidden until the photo and initial component data finish', { timeout: 60000 }, async () => {
  const listener = createServer();
  await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const temp = await mkdtemp(join(tmpdir(), 'invitation-loading-'));
  const dbPath = join(temp, 'test.sqlite');
  const db = new DatabaseSync(dbPath);
  db.exec('CREATE TABLE invitation (id INTEGER PRIMARY KEY, value TEXT NOT NULL)');
  db.prepare('INSERT INTO invitation VALUES (1, ?)').run(JSON.stringify({ sections: [
    { id: 'cover', component: 'cover', media: [{ id: 'photo', url: 'https://images.example.test/photo.png', alt: '테스트 사진', type: 'image' }] },
    { id: 'guestbook', component: 'guestbook', media: [] },
  ], updatedAt: '' }));
  db.close();
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], { env: { ...process.env, INVITATION_STORAGE: 'sqlite', INVITATION_SQLITE_PATH: dbPath, GOOGLE_SHEETS_ID: '', GOOLGE_SERVICE_ACCOUNT_KEY_JSON: '' }, stdio: 'ignore' });
  let browser;
  try {
    for (let i = 0; ; i++) { if (i === 100 || server.exitCode !== null) throw Error('server failed'); try { if ((await fetch(origin)).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const font = await readFile('node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf');
    let releasePhoto, releaseData;
    const photoReady = new Promise(resolve => { releasePhoto = resolve; });
    const dataReady = new Promise(resolve => { releaseData = resolve; });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'images.example.test') { await photoReady; return route.fulfill({ status: 200, contentType: 'image/png', body: pixel }); }
      if (url.hostname === 'mcard.roarc.kr' && url.pathname.includes('/fonts/')) return route.fulfill({ status: 200, contentType: 'font/ttf', body: font });
      if (url.origin === origin && url.pathname.startsWith('/api/trpc/')) {
        await dataReady;
        const names = url.pathname.split('/api/trpc/')[1].split(',');
        return route.fulfill({ json: names.map(name => ({ result: { data: name.endsWith('.list') ? { comments: [] } : { guest: null } } })) });
      }
      return url.origin === origin ? route.continue() : route.abort();
    });
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.getByRole('img', { name: 'Wedding Day' }).isVisible(), true);
    assert.equal(await page.getByText('청첩장을 준비하고 있어요.').count(), 0);
    assert.equal(await page.locator('main').getAttribute('aria-hidden'), null);
    assert.equal(await page.locator('[class*=InvitationLoading_hidden]').count(), 1);
    const inkPixels = async () => {
      const screenshot = await page.screenshot();
      const { data, info } = await sharp(screenshot).extract({ left: 30, top: 350, width: 330, height: 145 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let dark = 0;
      for (let i = 0; i < data.length; i += info.channels) if (data[i] < 110 && data[i + 1] < 110 && data[i + 2] < 110) dark++;
      return dark;
    };
    await page.waitForTimeout(500);
    const firstInk = await inkPixels();
    await page.waitForTimeout(2600);
    const laterInk = await inkPixels();
    assert.ok(firstInk > 0 && laterInk > firstInk * 1.5, `writing should grow by strokes: ${firstInk} -> ${laterInk}`);
    releaseData();
    await page.waitForTimeout(250);
    assert.equal(await page.getByRole('img', { name: 'Wedding Day' }).isVisible(), true);
    // If loading finishes while the previous loop is being erased, complete a new drawing first.
    const animationCount = await page.getByRole('img', { name: 'Wedding Day' }).evaluate(svg => {
      const animations = svg.getAnimations({ subtree: true });
      animations.forEach(animation => { animation.currentTime = 6305; });
      return animations.length;
    });
    assert.ok(animationCount > 0);
    releasePhoto();
    await page.waitForTimeout(150);
    assert.equal(await page.getByRole('img', { name: 'Wedding Day' }).isVisible(), true);
    await page.locator('[class*=InvitationLoading_overlay]').waitFor({ state: 'detached', timeout: 10000 });
    assert.equal(await page.locator('img[alt="테스트 사진"]').isVisible(), true);
  } finally {
    if (browser) await browser.close();
    if (server.exitCode === null) { server.kill('SIGTERM'); await new Promise(resolve => server.once('exit', resolve)); }
    await rm(temp, { recursive: true, force: true });
  }
});
