const o=require("dotenv").config({path:".env.test",quiet:true}).parsed;
const {Client}=require("pg");
(async()=>{
 const c=new Client({connectionString:o.DATABASE_URL}); await c.connect();
 const q=async(s)=>(await c.query(s)).rows;
 for(const t of ["User","Product","MembershipPlan","SystemSetting","PaymentProviderConfig","Coupon","CheckinRule"]){
  const r=await q('select count(*)::int n from "'+t+'"');
  console.log(t, r[0].n);
 }
 await c.end();
})().catch(e=>{console.error(e.message);process.exit(1)});
