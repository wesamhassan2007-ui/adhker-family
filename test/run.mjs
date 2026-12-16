// اختبار الصلاحيات والأمان على نسخة محلية: node test/run.mjs http://127.0.0.1:8787
import {execSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const BASE=process.argv[2]||'http://127.0.0.1:8787';
let pass=0,failN=0;const ok=(c,msg)=>{if(c){pass++;console.log('✓',msg)}else{failN++;console.log('✗',msg)}};
class Client{constructor(){this.cookie=''}
 async req(path,{method='GET',body,raw,headers={},fam=true}={}){const h={...headers};if(fam)h['X-Fam']='1';if(this.cookie)h.Cookie=this.cookie;if(body!==undefined){h['Content-Type']='application/json';raw=JSON.stringify(body)}
  const r=await fetch(BASE+path,{method,headers:h,body:raw,redirect:'manual'});const sc=r.headers.get('set-cookie');if(sc){const m=/__Host-fam=([^;]*)/.exec(sc);if(m)this.cookie=m[1]?'__Host-fam='+m[1]:''}
  const ct=r.headers.get('content-type')||'';const data=ct.includes('json')?await r.json():await r.arrayBuffer();return {status:r.status,data,headers:r.headers}}}
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function setCode(name,code){const hash=createHash('sha256').update(code).digest('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 execSync(`npx wrangler d1 execute adhker-family --local --command "UPDATE members SET setup='${hash}', setup_exp=${Date.now()+36e5}, pw=NULL, fails=0, locked_until=0 WHERE name='${name}'"`,{stdio:'ignore',env:{...process.env,WRANGLER_SEND_METRICS:'false'}})}
await fetch(BASE+"/api/me").catch(()=>{}); // ينشئ الجداول عند أول طلب
execSync(`npx wrangler d1 execute adhker-family --local --command "DELETE FROM state; DELETE FROM media; DELETE FROM sessions; DELETE FROM ip_fails; DELETE FROM vault_parts; DELETE FROM vault_versions;"`,{stdio:'ignore'});
const names=['بابا','ماما','علي','يسرى','زهراء','بتول'];const C={};
for(const [i,n] of names.entries()){setCode(n,'TESTCODE'+ABC[i]+ABC[i]);}
// 1) الدخول
const anon=new Client();
ok((await anon.req('/api/state')).status===401,'بدون دخول: البيانات ممنوعة');
ok((await anon.req('/api/login',{method:'POST',body:{name:'بابا',password:'whatever1'}})).status===400,'لا يمكن الدخول قبل تعيين كلمة السر');
ok((await anon.req('/api/setup',{method:'POST',body:{name:'بابا',code:'WRONGCODE1',password:'secret-baba'}})).status===401,'رمز خاطئ مرفوض');
for(const [i,n] of names.entries()){C[n]=new Client();const r=await C[n].req('/api/setup',{method:'POST',body:{name:n,code:'TESTC-ODE'+ABC[i]+ABC[i],password:'pass-'+i+'-xyz'}});ok(r.status===200,'تعيين كلمة سر '+n)}
ok((await anon.req('/api/setup',{method:'POST',body:{name:'علي',code:'TESTC-ODECC',password:'hacker123'}})).status===401,'الرمز يُستعمل مرة واحدة فقط');
// 2) نقل البيانات (أول مرة) – الأولاد ممنوعون
const old={goals:[{id:'s',name:'الصلاة على محمد وآل محمد',target:100,unit:'مرة',frequency:'يومي',members:names,owner:'بابا'}],pins:{'بابا':'1234','علي':'0000'},points:{'علي':120,'ماما':40},qada:{'ماما':{owed:30,c:{},pd:0},'علي':{owed:10,c:{},pd:0}},phones:{'بابا':'+22501020304'},ledger:[],familyTotal:500,settings:{}};
ok((await C['علي'].req('/api/admin/import',{method:'POST',body:{state:old}})).status===403,'علي لا يستطيع نقل/استبدال البيانات');
ok((await C['بابا'].req('/api/admin/import',{method:'POST',body:{state:old,avatars:{'علي':'data:image/jpeg;base64,AAAA'},legacyUid:'u1'}})).status===200,'بابا نقل البيانات');
ok((await C['بابا'].req('/api/admin/import',{method:'POST',body:{state:old}})).status===409,'لا استبدال بالخطأ بدون تأكيد');
let st=(await C['علي'].req('/api/state')).data;
ok(st.state&&st.state.points['علي']===120,'البيانات وصلت كما هي (نقاط علي 120)');
ok(!st.state.pins||Object.keys(st.state.pins).length===0,'رموز PIN القديمة حُذفت');
ok(Object.keys(st.state.qada).join()==='علي','قضاء الصلاة: علي يرى قضاءه فقط');
ok(Object.keys(st.state.phones).length===0,'الأولاد لا يرون أرقام الهواتف');
ok(Object.keys((await C['ماما'].req('/api/state')).data.state.phones).length===1,'الأهل يرون أرقام الهواتف');
// 3) الصلاحيات
let r=await C['علي'].req('/api/act',{method:'POST',body:{name:'count',args:{gid:'s',n:100}}});
ok(r.status===200&&r.data.state.points['علي']===140,'علي أتمّ ذكره ونال 10 + 10 (كل أذكار اليوم)');
for(const [a,args] of [['manualPts',{m:'علي',n:1000,sign:1,r:'x'}],['payout',{m:'علي',cents:100}],['walletGift',{to:'all'}],['behave',{m:'علي',bid:'b1'}],['saveGoal',{name:'x',target:1,unit:'مرة',frequency:'يومي',members:['علي'],pts:9999}],['addTask',{title:'x',m:'علي',type:'once',pts:1000}],['phones',{phones:{}}],['toggleSurah',{m:'علي',i:1,mode:'new'}]]){
 r=await C['علي'].req('/api/act',{method:'POST',body:{name:a,args}});ok(r.status===403,'علي ممنوع من: '+a)}
r=await C['ماما'].req('/api/act',{method:'POST',body:{name:'walletGift',args:{to:'all'}}});ok(r.status===403,'هدية المحفظة لبابا فقط');
r=await C['ماما'].req('/api/act',{method:'POST',body:{name:'birthday',args:{to:'يسرى',usd:100}}});ok(r.status===403,'مفاجأة عيد الميلاد لبابا فقط');
r=await C['بابا'].req('/api/act',{method:'POST',body:{name:'birthday',args:{to:'يسرى',usd:5000}}});ok(r.status===400,'مبلغ عيد الميلاد له حدّ');
{const before=(await C['يسرى'].req('/api/state')).data.state.wallet['يسرى']||0;
r=await C['بابا'].req('/api/act',{method:'POST',body:{name:'birthday',args:{to:'يسرى',usd:100}}});const bd=r.data.state.settings.birthdays['يسرى'];
ok(r.status===200&&r.data.state.wallet['يسرى']===before+100&&bd.seen===false,'بابا أضاف 100$ لمحفظة يسرى مع مفاجأة عيد الميلاد');
await C['علي'].req('/api/act',{method:'POST',body:{name:'birthdaySeen',args:{id:bd.id}}});
ok((await C['يسرى'].req('/api/state')).data.state.settings.birthdays['يسرى'].seen===false,'علي لا يستطيع إخفاء مفاجأة يسرى');
r=await C['يسرى'].req('/api/act',{method:'POST',body:{name:'birthdaySeen',args:{id:bd.id}}});
ok(r.data.state.settings.birthdays['يسرى'].seen===true&&r.data.state.wallet['يسرى']===before+100,'يسرى شافت المفاجأة مرة وحدة والمبلغ ما تكرر')}
r=await C['علي'].req('/api/act',{method:'POST',body:{name:'count',args:{gid:'s',n:1e12}}});ok(r.status===400,'أعداد غير منطقية مرفوضة');
r=await C['بابا'].req('/api/act',{method:'POST',body:{name:'manualPts',args:{m:'علي',n:5,sign:1,r:'مكافأة'}}});ok(r.status===200&&r.data.state.points['علي']===145,'بابا أضاف نقاط يدوية');
r=await C['علي'].req('/api/act',{method:'POST',body:{name:'giveStar',args:{to:'يسرى'}}});ok(r.status===200,'علي أعطى يسرى نجمة');
r=await C['علي'].req('/api/act',{method:'POST',body:{name:'qadaOwed',args:{total:20}}});const after=(await C['ماما'].req('/api/state')).data.state.qada;ok(after['ماما'].owed===30&&!after['علي'],'قضاء ماما لم يتأثر ولا تراه ماما لعلي');
for(const p of ['/api/admin/members','/api/admin/export','/api/admin/audit'])ok((await C['يسرى'].req(p)).status===403,'يسرى ممنوعة من '+p);
ok((await C['يسرى'].req('/api/admin/setup-code',{method:'POST',body:{name:'بابا'}})).status===403,'يسرى لا تستطيع إنشاء رمز لبابا');
// 4) الحماية من الطلبات المزوّرة والتخمين
ok((await C['بابا'].req('/api/act',{method:'POST',fam:false,body:{name:'settle',args:{}}})).status===403,'طلب بدون علامة التطبيق مرفوض');
ok((await C['بابا'].req('/api/act',{method:'POST',headers:{Origin:'https://evil.example'},body:{name:'settle',args:{}}})).status===403,'طلب من موقع آخر مرفوض');
const brute=new Client();let last;for(let i=0;i<6;i++)last=await brute.req('/api/login',{method:'POST',body:{name:'بتول',password:'wrong'+i}});
ok(last.status===429,'بعد 5 محاولات خاطئة يُقفل الاسم 15 دقيقة');
ok((await brute.req('/api/login',{method:'POST',body:{name:'بتول',password:'pass-5-xyz'}})).status===429,'حتى كلمة السر الصحيحة تنتظر انتهاء القفل');
// 5) خزانة الوثائق
ok((await C['علي'].req('/api/vault/versions')).status===403,'علي ممنوع من خزانة الوثائق (البيانات)');
const vp=await C['زهراء'].req('/vault/');ok(vp.status===302,'زهراء لا تستطيع فتح صفحة الخزانة');
ok((await anon.req('/vault/')).status===302,'صفحة الخزانة لا تُفتح بلا دخول');
ok((await C['بابا'].req('/vault/')).status===200,'بابا يفتح صفحة الخزانة');
const blob=new Uint8Array(2*1024*1024+123).map((_,i)=>i*7%251);const sha=createHash('sha256').update(blob).digest('hex');
let b=(await C['بابا'].req('/api/vault/begin',{method:'POST',body:{size:blob.length,parts:Math.ceil(blob.length/(900*1024)),sha,base:0}})).data;
for(let i=0;i<3;i++)await C['بابا'].req(`/api/vault/${b.id}/part/${i}`,{method:'PUT',raw:blob.subarray(i*900*1024,(i+1)*900*1024)});
ok((await C['بابا'].req(`/api/vault/${b.id}/commit`,{method:'POST'})).status===200,'بابا حفظ خزانة مشفّرة 2MB على الخادم');
const dl=await C['ماما'].req('/api/vault/latest/data');ok(createHash('sha256').update(Buffer.from(dl.data)).digest('hex')===sha,'ماما نزّلت نفس الملف بالضبط');
ok((await C['ماما'].req('/api/vault/begin',{method:'POST',body:{size:10,parts:1,sha:'0'.repeat(64),base:0}})).status===409,'لا كتابة فوق نسخة أحدث بالغلط');
ok((await C['علي'].req('/api/vault/latest/data')).status===403,'علي لا يستطيع تنزيل الخزانة المشفّرة');
// 6) النسخ الاحتياطي والخروج
const ex=await C['بابا'].req('/api/admin/export');ok(ex.status===200&&ex.data.format==='adhker-family-backup'&&ex.data.avatars['علي'],'تنزيل نسخة احتياطية كاملة');
ok((await C['ماما'].req('/api/admin/signout',{method:'POST',body:{name:'يسرى'}})).status===200,'ماما أخرجت يسرى من أجهزتها');
ok((await C['يسرى'].req('/api/state')).status===401,'يسرى خرجت فعلاً');
await C['علي'].req('/api/logout',{method:'POST'});ok((await C['علي'].req('/api/state')).status===401,'تسجيل الخروج يعمل');
console.log(`\n${pass} نجح، ${failN} فشل`);process.exit(failN?1:0);
