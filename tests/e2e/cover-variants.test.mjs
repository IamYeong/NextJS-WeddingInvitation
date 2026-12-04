import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { chromium, webkit, firefox } from 'playwright';

test('handwriting comparisons open independently and can be replayed', { timeout: 180000 }, async () => {
  const listener = createServer(); await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
  const port = listener.address().port; await new Promise(resolve => listener.close(resolve));
  const root = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], { env: { ...process.env, GOOGLE_SHEETS_ID: '', GOOLGE_SERVICE_ACCOUNT_KEY_JSON: '' }, stdio: 'ignore' });
  try {
    for (let i = 0; ; i++) { if (i === 100 || server.exitCode !== null) throw Error('server failed'); try { if ((await fetch(root + '/v1')).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
    for (const [name, engine] of [['chromium', chromium], ['webkit', webkit], ['firefox', firefox]]) {
      const browser = await engine.launch(name === 'chromium' && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {});
      try {
        for (const variant of ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'v11', 'v12', 'v13', 'v14', 'v15', 'v16', 'v17', 'v18', 'v19', 'v20', 'v21', 'v22', 'v23', 'v24', 'v25', 'v26', 'v27', 'v28', 'v29', 'v30', 'v31', 'v32', 'v33', 'v34', 'v35', 'v36', 'v37', 'v38', 'v39', 'v40', 'v41', 'v42']) {
          const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...(name === 'firefox' ? {} : { isMobile: true, hasTouch: true }) });
          const requests = []; const errors = [];
          page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) requests.push(request.url()); });
          page.on('pageerror', error => errors.push(error.message));
          await page.route('**/*', route => new URL(route.request().url()).origin === root ? route.continue() : route.abort());
          const response = await page.goto(`${root}/${variant}`, { waitUntil: 'domcontentloaded' });
          assert.equal(response.status(), 200, `${name}/${variant} opens`);
          const canvas = page.locator('canvas[class*=InvitationLoading_writing]');
          await canvas.waitFor({ state: 'visible' });
          const first = await canvas.evaluate(node => node.toDataURL());
          await page.waitForTimeout(400);
          assert.notEqual(await canvas.evaluate(node => node.toDataURL()), first, `${name}/${variant} writing progresses`);
          await page.getByRole('button', { name: '다시 보기' }).click();
          await canvas.waitFor({ state: 'visible' });
          assert.equal(await page.getByRole('link', { name: '청첩장 보기' }).getAttribute('href'), '/');
          assert.deepEqual(requests, [], `${name}/${variant} has no API dependency`);
          assert.deepEqual(errors, [], `${name}/${variant} has no browser error`);
          await page.close();
        }
      } finally { await browser.close(); }
    }
  } finally { if (server.exitCode === null) { server.kill('SIGTERM'); await new Promise(resolve => server.once('exit', resolve)); } }
});
