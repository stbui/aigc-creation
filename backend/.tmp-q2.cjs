const o=require("dotenv").config({path:".env.test",quiet:true}).parsed;
const {Client}=require("pg");
(async()=>{
 const c=new Client({connectionString:o.DATABASE_URL}); await c.connect();
 const q=async(s)=>(await c.query(s)).rows;
 console.log(JSON.stringify(await q(`select id,"orderNo",channel,status,"providerConfigId","providerInstanceId","providerConfigVersion","paidCents" from "Order" where status='paid' order by "createdAt" desc limit 3`),null,0));
 console.log(JSON.stringify(await q(`select id,"orderId",channel,status,"providerConfigId","providerInstanceId","providerConfigVersion" from "Payment" order by "createdAt" desc limit 4`),null,0));
 await c.end();
})().catch(e=>{console.error(e.message);process.exit(1)});
