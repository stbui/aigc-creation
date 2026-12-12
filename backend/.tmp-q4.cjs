const o=require("dotenv").config({path:".env.test",quiet:true}).parsed;
const {Client}=require("pg");
(async()=>{
 const c=new Client({connectionString:o.DATABASE_URL}); await c.connect();
 const q=async(s)=>(await c.query(s)).rows;
 console.log(JSON.stringify(await q(`select key,value from "SystemSetting"`),null,0));
 console.log(JSON.stringify(await q(`select id,"providerId","instanceId",enabled,"refundEnabled" from "PaymentProviderConfig" where "providerId"='sandbox'`)));
 await c.end();
})().catch(e=>{console.error(e.message);process.exit(1)});
