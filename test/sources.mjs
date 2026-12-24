// تقسيم نقاط كل ولد بين الأذكار و«مشروعي للتفوق»: node test/sources.mjs
import assert from 'node:assert/strict';
import {empty,normalize,runAction,pointsBySource} from '../public/logic.js';
const m='علي',src=s=>pointsBySource(s,m);
const study=(s,day,d)=>{s.points[m]=(s.points[m]||0)+d;const e=s.ledger.find(x=>x.k==='study'&&x.day===day);if(e)e.d+=d;else s.ledger.unshift({id:'tafawuq-'+day+'-'+m,day,m,d,r:'📚',k:'study'})};
let s=empty();s.points[m]=300;
assert.deepEqual(src(normalize(s)),{adhkar:300,study:0,total:300});
study(s,'2026-12-22',50);study(s,'2026-12-22',70);study(s,'2026-12-23',30);
assert.deepEqual(src(normalize(s)),{adhkar:300,study:150,total:450});
s=normalize(normalize(s));assert.deepEqual(src(s),{adhkar:300,study:150,total:450}); // ما في عدّ مرتين
// السجل بيمتلي وسطور الدراسة بتطلع منه، والمجموع بيضل
for(let i=0;i<401;i++)s=runAction(s,'بابا','manualPts',{m,n:1,sign:1,r:'x'}).state;
assert(!s.ledger.some(e=>e.k==='study'));assert.deepEqual(src(s),{adhkar:701,study:150,total:851});
// الصرف: من الأذكار أول وبعدها من الدراسة
s=runAction(s,'بابا','payout',{m,cents:80}).state;assert.deepEqual(src(s),{adhkar:0,study:51,total:51});
s=runAction(s,'بابا','manualPts',{m,n:51,sign:-1,r:'x'}).state;assert.deepEqual(src(s),{adhkar:0,study:0,total:0});
study(s,'2026-12-24',100);s=normalize(s);s=runAction(s,'بابا','manualPts',{m,n:60,sign:1,r:'x'}).state;
assert.deepEqual(src(s),{adhkar:60,study:100,total:160});
s=runAction(s,'بابا','manualPts',{m,n:200,sign:-1,r:'x'}).state;assert.deepEqual(src(s),{adhkar:-40,study:0,total:-40});
console.log('✓ تقسيم النقاط صحيح');
