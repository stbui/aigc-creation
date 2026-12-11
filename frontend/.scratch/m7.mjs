import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://localhost:5100/", { waitUntil: "networkidle" });
await page.waitForTimeout(900);
const out = await page.evaluate(() => [...document.querySelectorAll(".xiyou-shell > *")].map(el => { const r = el.getBoundingClientRect(); return el.className.split(" ")[0] + " top" + Math.round(r.top) + " h" + Math.round(r.height) + " b" + Math.round(r.bottom); }).concat(["doc " + document.documentElement.scrollHeight]));
console.log(out.join("\n"));
await browser.close();

