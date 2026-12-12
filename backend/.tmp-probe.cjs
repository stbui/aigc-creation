const fs=require("fs");
const src=fs.readFileSync("scripts/smoke-payments.js","utf8");
const start=src.indexOf("  async function sandboxPay");
const end=src.indexOf("  async function payAndAssert");
console.log("start",start,"end",end);
console.log(src.slice(start,end));
