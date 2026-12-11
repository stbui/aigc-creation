import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
for (const [w,h] of [[1440,900],[390,844]]) {
  const page = await browser.newPage({ viewport: { width:w, height:h } });
  await page.goto('http://localhost:5100/', {waitUntil:'networkidle'});
  await page.waitForSelector('.xiyou-shell');
  const data = await page.evaluate(() => {
    const el = document.querySelector('.xiyou-shell'); const out=[];
    for (let n=el; n; n=n.parentElement) { const c=getComputedStyle(n), r=n.getBoundingClientRect(); out.push({tag:n.tagName,cls:n.className,display:c.display,height:c.height,minHeight:c.minHeight,rect:[r.x,r.y,r.width,r.height]}); }
    return out;
  });
  console.log(w+'x'+h, JSON.stringify(data,null,2));
  await page.close();
}
await browser.close();
