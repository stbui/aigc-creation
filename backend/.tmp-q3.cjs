const o=require("dotenv").config({path:".env.test",quiet:true}).parsed;
const {Client}=require("pg");
(async()=>{
 const c=new Client({connectionString:o.DATABASE_URL}); await c.connect();
 const q=async(s)=>(await c.query(s)).rows;
 const cols=await q(`select column_name from information_schema.columns where table_schema='public' and table_name='SystemSetting'`);
 console.log(cols.map(r=>r.column_name).join(","));
 console.log(JSON.stringify(await q(`select key from "SystemSetting"`)));
 await c.end();
})().catch(e=>{console.error(e.message);process.exit(1)});
