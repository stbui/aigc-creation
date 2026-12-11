import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://localhost:5100/", { waitUntil: "networkidle" });
await page.waitForTimeout(1000);
const out = await page.evaluate(() => {
  const el = document.querySelector(".xiyou-shell");
  const cs = getComputedStyle(el);
  const lp = document.querySelector(".landing-page");
  const lcs = getComputedStyle(lp);
  return { shellCols: cs.gridTemplateColumns, shellRows: cs.gridTemplateRows, shellDisplay: cs.display, shellH: cs.height, pageH: lcs.height, pageDisplay: lcs.display, pageOverflow: lcs.overflow, html: document.documentElement.className };
});
console.log(JSON.stringify(out));
const css = await page.evaluate(async () => (await (await fetch("/src/pages/landing/style.css")).text()).slice(0, 1400));
console.log(css.slice(1000));
await browser.close();

