import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://localhost:5100/", { waitUntil: "networkidle" });
await page.waitForTimeout(900);
const out = await page.evaluate(() => {
  const s = document.querySelector(".xiyou-shell");
  const r = (el) => { const b = el.getBoundingClientRect(); return el.className.toString().split(" ")[0] + " t" + Math.round(b.top) + " h" + Math.round(b.height); };
  const fig = document.querySelector(".xiyou-figure-stage");
  return [r(s), getComputedStyle(s).gridTemplateRows, r(fig), ...[...fig.children].map(r), getComputedStyle(fig).minHeight, getComputedStyle(fig.parentElement).alignItems];
});
console.log(out.join("\n"));
await browser.close();

