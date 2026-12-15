import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHmac, createHash, hkdfSync } from 'node:crypto';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { chromium } from 'playwright';

const testClientSecret = 'fixture-only-google-client-secret';
const testSecret = Buffer.from(hkdfSync('sha256', testClientSecret, 'wedding-invitation', 'admin-session-v1', 32)).toString('hex');
const testEmail = 'fixture@example.test';
const assets = {
  'invite-handwriting.webp': '666e2c7fffce936bfc0875f566aa6898e32c28fa3b750852666a6f83ce0e6e58',
  'groom-letter.webp': '47ea1680aa67a00e2b110c183c07138f587513b1aecc119f7eeed06c1b2b5820',
  'bride-letter.webp': '96a8a1b313e77fac314c7d38d46a89afffd711a5580708cb52ed88505e89958b',
  'envelope.svg': 'fa417b315720530b5be7e49ae61d702e9a367efc8eaefdf1ef349f6c8c3d4375',
};

async function freePort() {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
async function waitForServer(url, child) {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error(`Next exited with ${child.exitCode}`);
    try { if ((await fetch(url)).ok) return; } catch { /* Starting. */ }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Next server did not start');
}
function sessionCookie() {
  const payload = Buffer.from(JSON.stringify({ subject: 'fixture', email: testEmail, expiresAt: Date.now() + 3600000 })).toString('base64url');
  return `${payload}.${createHmac('sha256', testSecret).update(payload).digest('base64url')}`;
}

test('Papillon assets, interactions and isolated administrator workflow', { timeout: 90000 }, async () => {
  for (const [file, hash] of Object.entries(assets)) {
    const bytes = await readFile(join('app/assets/papillon', file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, file);
  }
  const temp = await mkdtemp(join(tmpdir(), 'wedding-papillon-e2e-'));
  const port = await freePort(); const origin = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env: { ...process.env, INVITATION_STORAGE: 'sqlite', INVITATION_SQLITE_PATH: join(temp, 'invitation.sqlite'), GOOGLE_SHEETS_ID: '', GOOLGE_SERVICE_ACCOUNT_KEY_JSON: '', ADMIN_GOOGLE_EMAIL: testEmail, ADMIN_OAUTH_ORIGIN: origin, GOOGLE_CLIENT_ID: 'fixture', GOOGLE_CLIENT_SECRET: testClientSecret },
    stdio: 'ignore',
  });
  let browser;
  try {
    await waitForServer(origin, server);
    const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR' });
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === origin ? route.continue() : route.abort();
    });
    let accountValue = '예시은행 000-000';
    await context.route('**/api/family-accounts', route => route.fulfill({ json: { accounts: [{ role: 'groom', name: '테스트', accountNumber: accountValue, phone: '010-1234-5678' }] } }));
    await context.route('**/api/admin/accounts', route => {
      const data = route.request().postDataJSON();
      if (data.previous !== accountValue) return route.fulfill({ status: 409, json: { message: '계좌 정보가 변경되었습니다.' } });
      accountValue = data.value;
      return route.fulfill({ json: { accountNumber: accountValue } });
    });
    await context.route('**/api/trpc/**', route => {
      const names = new URL(route.request().url()).pathname.split('/api/trpc/')[1].split(',');
      const result = names.map(name => ({ result: { data: name.endsWith('.list') ? { comments: Array.from({ length: 6 }, (_, i) => ({ id: String(i), authorNickname: `테스트 ${i}`, content: `축하합니다 ${i}`, createdAt: '' })) } : { guest: null } } }));
      return route.fulfill({ json: result });
    });
    await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.__copiedAddress = value; } }, configurable: true }));
    await context.addInitScript(() => {
      // Count actual painted particles in the main thread in order to verify overlap.
      window.Worker = undefined;
      window.__confettiPaints = 0;
      const fill = CanvasRenderingContext2D.prototype.fill;
      CanvasRenderingContext2D.prototype.fill = function (...args) { window.__confettiPaints++; return fill.apply(this, args); };
    });
    const page = await context.newPage();
    await page.goto(origin, { waitUntil: 'load' });
    await page.getByRole('button', { name: '불러온 내용 보기' }).click();
    await page.waitForTimeout(500);
    for (const img of await page.locator('img[alt*="손글씨"]').all()) {
      await img.scrollIntoViewIfNeeded();
      await img.evaluate(async node => { await node.decode(); if (!node.naturalWidth) throw new Error('Handwriting image did not load'); });
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    const envelope = page.locator('[class*=Cover_envelopeViewport]');
    await page.waitForFunction(() => { const e = document.querySelector('[class*=Cover_envelopeViewport]'); return e && getComputedStyle(e).visibility === 'visible'; });
    for (const viewport of [{ width: 320, height: 2000 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(viewport);
      await page.evaluate(() => scrollTo(0, 0));
      const coverage = await envelope.evaluate(e => {
        const shape = e.firstElementChild;
        const box = shape.getBoundingClientRect();
        return { bottom: box.bottom, top: box.top, height: box.height, width: box.width };
      });
      assert.ok(coverage.top < viewport.height && coverage.bottom >= viewport.height, `envelope should reach bottom at ${viewport.width}x${viewport.height}`);
      assert.ok(Math.abs(coverage.height / coverage.width - 3200 / 418) < 0.01, 'envelope uses the extended asset aspect ratio');
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(100);
    assert.equal(await envelope.evaluate(e => getComputedStyle(e).overflow), 'visible', 'the extended envelope is not clipped by its positioning container');
    await page.evaluate(() => scrollTo(0, 200));
    await page.waitForFunction(() => {
      const shape = document.querySelector('[class*=Cover_envelopeViewport]')?.firstElementChild;
      return shape && Math.abs(shape.getBoundingClientRect().top - 527.47) < 2;
    });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForFunction(() => Math.abs(document.querySelector('[class*=Cover_envelopeViewport]').getBoundingClientRect().top) < 1);
    await page.evaluate(() => scrollTo(0, 200));
    await page.waitForFunction(() => document.querySelector('[class*=Cover_envelopeViewport]').getBoundingClientRect().top > 300);
    await page.getByRole('button', { name: '축하 연락하기', exact: true }).click();
    assert.equal(await page.getByRole('link', { name: '테스트 전화하기' }).getAttribute('href'), 'tel:01012345678');
    await page.keyboard.press('Escape');
    const textButtons = page.getByRole('button', { name: '텍스트', exact: true });
    const handwritingButtons = page.getByRole('button', { name: '손글씨', exact: true });
    assert.equal(await textButtons.count(), 2);
    assert.equal(await handwritingButtons.count(), 2);
    await textButtons.first().click();
    assert.deepEqual(await textButtons.evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-pressed'))), ['true', 'true']);
    assert.equal(await page.locator('img[alt*="손글씨"]').count(), 0);
    await handwritingButtons.last().click();
    assert.deepEqual(await handwritingButtons.evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-pressed'))), ['true', 'true']);
    assert.equal(await page.locator('img[alt*="손글씨"]').count(), 3);
    assert.equal(await page.locator('[class*=Calendar_calendar]').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(53, 53, 53)');
    assert.equal(await page.getByRole('button', { name: '썸네일', exact: true }).count(), 0);
    await page.getByRole('button', { name: '웨딩 사진 1 크게 보기', exact: true }).click();
    assert.equal(await page.locator('dialog[open]').count(), 1);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog[open]').count(), 0);
    await page.getByRole('button', { name: '예식장 주소 복사' }).click();
    assert.equal(await page.evaluate(() => window.__copiedAddress), '서울특별시 송파구 송파대로 155');
    await page.getByRole('button', { name: '방명록 2페이지' }).click();
    assert.equal(await page.locator('[class*=Guestbook_card]').count(), 1);
    await page.getByRole('button', { name: '축하 메시지 남기기' }).click();
    assert.equal(await page.getByText('메시지를 남기려면 로그인해주세요.').isVisible(), true);
    await page.getByText('신랑측 계좌번호').click();
    assert.equal(await page.getByRole('button', { name: '테스트 계좌 복사' }).isVisible(), true);
    assert.equal(await page.getByText('예시은행 000-000').isVisible(), true);
    await page.getByRole('button', { name: '테스트 계좌 복사' }).click();
    assert.equal(await page.evaluate(() => window.__copiedAddress), '000-000');
    const heart = page.getByRole('button', { name: '하트 눌러 축하하기' });
    await heart.click();
    await page.waitForFunction(() => document.querySelector('body > canvas'));
    await page.evaluate(() => { window.__firstConfettiCanvas = document.querySelector('body > canvas'); });
    await heart.click();
    assert.equal(await page.evaluate(() => document.querySelector('body > canvas') === window.__firstConfettiCanvas), true);
    const paintCount = await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(resolve));
      window.__confettiPaints = 0;
      await new Promise(resolve => requestAnimationFrame(resolve));
      return window.__confettiPaints;
    });
    assert.ok(paintCount >= 150, `both 80-particle bursts should coexist, painted ${paintCount}`);
    assert.equal(await heart.innerText(), '2');
    await page.reload({ waitUntil: 'load' });
    await page.getByRole('button', { name: '불러온 내용 보기' }).click();
    await page.waitForFunction(() => document.querySelector('[aria-label="하트 눌러 축하하기"]')?.textContent.trim() === '2');
    assert.equal(await heart.innerText(), '2');

    await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }));
    await page.getByRole('button', { name: '청첩장 공유하기', exact: true }).click();
    assert.equal(await page.getByText('청첩장 링크를 복사했어요.').isVisible(), true);
    assert.equal(await page.evaluate(() => window.__copiedAddress), origin + '/');
    await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: async value => { window.__sharedUrl = value.url; }, configurable: true }));
    await page.getByRole('button', { name: '청첩장 공유하기', exact: true }).click();
    assert.equal(await page.evaluate(() => window.__sharedUrl), origin + '/');
    await page.getByRole('button', { name: '청첩장 링크 복사' }).click();
    assert.equal(await page.evaluate(() => window.__copiedAddress), origin + '/');
    assert.equal((await page.request.post(`${origin}/api/admin/accounts`, { data: { role: 'groom', previous: '', value: '123-456-789' } })).status(), 401);
    await context.addCookies([{ name: 'admin_session', value: sessionCookie(), url: origin }]);
    await page.goto(`${origin}/admin`, { waitUntil: 'load' });
    await page.getByRole('button', { name: '마음 전하실 곳', exact: true }).click();
    await page.getByLabel('신랑 은행명과 계좌번호').fill('다른은행 123-456-789');
    await page.getByRole('button', { name: '계좌 저장', exact: true }).click();
    await page.getByText('신랑 계좌 정보를 저장했습니다.').waitFor();
    assert.equal(accountValue, '다른은행 123-456-789');
    await page.getByRole('button', { name: '초대의 글과 프로필', exact: true }).click();
    await page.getByLabel('표시 형식').selectOption('text');
    await page.getByLabel('초대의 글', { exact: true }).fill('함께해 주세요.\n고맙습니다.');
    await page.getByLabel('신랑 이름', { exact: true }).fill('진영');
    await page.getByLabel('예식 날짜 안내', { exact: true }).fill('예식 날짜 테스트');
    await page.getByRole('button', { name: '가족의 편지', exact: true }).click();
    await page.getByLabel('표시 형식').selectOption('text');
    await page.getByRole('button', { name: '포토북', exact: true }).click();
    await page.getByLabel('표시 형식').selectOption('thumbnail');
    await page.locator('#writing-duration').fill('4500');
    assert.equal(await page.getByText('글씨 쓰는 속도: 4.5초').isVisible(), true);
    await page.getByRole('button', { name: '적용', exact: true }).click();
    await page.getByText('청첩장에 적용했습니다.').waitFor();
    await page.goto(origin, { waitUntil: 'load' });
    await page.getByRole('button', { name: '불러온 내용 보기' }).click();
    assert.equal(await page.locator('img[alt*="손글씨"]').count(), 0);
    assert.equal(await page.getByText('함께해 주세요. 고맙습니다.').count(), 1);
    await page.getByText('신랑측 계좌번호').click();
    assert.equal(await page.getByText('다른은행 123-456-789').isVisible(), true);
    await page.getByRole('button', { name: '테스트 계좌 복사' }).click();
    assert.equal(await page.evaluate(() => window.__copiedAddress), '123-456-789');
    assert.match(await page.title(), /진영/);
    assert.match(await page.locator('meta[name=description]').getAttribute('content'), /예식 날짜 테스트/);
    assert.equal(await page.getByRole('button', { name: '썸네일', exact: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: '사진 2 선택' }).count(), 1);
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await mobile.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const mobilePage = await mobile.newPage();
    await mobilePage.goto(origin, { waitUntil: 'load' });
    await mobilePage.getByRole('button', { name: '불러온 내용 보기' }).click();
    await mobilePage.waitForTimeout(500);
    const main = mobilePage.locator('[class*=PhotoBook_mainPhoto]');
    await main.scrollIntoViewIfNeeded();
    const box = await main.boundingBox();
    const cdp = await mobile.newCDPSession(mobilePage);
    const y = Math.min(780, Math.max(50, box.y + Math.min(box.height / 2, 200)));
    const x = box.x + box.width * .7;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 110, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.equal(await mobilePage.getByRole('button', { name: '사진 2 선택' }).getAttribute('aria-pressed'), 'true');
    assert.equal(await mobilePage.locator('dialog[open]').count(), 0);
    await mobile.close();

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.reload({ waitUntil: 'load' });
    await page.getByRole('button', { name: '불러온 내용 보기' }).click();
    const book = page.locator('[class*=PhotoBook_book]');
    const bounds = await book.boundingBox();
    assert.ok(Math.abs(bounds.width - 430) < 1 && bounds.height < 1000, 'desktop content uses the card width');

    await context.route('**/api/admin/media', route => route.fulfill({ json: { items: [{ id: 'drive-fixture', name: 'Drive 테스트', url: '/api/admin/media/drive-fixture/thumbnail', alt: 'Drive 테스트', type: 'image', thumbnailUrl: null }], nextCursor: null } }));
    await context.addCookies([{ name: 'admin_session', value: sessionCookie(), url: origin }]);
    await page.goto(`${origin}/admin`, { waitUntil: 'load' });
    await page.getByRole('button', { name: '포토북', exact: true }).click();
    await page.getByLabel('공개 사진·영상 URL').fill('https://images.example.test/photo.webp');
    await page.getByLabel('설명', { exact: true }).fill('테스트 사진');
    await page.getByRole('button', { name: 'URL 추가' }).click();
    await page.getByRole('button', { name: '테스트 사진 앞쪽으로 이동' }).click();
    const list = page.getByRole('region', { name: '청첩장 섹션 목록' });
    await list.locator('ol li').first().getByRole('button', { name: '아래로 이동' }).click();
    await page.getByRole('button', { name: '적용', exact: true }).click();
    await page.getByText('청첩장에 적용했습니다.').waitFor();
    const response = await page.request.get(`${origin}/api/admin/layout`);
    const data = await response.json();
    assert.equal(data.writingDurationMs, 4500);
    assert.equal(data.sections[0].component, 'invitation');
    assert.equal(data.sections.find(section => section.component === 'photo-book').media[5].alt, '테스트 사진');
    await page.getByRole('button', { name: '초대의 글과 프로필', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: /사진 제거|URL 교체/ }).count(), 0);
    const slots = page.locator('[class*=admin_chosenSlot]');
    const before = await slots.locator('img').evaluateAll(images => images.map(image => image.getAttribute('src')));
    assert.equal(before.length, 3);
    await page.getByRole('button', { name: '신부 사진 교체', exact: true }).click();
    assert.equal(await page.getByRole('region', { name: 'Drive 미디어 선택' }).isVisible(), true);
    await page.locator('[class*=admin_mediaItem]').filter({ hasText: 'Drive 테스트' }).click();
    const replaced = await slots.locator('img').evaluateAll(images => images.map(image => image.getAttribute('src')));
    assert.equal(replaced[0], before[0]);
    assert.equal(replaced[1], '/api/admin/media/drive-fixture/thumbnail');
    assert.equal(replaced[2], before[2]);
    assert.equal(await page.getByRole('region', { name: 'Drive 미디어 선택' }).count(), 0);
    await page.getByRole('button', { name: '신부 사진 교체', exact: true }).click();
    await page.getByRole('button', { name: '웨딩 미디어', exact: true }).click();
    assert.equal(await page.getByRole('region', { name: 'Drive 미디어 선택' }).count(), 0);
    await page.reload({ waitUntil: 'load' });
    await page.getByRole('button', { name: '초대의 글과 프로필', exact: true }).click();
    await page.getByRole('button', { name: '신부 사진 교체', exact: true }).click();
    await page.getByLabel('공개 사진·영상 URL').fill('https://images.example.test/bride.webp');
    await page.getByLabel('설명', { exact: true }).fill('새 신부 사진');
    await page.getByRole('button', { name: 'URL 적용', exact: true }).click();
    await page.getByRole('button', { name: '웨딩 미디어', exact: true }).click();
    await page.getByRole('button', { name: '웨딩 사진 또는 영상 교체', exact: true }).click();
    await page.getByLabel('공개 사진·영상 URL').fill('https://images.example.test/video.mp4');
    await page.getByLabel('설명', { exact: true }).fill('새 영상');
    await page.getByLabel('종류').selectOption('video');
    await page.getByRole('button', { name: 'URL 적용' }).click();
    await page.getByRole('button', { name: '적용', exact: true }).click();
    await page.getByText('청첩장에 적용했습니다.').waitFor();
    const saved = await (await page.request.get(`${origin}/api/admin/layout`)).json();
    const invitation = saved.sections.find(section => section.component === 'invitation').media;
    assert.deepEqual(invitation.map(item => item.alt), ['신랑 사진', '새 신부 사진', '손글씨 초대글']);
    assert.equal(invitation[1].url, 'https://images.example.test/bride.webp');
    const video = saved.sections.find(section => section.component === 'media').media[0];
    assert.equal(video.type, 'video');
    assert.equal(video.url, 'https://images.example.test/video.mp4');

    // A selected Drive video must play in the editor before it has been published.
    const fixtureVideo = await readFile(join('tests/fixtures/loop.mp4'));
    await context.route('**/api/admin/media/drive-video/video', route => route.fulfill({ status: 200, contentType: 'video/mp4', body: fixtureVideo }));
    await context.route('**/api/admin/media', route => route.fulfill({ json: { items: [{ id: 'drive-video', name: 'Drive 영상 테스트', url: '/api/admin/media/drive-video/thumbnail', alt: 'Drive 영상 테스트', type: 'video', thumbnailUrl: null }], nextCursor: null } }));
    await page.getByRole('button', { name: '표지', exact: true }).click();
    await page.getByRole('button', { name: '표지 사진 교체', exact: true }).click();
    await page.getByRole('button', { name: '목록 새로고침' }).click();
    await page.getByRole('button', { name: /Drive 영상 테스트/ }).click();
    const previewVideo = page.locator('[class*=admin_singlePreview] video[aria-label="Drive 영상 테스트"]');
    await previewVideo.waitFor();
    assert.equal(await previewVideo.getAttribute('src'), '/api/admin/media/drive-video/video');
    assert.equal(await page.locator('[class*=admin_chosenImage] video').count(), 1);
    await page.waitForFunction(() => { const video = document.querySelector('[class*=admin_singlePreview] video[aria-label="Drive 영상 테스트"]'); return video && video.currentTime > .1 && !video.paused && video.loop && video.muted && !video.controls; }, null, { timeout: 3000 });
    let sentDriveVideo = false;
    await context.route('**/api/admin/layout/publish', async route => {
      const body = route.request().postDataJSON();
      const selected = body.sections.find(section => section.component === 'cover').media[0];
      sentDriveVideo = selected.id === 'drive-video' && selected.type === 'video';
      selected.url = '/api/media/drive/drive-video';
      await route.fulfill({ json: body });
    });
    await page.getByRole('button', { name: '적용', exact: true }).click();
    await page.getByText('청첩장에 적용했습니다.').waitFor();
    assert.equal(sentDriveVideo, true);
    await context.close();
  } finally {
    if (browser) await browser.close();
    if (server.exitCode === null) {
      server.kill('SIGTERM');
      await new Promise(resolve => server.once('exit', resolve));
    }
    await rm(temp, { recursive: true, force: true });
  }
});
