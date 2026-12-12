import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await browser.newPage();
const logs = [];
page.on('console', m => logs.push('console ' + m.type() + ': ' + m.text()));
page.on('pageerror', e => logs.push('pageerror: ' + e.message));
const responses = [];
page.on('response', async r => { const u = r.url(); if (u.includes('/uploads/') || (r.status() >= 400)) responses.push(r.status() + ' ' + u.slice(0, 200)); });
await page.goto('http://localhost:5100/works', { waitUntil: 'networkidle', timeout: 30000 }).catch(e => logs.push('goto: ' + e.message));
await page.waitForTimeout(3000);
const imgs = await page.evaluate(() => Array.from(document.images).map(i => ({ src: i.currentSrc || i.src, nw: i.naturalWidth, complete: i.complete, w: i.width, h: i.height })));
console.log(JSON.stringify({ url: page.url(), logs, responses, imgs }, null, 2));
await browser.close();

