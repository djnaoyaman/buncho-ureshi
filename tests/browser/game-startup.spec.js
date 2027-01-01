import { test, expect } from '@playwright/test';

async function holdApp(page) {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/src/app.js*', async route => { await gate; await route.continue(); });
  return release;
}
async function checkPending(page) {
  await expect(page.locator('html')).toHaveAttribute('data-game-startup', 'pending');
  await expect(page.locator('.game-startup')).toBeVisible();
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.site-footer')).toBeHidden();
  await expect(page.locator('[data-static-content]')).not.toContainText('文鳥の庭をめぐる');
  await expect(page.locator('.game-startup a')).toBeVisible();
}

test('phone entry and reload show game shell, not site introduction, while modules load', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('');
  await page.evaluate(() => localStorage.setItem('startup-preserved', 'unchanged'));
  let release = await holdApp(page);
  // Small-screen nav may be hidden; follow the actual game link as a user.
  await page.locator('#menu-toggle').click();
  await page.locator('#menu a[href="/buncho-ureshi/game/"]').click({ noWaitAfter: true });
  await checkPending(page);
  release();
  await expect(page.locator('html')).not.toHaveAttribute('data-game-startup');
  await expect(page.locator('body')).toHaveAttribute('data-world', 'buncho');
  await expect(page.locator('#game-root')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('startup-preserved'))).toBe('unchanged');
  await page.unroute('**/src/app.js*');
  release = await holdApp(page);
  const reloading = page.reload({ waitUntil: 'commit' });
  await reloading;
  await checkPending(page);
  release();
  await expect(page.locator('html')).not.toHaveAttribute('data-game-startup');
  await page.goBack();
  await expect(page.locator('.site-header')).toBeVisible();
  await page.goForward();
  await expect(page.locator('body')).toHaveAttribute('data-world', 'buncho');
  expect(await page.evaluate(() => localStorage.getItem('startup-preserved'))).toBe('unchanged');
});

test('failed app download keeps a usable retry link instead of flashing site content', async ({ page }) => {
  await page.route('**/src/app.js*', route => route.abort());
  await page.goto('game/');
  await checkPending(page);
  await page.unroute('**/src/app.js*');
  await page.locator('.game-startup a').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-game-startup');
  await expect(page.locator('body')).toHaveAttribute('data-world', 'buncho');
});

test('no JavaScript still explains how to open the game; site stays readable', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: {width: 320, height: 568} });
  const page = await context.newPage();
  await page.goto(new URL('game/', baseURL).href);
  await checkPending(page);
  // Assert the rendered noscript child directly: Playwright's aggregate text
  // matcher deliberately skips NOSCRIPT elements.
  await expect(page.locator('.game-startup noscript p')).toBeVisible();
  await expect(page.locator('.game-startup noscript p')).toHaveText('JavaScriptを有効にするとあそべます。');
  await page.goto(new URL('encyclopedia/', baseURL).href);
  await expect(page.locator('.site-header')).toBeVisible();
  await context.close();
});

test('game opens even while the measurement loader is stalled', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const loader = page.waitForRequest('**/src/analytics-loader.js*');
  await page.route('**/src/analytics-loader.js*', async route => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto('game/', { waitUntil: 'commit' });
    await loader;
    await expect(page.locator('#game-root')).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-game-startup');
  } finally {
    release();
  }
  await page.waitForLoadState('load');
  await expect(page.locator('#game-root')).toHaveCount(1);
});

test('opening the game never requests the garden pet sounds', async ({ page }) => {
  const requests = [];
  await page.route(/\/src\/(?:data\/pet-sound-pcm|pet-sounds)\.js(?:\?|$)/, route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.goto('game/');
  await expect(page.locator('#game-root')).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-game-startup');
  expect(requests).toEqual([]);
});

test('phone requests only the shared logo and room stylesheets and applies the room layout', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const styles = [];
  page.on('request', request => {
    if (request.resourceType() === 'stylesheet') styles.push(new URL(request.url()).pathname);
  });
  await page.goto('game/');
  await expect(page.locator('.game-main .game-room')).toBeVisible();
  expect(styles.sort()).toEqual([
    expect.stringMatching(/\/src\/game-entry\.css$/),
    expect.stringMatching(/\/src\/style\.css$/)
  ]);
  await expect(page.locator('.game-main .game-room')).toHaveCSS('position', 'absolute');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('first care works without the site atlas, quizzes or art editor', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('buncho.music.v1', '{"enabled":false}');
    localStorage.setItem('buncho.care-sound-choice.v1', '{"explicit":true,"enabled":false}');
  });
  const requests = [];
  await page.route(/\/src\/(?:studio|metadata|editorial-parallax|editorial-photo-focus|morph-ui|data\/(?:morphs|morph-photos|photos|quizzes))\.js(?:\?|$)/, route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.goto('game/');
  await page.locator('[data-first-care-step=offer]').getByRole('button', {name:'はじめる'}).click();
  await page.locator('button[data-game-scene-select][data-bird-id=b1]').click();
  await page.locator('.game-bird-sheet #game-talk-call').click();
  await expect(page.locator('[data-first-care-step=done]')).toBeVisible();
  await page.reload();
  await expect(page.locator('.game-main .game-room')).toBeVisible();
  expect(requests).toEqual([]);
});

