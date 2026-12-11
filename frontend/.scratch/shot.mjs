import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome' });
for (const [name, w, h] of [['desk', 1440, 900], ['wide', 1920, 1080], ['tab', 1024, 768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto('http://localhost:5199/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: '/tmp/xiyou-shot/' + name + '.png' });
  console.log(name, await page.evaluate(() => ({ sh: document.documentElement.scrollHeight, ih: innerHeight })));
}
await browser.close();
