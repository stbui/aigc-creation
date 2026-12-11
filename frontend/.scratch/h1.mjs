import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const sizes = [[1440,900],[1366,768],[1024,768],[900,768],[390,844]];
for (const [w,h] of sizes) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto("http://localhost:5100/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  const out = await page.evaluate(() => {
    const q = (s) => document.querySelector(s)?.getBoundingClientRect().toJSON();
    const h1 = document.querySelector("h1");
    return { fs: h1 ? getComputedStyle(h1).fontSize : null, h1: q("h1"), figure: q("figure"), doors: q(".xiyou-doors"), toolbar: q(".xiyou-toolbar"), doc: document.documentElement.scrollHeight, vh: innerHeight };
  });
  console.log(w + "x" + h, JSON.stringify(out));
  await page.screenshot({ path: ".scratch/l2-" + w + "x" + h + ".png" });
  await page.close();
}
await browser.close();

