// Seed only a newly registered, empty fictional Saffron Coast tenant. Never send mail or create bank data.
import { loadConfig } from '../src/config.js';
import { createPools } from '../src/db/pool.js';
import { withTx, audit } from '../src/db/tx.js';
import { randomUUID } from 'node:crypto';
const cfg=loadConfig(process.env); if(cfg.NODE_ENV==='production' || process.env.DEMO_FIXTURE!=='saffron-coast-demo') throw Error('Requires explicit demo fixture opt-in outside production');
const pools=createPools(cfg);
try {
const who=await pools.auth.query(`select t.id as tid,m.user_id as uid,m.employee_id as eid from kernel.tenant t join kernel.membership m on m.tenant_id=t.id where t.slug='saffron-coast-demo' and t.name='Saffron Coast Logistics' and m.email='owner@saffron-coast.example'`);
if(who.rowCount!==1) throw Error('Register the demo company and owner first');
const {tid,uid,eid}=who.rows[0]; const ctx={tenantId:tid,userId:uid,employeeId:eid};
await withTx(pools.app,ctx,async db=>{
const q=(s:string,v:unknown[]=[])=>db.query(s,v); await q('select pg_advisory_xact_lock(hashtext($1))',[tid]);
if((await q('select count(*)::int as n from people.employee where tenant_id=$1',[tid])).rows[0].n!==1) throw Error('Refusing to modify a populated tenant');
const root=(await q("select id from people.org_unit where tenant_id=$1 and code='ROOT'",[tid])).rows[0].id;
const locations=['Dubai','Abu Dhabi','Sharjah','Al Ain','Ajman','Ras Al Khaimah','Fujairah','Umm Al Quwain','Jebel Ali'];
const first='Mina Amir Salma Dev Iman Lina Theo Yusuf Priya Omar Nadia Milan Maya Carlos Zoya Hamza Sara Rohan Meera Lena Arjun Tarek Elena Kiran Noah Mariam Hana Ilyas Riya Tariq Leila Sami'.split(' ');
const last='Azmi Ramos Anand Salem Malik Haddad Pinto Mistry Abbas Perera Noor Darya Verma Saidi Kader Fares Joseph Basri Nouri Mathew Khan Duarte Naidu George Issa Raza Sethi Mori Hadi Morel Saleh Vela'.split(' ');
const jobs=['Dispatch Coordinator','Warehouse Planner','Fleet Technician','Client Services Officer','Logistics Analyst','Accounts Associate','People Operations Specialist','Inventory Controller'];
let n=0; const data:any[]=[];
for(const [i,loc] of locations.entries()){
const unit=(await q('insert into people.org_unit(tenant_id,parent_id,code,name) values($1,$2,$3,$4) returning id',[tid,root,'BR'+(i+1),loc])).rows[0].id;
const count=[146,124,105,91,80,74,67,58,55][i]!; const lead=i===0?eid:randomUUID();
for(let j=0;j<count;j++) { n++; const a=(n*419+57)%1024; const number='E'+String(n).padStart(4,'0');
if(n===1){await q("update people.employee set org_unit_id=$1,hire_date='2022-01-10',job_title='Managing Director' where tenant_id=$2 and id=$3",[unit,tid,eid]);continue;}
data.push({id:j===0?lead:randomUUID(),num:number,first:first[a%32],last:last[Math.floor(a/32)],email:'staff'+n+'@saffron-coast.example',unit,manager:j===0?eid:lead,title:j===0?'Branch Manager':jobs[(n*7+i)%jobs.length],hire:`202${2+n%4}-${String(1+n%12).padStart(2,'0')}-${String(1+n%27).padStart(2,'0')}`,kind:n%11===0?'part_time':'full_time'});
}}
if(n!==800) throw Error('Headcount mismatch');
await q(`insert into people.employee(id,tenant_id,employee_no,first_name,last_name,work_email,org_unit_id,manager_id,job_title,hire_date,employment_type) select id,$1,num,first,last,email,unit,manager,title,hire,kind from jsonb_to_recordset($2::jsonb) as x(id uuid,num text,first text,last text,email text,unit uuid,manager uuid,title text,hire date,kind text)`,[tid,JSON.stringify(data)]);
await q(`insert into people.compensation(tenant_id,employee_id,valid_during,basic_minor,housing_minor,transport_minor,currency,reason,recorded_by) select $1,id,daterange(hire_date,null,'[)'),case when job_title in ('Branch Manager','Managing Director') then 1700000 else 450000+substring(employee_no from 2)::int%90*7000 end,180000,40000,'AED','Fictional demo offer',$2 from people.employee where tenant_id=$1`,[tid,uid]);
await q(`insert into tm.leave_ledger(tenant_id,employee_id,leave_type_id,delta_x1000,reason,effective_date) select $1,e.id,l.id,30000,'Synthetic opening balance','2026-01-01' from people.employee e join tm.leave_type l on l.tenant_id=e.tenant_id and l.code='ANNUAL' where e.tenant_id=$1`,[tid]);
const sh=(await q(`insert into tm.shift(tenant_id,name,start_time,end_time) values($1,'Branch day shift','08:00','17:00') returning id`,[tid])).rows[0].id;
await q(`insert into tm.shift_assignment(tenant_id,employee_id,shift_id,valid_during) select $1,id,$2,daterange(hire_date,null,'[)') from people.employee where tenant_id=$1`,[tid,sh]);
await audit(db,ctx,'demo.workforce_seeded','tenant',tid,{synthetic:true,branches:9,employees:800});
},['hr','time','payroll']); console.log('Committed 9 branches / 800 staff, compensation, annual leave and shifts.');
}finally{await pools.end();}
