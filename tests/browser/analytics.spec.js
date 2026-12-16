import {test,expect} from '@playwright/test';
import {isolatedProduction} from '../fixtures/analytics-network.js';
const events=page=>page.evaluate(()=>window.dataLayer.filter(x=>x[0]==='event').map(x=>({name:x[1],params:x[2]})));
test.beforeEach(async({page,baseURL})=>{await isolatedProduction(page,baseURL);});
test('container, SPA classification, studio editing and successful PNG export',async({page})=>{
 await page.goto('https://djnaoyaman.github.io/buncho-ureshi/');
 await expect.poll(async()=> (await events(page)).filter(x=>x.name==='content_view').length).toBe(1);
 await expect(page.locator('script[src*="gtm.js?id=GTM-W9SQSCBT"]')).toHaveCount(1);
 await page.locator('.desktop-nav a[data-nav="studio/"]').click();
 await expect(page.locator('[data-studio="canvas"]')).toBeVisible();
 await page.locator('[data-template="1"]').click();
 await page.locator('[data-action="export"]').click();
 await expect(page.locator('[data-studio="download"]')).toBeVisible();
 const download=page.waitForEvent('download');await page.locator('[data-studio="download"]').click();await download;
 const data=await events(page);
 for(const name of ['navigation_select','studio_open','studio_edit_start','studio_export','studio_download'])expect(data.some(x=>x.name===name),name).toBeTruthy();
 expect(data.filter(x=>x.name==='studio_edit_start')).toHaveLength(1);
 expect(data.filter(x=>x.name==='content_view').map(x=>x.params.site_area)).toEqual(['site','studio']);
 expect(data.some(x=>x.name==='page_view')).toBeFalsy();
});
test('game is ready and panel rerenders do not duplicate views',async({page})=>{
 await page.goto('https://djnaoyaman.github.io/buncho-ureshi/game/');
 // The production-origin fixture has its own device-choice storage. Use the real UI.
 await page.locator('[data-game-device-continue]').click();
 await expect(page.locator('.game-app')).toBeVisible();
 await expect.poll(async()=> (await events(page)).filter(x=>x.name==='game_start').length).toBe(1);
 const before=(await events(page)).filter(x=>x.name==='game_panel_view').length;
 await page.evaluate(()=>{const e=new CustomEvent('buncho-game-panel',{detail:'analytics_test'});document.dispatchEvent(e);document.dispatchEvent(e);});
 expect((await events(page)).filter(x=>x.name==='game_panel_view')).toHaveLength(before+1);
});

test('the parent setting persists across help and game without requesting measurement tags',async({page})=>{
 const base='https://djnaoyaman.github.io/buncho-ureshi/';
 await page.goto(base+'help/');
 await expect(page.locator('button[data-measurement-choice="stop"]')).toBeVisible();
 const tags=[];
 page.on('request',request=>{
   if(/(^|\.)(googletagmanager\.com|google-analytics\.com)$/.test(new URL(request.url()).hostname))tags.push(request.url());
 });
 await Promise.all([page.waitForEvent('load'),page.locator('button[data-measurement-choice="stop"]').click()]);
 await expect(page.locator('button[data-measurement-choice="allow"]')).toBeVisible();
 await page.goto(base+'game/');
 await page.locator('[data-game-device-continue]').click();
 await expect(page.locator('.game-app')).toBeVisible();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(await page.evaluate(()=>localStorage.getItem('buncho.analytics.disabled'))).toBe('1');
 await expect(page.locator('script[src*="gtm.js"],script[src*="gtag/js"]')).toHaveCount(0);
 expect(tags).toEqual([]);
 await page.goto(base+'help/');
 await Promise.all([page.waitForEvent('load'),page.locator('button[data-measurement-choice="allow"]').click()]);
 await expect(page.locator('button[data-measurement-choice="stop"]')).toBeVisible();
 await expect(page.locator('script[src*="gtm.js?id=GTM-W9SQSCBT"]')).toHaveCount(1);
});
