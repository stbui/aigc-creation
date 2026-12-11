import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const sizes = [[1440,900],[1280,720],[1024,700],[1920,1080],[900,800],[390,844]];
for (const [w,h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto("http://localhost:5100/", { waitUntil: "networkidle" });
  await page.waitForSelector('.xiyou-stage');
  await page.waitForTimeout(600);
  const out = await page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const rect = (s) => { const el = q(s); if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }; };
    const st = q('.xiyou-stage');
    return {
      stageArea: st ? getComputedStyle(st).gridArea : null,
      stage: rect('.xiyou-stage'), doors: rect('.xiyou-doors'), rail: rect('.xiyou-kairo'),
      figure: rect('.xiyou-figure-stage'), topbar: rect('.xiyou-topbar'), toolbar: rect('.xiyou-toolbar'),
      shell: rect('.xiyou-shell'),
      ox: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      oy: document.documentElement.scrollHeight - document.documentElement.clientHeight,
    };
  });
  console.log(w+'x'+h, JSON.stringify(out));
  await page.close();
}
await browser.close();
