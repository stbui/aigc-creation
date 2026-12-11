import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://localhost:5100/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
const rows = await page.evaluate(() => [...document.querySelectorAll(".xiyou-shell > *, .xiyou-figure-stage > *, .xiyou-portals, .xiyou-portal")].map(el => { const r = el.getBoundingClientRect(); return el.className + " " + Math.round(r.top) + "," + Math.round(r.height) + " w" + Math.round(r.width); }));
console.log(rows.join("\n"));
console.log("doc", await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight]));
await browser.close();

