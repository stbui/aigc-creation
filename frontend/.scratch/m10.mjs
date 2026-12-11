import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto("http://localhost:5100/", { waitUntil: "networkidle" });
await page.waitForTimeout(900);
const out = await page.evaluate(() => {
  const svg = document.querySelector(".xiyou-figure");
  const cs = getComputedStyle(svg);
  const name = document.querySelector(".xiyou-nameplate");
  const hud = document.querySelector(".xiyou-hud");
  return { svgH: svg.getBoundingClientRect().height, svgCss: cs.height, maxH: cs.maxHeight, nameH: name.getBoundingClientRect().height, hudH: hud.getBoundingClientRect().height, plateDisplay: getComputedStyle(name).display };
});
console.log(JSON.stringify(out));
await browser.close();

