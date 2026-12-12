import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const page = await browser.newPage();
const net = [];
page.on('response', async r => { const u = r.url(); if (u.includes('/uploads/') || u.includes('aliyuncs.com') || r.status() >= 400) { let head=''; try { const b = await r.body(); head = b.subarray(0, 300).toString('utf8').replace(/\s+/g,' '); } catch {} net.push({ status: r.status(), url: u.slice(0, 400), head }); } });
page.on('requestfailed', r => net.push({ failed: r.failure()?.errorText, url: r.url().slice(0, 400) }));
const loginResp = await page.request.post('http://localhost:5100/api/v1/auth/login', { data: { email: 'admin@admin.com', password: '123456789' } });
const body = await loginResp.json();
await page.goto('http://localhost:5100/', { waitUntil: 'domcontentloaded' });
const token = body?.data?.accessToken || body?.data?.token || body?.token;
await page.evaluate((t) => localStorage.setItem('huojue_token', t), token);
await page.goto('http://localhost:5100/works', { waitUntil: 'networkidle', timeout: 40000 }).catch(() => {});
await page.waitForTimeout(4000);
console.log(JSON.stringify(net.slice(0, 8), null, 2));
console.log('count', net.length);
await browser.close();

