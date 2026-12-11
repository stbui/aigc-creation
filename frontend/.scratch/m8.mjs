import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://localhost:5100/", { waitUntil: "networkidle" });
await page.waitForTimeout(900);
const out = await page.evaluate(() => {
  const s = document.querySelector(".xiyou-shell");
  const r = s.getBoundingClientRect();
  const hs = (el) => getComputedStyle(el).gridTemplateRows;
  return { shell: [r.top, r.height, r.bottom], rows: hs(s), page: document.querySelector(".landing-page").getBoundingClientRect().toJSON(), bodyH: document.body.getBoundingClientRect().height };
});
console.log(JSON.stringify(out));
await browser.close();

