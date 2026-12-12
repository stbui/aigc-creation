const o=require("dotenv").config({path:".env.test",quiet:true}).parsed;
process.env.DATABASE_URL=o.DATABASE_URL;
const {Client}=require("pg");
(async()=>{
 const c=new Client({connectionString:o.DATABASE_URL}); await c.connect();
 const q=async(s)=>(await c.query(s)).rows;
 console.log(JSON.stringify(await q(`select id, "providerId", "instanceId", enabled, "refundEnabled", version, "minAmountCents", "maxAmountCents", "paymentMethods" from "PaymentProviderConfig"`),null,0));
 console.log(JSON.stringify(await q(`select id, channel, status, "totalCents", "paidCents" from "Order" where channel is not null order by "createdAt" desc limit 3`)));
 await c.end();
})().catch(e=>{console.error(e.message);process.exit(1)});
