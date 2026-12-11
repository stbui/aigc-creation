import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://localhost:5100/", { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
const out = await page.evaluate(() => {
  const stage = document.querySelector('.xiyou-stage');
  const cs = getComputedStyle(stage);
  const found = [];
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      if (rule.selectorText && (rule.selectorText.includes('xiyou-stage') || rule.selectorText.includes('xiyou-shell::after') || rule.selectorText.includes('xiyou-kairo'))) found.push(rule.selectorText);
    }
  }
  return {
    stageGridArea: cs.gridArea, display: cs.display, textAlign: cs.textAlign,
    rect: stage.getBoundingClientRect().toJSON(),
    shell: document.querySelector('.xiyou-shell').getBoundingClientRect().toJSON(),
    matched: found,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    overflowY: document.documentElement.scrollHeight - document.documentElement.clientHeight,
  };
});
console.log(JSON.stringify(out, null, 2));
await browser.close();
