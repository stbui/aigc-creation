import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width:1440, height:900 } });
await page.goto('http://localhost:5100/', {waitUntil:'networkidle'}); await page.waitForSelector('.xiyou-shell');
console.log(await page.evaluate(() => { const el=document.querySelector('.xiyou-shell'); const out=[]; for(let n=el;n;n=n.parentElement){let c=getComputedStyle(n),r=n.getBoundingClientRect();out.push({tag:n.tagName,cls:typeof n.className==='string'?n.className:'',h:c.height,min:c.minHeight,pad:c.padding,overflow:c.overflow,rect:[r.x,r.y,r.width,r.height]});} return out;}));
await browser.close();
