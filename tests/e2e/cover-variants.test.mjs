import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { chromium, webkit, firefox } from 'playwright';

test('comparison routes show the same envelope and return on reverse scroll', { timeout: 90000 }, async () => {
  const listener = createServer(); await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port; await new Promise(resolve => listener.close(resolve));
  const root = `http://127.0.0.1:${port}`; const dir = await mkdtemp(join(tmpdir(), 'cover-variants-'));
  const dbPath = join(dir, 'test.sqlite'); const db = new DatabaseSync(dbPath);
  db.exec('CREATE TABLE invitation (id INTEGER PRIMARY KEY, value TEXT NOT NULL)');
  db.prepare('INSERT INTO invitation VALUES (1, ?)').run(JSON.stringify({ sections: [{ id: 'cover', component: 'cover', media: [] }], updatedAt: '' })); db.close();
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], { env: { ...process.env, INVITATION_STORAGE: 'sqlite', INVITATION_SQLITE_PATH: dbPath, GOOGLE_SHEETS_ID: '', GOOLGE_SERVICE_ACCOUNT_KEY_JSON: '' }, stdio: 'ignore' });
  try {
    for (let i = 0; ; i++) { if (i === 100 || server.exitCode !== null) throw Error('server failed'); try { if ((await fetch(root)).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
    for (const [name, engine] of [['chromium', chromium], ['webkit', webkit], ['firefox', firefox]]) {
      const browser = await engine.launch(name === 'chromium' && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {});
      try {
        for (const variant of ['v1', 'v2', 'v3', 'v4']) {
          const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...(name === 'firefox' ? {} : { isMobile: true, hasTouch: true }) });
          await page.emulateMedia({ reducedMotion: 'reduce' });
          await page.route('**/*', route => new URL(route.request().url()).origin === root ? route.continue() : route.abort());
          await page.goto(`${root}/${variant}`, { waitUntil: 'domcontentloaded' });
          const button = page.getByRole('button', { name: '불러온 내용 보기' });
          await Promise.race([button.waitFor({ state: 'visible' }), page.locator('[class*=InvitationLoading_overlay]').waitFor({ state: 'detached' })]);
          if (await button.isVisible()) await button.click();
          await page.locator('[class*=InvitationLoading_overlay]').waitFor({ state: 'detached' });
          await page.evaluate(() => { const extra = document.createElement('div'); extra.style.height = '3000px'; document.body.append(extra); window.scrollTo(0, 0); });
          const shape = page.locator('[data-variant="v4"] > div');
          const positions = [];
          for (const scroll of [0, 100, 200, 650, 200, 0]) {
            await page.evaluate(y => window.scrollTo(0, y), scroll);
            await page.waitForTimeout(150);
            positions.push(await shape.evaluate(node => node.getBoundingClientRect().top));
            if (process.env.COVER_CAPTURE_DIR && name === "webkit" && scroll === 200 && positions.length === 3) await page.screenshot({ path: `${process.env.COVER_CAPTURE_DIR}/${variant}.png` });
          }
          assert.ok(Math.abs(positions[0] - 207.5) < 3, `${name}/${variant} initial ${positions}`);
          assert.ok(Math.abs(positions[1] - 367.5) < 4 && Math.abs(positions[2] - 527.5) < 4, `${name}/${variant} downward ${positions}`);
          assert.ok(Math.abs(positions[4] - positions[2]) < 4 && Math.abs(positions[5] - positions[0]) < 3, `${name}/${variant} reverse ${positions}`);
          await page.setViewportSize({ width: 390, height: 700 });
          await page.evaluate(() => window.scrollTo(0, 100));
          await page.waitForTimeout(150);
          assert.ok(Math.abs(await shape.evaluate(node => node.getBoundingClientRect().top) - 367.5) < 4, `${name}/${variant} after viewport resize`);
          await page.close();
        }
      } finally { await browser.close(); }
    }
  } finally { if (server.exitCode === null) { server.kill('SIGTERM'); await new Promise(resolve => server.once('exit', resolve)); } await rm(dir, { recursive: true, force: true }); }
});