test('a search at the game URL still loads the site index and can open the game', async ({ page }) => {
  await page.goto('game/?q=' + encodeURIComponent('文鳥'));
  await expect(page.locator('#search-results-form')).toBeVisible();
  await expect(page.locator('#search-morph-results a').first()).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, follow');
  await page.locator('main a[href="/buncho-ureshi/game/"]').first().click();
  await expect(page.locator('.game-main .game-room')).toBeVisible();
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /game-ogp-v1\.png$/);
  await page.goBack();
  await expect(page.locator('#search-results-form')).toBeVisible();
});

test('a lost first app download recovers once without tapping or changing the URL', async ({ page }) => {
  await page.setViewportSize({width:320, height:568});
  let attempts = 0;
  await page.route('**/src/app.js*', route => ++attempts === 1 ? route.abort() : route.continue());
  await page.goto('game/?qa=retry');
  await checkPending(page);
  await expect(page.locator('.game-main .game-room')).toBeVisible({timeout: 35000});
  await expect(page).toHaveURL(/\/game\/\?qa=retry$/);
  expect(attempts).toBe(2);
});

test('the startup shell and room use one full-resolution lightweight title URL', async ({ page }) => {
  await page.setViewportSize({width:375, height:667});
  await page.emulateMedia({reducedMotion:'reduce'});
  const requested = [];
  page.on('request', req => {
    const path = new URL(req.url()).pathname;
    if (/\/game-art\/game-title[^/]*\.(?:png|webp)$/.test(path)) requested.push(req.url());
  });
  const release = await holdApp(page);
  let startupURL;
  try {
    await page.goto('game/', {waitUntil:'commit'});
    await checkPending(page);
    const startupLogo = page.locator('.game-startup h1 img');
    await expect(startupLogo).toHaveJSProperty('naturalWidth', 2172);
    await expect(startupLogo).toHaveJSProperty('naturalHeight', 724);
    startupURL = await startupLogo.evaluate(img => img.currentSrc);
    expect(startupURL).toMatch(/\/game-art\/game-title-[0-9a-f]{12}\.webp$/);
  } finally {
    release();
  }
  await expect(page.locator('.game-main .game-room')).toBeVisible();
  const logo = page.locator('.game-brand-logo');
  await expect(logo).toHaveJSProperty('naturalWidth', 2172);
  await expect(logo).toHaveJSProperty('naturalHeight', 724);
  const loaded = await logo.evaluate(img => img.currentSrc);
  expect(loaded).toMatch(/\/game-art\/game-title-[0-9a-f]{12}\.webp$/);
  expect(loaded).toBe(startupURL);
  expect([...new Set(requested)]).toEqual([loaded]);
});

test('the packed entry reduces cold script requests and preserves the exact first-care save', async ({ browser, baseURL }) => {
  test.setTimeout(90000);
  const results = [];
  for (const original of [true, false]) {
    const context = await browser.newContext({baseURL, viewport:{width:375,height:667}, reducedMotion:'reduce'});
    const page = await context.newPage();
    try {
      await page.addInitScript(() => {
        Date.now = () => 1795089600000;
        Math.random = () => .99;
        localStorage.setItem('buncho-game-device-choice-v1','continue');
        localStorage.setItem('buncho.music.v1','{"enabled":false}');
        localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
        localStorage.setItem('buncho.analytics.disabled','1');
      });
      if (original) await page.route(new URL('game/',baseURL).href, async route => {
        const response = await route.fetch();
        const source = await response.text();
        expect(source).toMatch(/src="game-fast\/src\/app\.js\?v=[a-f0-9-]+"/);
        await route.fulfill({response, body:source
          .replace(/src="game-fast\/src\/app\.js\?v=[a-f0-9-]+"/,'src="src/app.js?v=qa-original"')
          .replace(/<link rel="modulepreload" href="[^"]+">/g,'')});
      });
      const requests = new Set(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => {
        const url = new URL(request.url());
        if(url.origin===new URL(baseURL).origin && /\/src\/.*\.js$/.test(url.pathname))
          requests.add(request.url());
      });
      await page.goto('game/');
      await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
      const count = requests.size;
      const offer = page.locator('[data-first-care-step=offer]');
      await offer.getByRole('button',{name:'はじめる'}).click();
      await page.locator('button[data-game-scene-select][data-bird-id=b1]').click();
      await page.locator('.game-bird-sheet #game-talk-call').click();
      await expect(page.locator('[data-first-care-step=done]')).toBeVisible();
      await page.reload();
      await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
      const save = await page.evaluate(() => new Promise((resolve,reject) => {
        const open = indexedDB.open('buncho-ureshi-garden-v1',1);
        open.onerror=()=>reject(open.error);
        open.onsuccess=()=>{
          const db=open.result, tx=db.transaction('world','readonly');
          const row=tx.objectStore('world').get('current');
          tx.oncomplete=()=>{db.close();resolve(row.result);};
          tx.onerror=()=>reject(tx.error);
        };
      }));
      expect(save.birds[0].name).toBe('おもち');
      expect(errors).toEqual([]);
      results.push({count,save,guide:await page.evaluate(()=>JSON.parse(localStorage.getItem('buncho.first-care-guide.v1')))});
    } finally { await context.close(); }
  }
  expect(results[0].count).toBeGreaterThan(100);
  expect(results[1].count).toBeLessThanOrEqual(60);
  expect(results[1].save).toEqual(results[0].save);
  expect(results[1].guide).toEqual(results[0].guide);
});

