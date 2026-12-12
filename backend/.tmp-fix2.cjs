const fs=require("fs");
const f="scripts/smoke-commerce.js";
let s=fs.readFileSync(f,"utf8");
const oldLine="    `balance=${noReason.data?.balance ?? noReason.message}`,";
const newLine="    `status=${noReason.status} balance=${noReason.data?.balance ?? ''} ${noReason.message ?? ''}`,";
if(!s.includes(oldLine)) throw new Error("anchor missing");
s=s.replace(oldLine,newLine);
fs.writeFileSync(f,s);
console.log("ok");
