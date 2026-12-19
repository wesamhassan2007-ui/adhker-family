// خادم تطبيق أذكار العائلة: الدخول، الصلاحيات، حفظ البيانات، والصور.
// لا توجد أي كلمة سر أو مفتاح داخل هذا الملف.
import {MEMBERS,isAdmin,normalize,empty,runAction,viewFor,ActError,isObj} from '../public/logic.js';
import {vaultRoute,VAULT_MEMBERS} from './vault.js';
import {SCHEMA} from './schema.js';

const SESSION_DAYS=120;
const COOKIE='__Host-fam';
const PBKDF2_ITER=100000;
const MAX_BODY=8*1024*1024;
const enc=new TextEncoder();

const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const fromB64u=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
async function sha256(s){return b64u(await crypto.subtle.digest('SHA-256',enc.encode(s)))}
async function pbkdf2(pw,salt,iter){const key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);return b64u(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},key,256))}
async function hashPw(pw){const salt=rand(16);return `pbkdf2$${PBKDF2_ITER}$${b64u(salt)}$${await pbkdf2(pw,salt,PBKDF2_ITER)}`}
function sameStr(a,b){if(a.length!==b.length)return false;let r=0;for(let i=0;i<a.length;i++)r|=a.charCodeAt(i)^b.charCodeAt(i);return r===0}
async function checkPw(pw,stored){if(!stored)return false;const [alg,it,salt,hash]=stored.split('$');if(alg!=='pbkdf2')return false;return sameStr(await pbkdf2(pw,fromB64u(salt),Number(it)),hash)}

const SEC_HEADERS={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
function json(data,status=200,extra={}){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8',...SEC_HEADERS,...extra}})}
const err=(msg,status=400)=>json({error:msg},status);

function getCookie(req,name){const c=req.headers.get('Cookie')||'';for(const part of c.split(/;\s*/)){const i=part.indexOf('=');if(i>0&&part.slice(0,i)===name)return part.slice(i+1)}return null}
const sessionCookie=(token,maxAge)=>`${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${maxAge}`;

async function readJson(req){const len=Number(req.headers.get('Content-Length')||0);if(len>MAX_BODY)throw new ActError('الملف كبير جداً',413);const text=await req.text();if(text.length>MAX_BODY)throw new ActError('الملف كبير جداً',413);try{const v=JSON.parse(text||'{}');return isObj(v)?v:{}}catch{throw new ActError('طلب غير صحيح')}}

async function audit(env,who,what){try{await env.DB.prepare('INSERT INTO audit(t,who,what) VALUES(?,?,?)').bind(Date.now(),who||null,what).run()}catch{}}

async function currentMember(req,env){
  const token=getCookie(req,COOKIE);if(!token||token.length>100)return null;
  const id=await sha256(token);const now=Date.now();
  const row=await env.DB.prepare('SELECT name,exp FROM sessions WHERE id=?').bind(id).first();
  if(!row||row.exp<now||!MEMBERS.includes(row.name))return null;
  // تمديد الجلسة إذا مضى أكثر من يوم على آخر تمديد
  if(row.exp-now<(SESSION_DAYS-1)*864e5)await env.DB.prepare('UPDATE sessions SET exp=? WHERE id=?').bind(now+SESSION_DAYS*864e5,id).run();
  return row.name;
}
async function startSession(env,name,req){
  const token=b64u(rand(32)),now=Date.now();
  await env.DB.prepare('INSERT INTO sessions(id,name,exp,created,ua) VALUES(?,?,?,?,?)').bind(await sha256(token),name,now+SESSION_DAYS*864e5,now,(req.headers.get('User-Agent')||'').slice(0,160)).run();
  await env.DB.prepare('DELETE FROM sessions WHERE exp<?').bind(now).run();
  return json({ok:true,name,admin:isAdmin(name)},200,{'Set-Cookie':sessionCookie(token,SESSION_DAYS*86400)});
}

// حماية من التخمين: 5 محاولات خاطئة للشخص = قفل 15 دقيقة، و30 محاولة من نفس الجهاز بالساعة
async function ipBlocked(env,ip){const r=await env.DB.prepare('SELECT n,until FROM ip_fails WHERE ip=?').bind(ip).first();return r&&r.until>Date.now()&&r.n>=30}
async function ipFail(env,ip){const now=Date.now();await env.DB.prepare('INSERT INTO ip_fails(ip,n,until) VALUES(?,1,?) ON CONFLICT(ip) DO UPDATE SET n=CASE WHEN until<? THEN 1 ELSE n+1 END, until=CASE WHEN until<? THEN ? ELSE until END').bind(ip,now+36e5,now,now,now+36e5).run()}

async function login(req,env){
  const {name,password}=await readJson(req);const ip=req.headers.get('CF-Connecting-IP')||'local';
  if(!MEMBERS.includes(name)||typeof password!=='string'||password.length>200)return err('اختر الاسم واكتب كلمة السر');
  if(await ipBlocked(env,ip))return err('محاولات كثيرة. انتظر ساعة.',429);
  const m=await env.DB.prepare('SELECT pw,fails,locked_until FROM members WHERE name=?').bind(name).first();
  if(!m)return err('غير معروف',400);
  if(m.locked_until>Date.now())return err('محاولات كثيرة لهذا الاسم. جرّب بعد '+Math.ceil((m.locked_until-Date.now())/6e4)+' دقيقة.',429);
  if(!m.pw)return err('لم تُعيَّن كلمة سر لـ'+name+' بعد. اطلب من بابا أو ماما رمز أول دخول.',400);
  if(!(await checkPw(password,m.pw))){
    const fails=(m.fails||0)+1;
    await env.DB.prepare('UPDATE members SET fails=?,locked_until=? WHERE name=?').bind(fails>=5?0:fails,fails>=5?Date.now()+15*6e4:0,name).run();
    await ipFail(env,ip);await audit(env,name,'login-fail');
    return err('كلمة السر غير صحيحة',401);
  }
  await env.DB.prepare('UPDATE members SET fails=0,locked_until=0 WHERE name=?').bind(name).run();
  await audit(env,name,'login');
  return startSession(env,name,req);
}
function pwProblem(p){if(typeof p!=='string'||p.length<6)return 'كلمة السر 6 أحرف على الأقل';if(p.length>100)return 'كلمة السر طويلة جداً';return ''}
async function setup(req,env){
  const {name,code,password}=await readJson(req);const ip=req.headers.get('CF-Connecting-IP')||'local';
  if(!MEMBERS.includes(name)||typeof code!=='string')return err('اختر الاسم واكتب الرمز');
  const pp=pwProblem(password);if(pp)return err(pp);
  if(await ipBlocked(env,ip))return err('محاولات كثيرة. انتظر ساعة.',429);
  const m=await env.DB.prepare('SELECT setup,setup_exp FROM members WHERE name=?').bind(name).first();
  const clean=code.replace(/[\s-]/g,'').toUpperCase();
  if(!m||!m.setup||m.setup_exp<Date.now()||!sameStr(await sha256(clean),m.setup)){await ipFail(env,ip);await audit(env,name,'setup-fail');return err('الرمز غير صحيح أو انتهت مدته',401)}
  await env.DB.batch([
    env.DB.prepare('UPDATE members SET pw=?,setup=NULL,setup_exp=0,fails=0,locked_until=0 WHERE name=?').bind(await hashPw(password),name),
    env.DB.prepare('DELETE FROM sessions WHERE name=?').bind(name)
  ]);
  await audit(env,name,'password-set');
  return startSession(env,name,req);
}
async function changePassword(req,env,me){
  const {old,password}=await readJson(req);const pp=pwProblem(password);if(pp)return err(pp);
  const m=await env.DB.prepare('SELECT pw FROM members WHERE name=?').bind(me).first();
  if(!(await checkPw(String(old||''),m.pw)))return err('كلمة السر الحالية غير صحيحة',401);
  await env.DB.prepare('UPDATE members SET pw=? WHERE name=?').bind(await hashPw(password),me).run();
  await audit(env,me,'password-change');return json({ok:true});
}
const CODE_ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
async function makeSetupCode(env,name,by){
  const bytes=rand(10);let code='';for(const b of bytes)code+=CODE_ABC[b%CODE_ABC.length];
  await env.DB.prepare('UPDATE members SET setup=?,setup_exp=? WHERE name=?').bind(await sha256(code),Date.now()+48*36e5,name).run();
  await audit(env,by,'setup-code:'+name);
  return code.slice(0,5)+'-'+code.slice(5);
}

// ===== البيانات =====
async function loadState(env){const r=await env.DB.prepare('SELECT data,v FROM state WHERE id=1').first();return r?{state:JSON.parse(r.data),v:r.v}:{state:null,v:0}}
async function act(req,env,me){
  const {name,args}=await readJson(req);
  for(let attempt=0;attempt<6;attempt++){
    const cur=await loadState(env);
    if(!cur.state)return err('البيانات لم تُنقل بعد. يدخل بابا أو ماما وينقلانها أولاً.',409);
    const {state,result}=runAction(cur.state,me,String(name||''),args);
    const v=cur.v+1;
    const res=await env.DB.prepare('UPDATE state SET data=?,v=?,updated=? WHERE id=1 AND v=?').bind(JSON.stringify(state),v,Date.now(),cur.v).run();
    if(res.meta.changes===1)return json({ok:true,v,state:viewFor(state,me),result});
  }
  return err('ازدحام، حاول مرة ثانية',503);
}

// ===== الصور =====
const IMG_RE=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
async function mediaRoute(req,env,me,name){
  if(name==='avatars'||name==='family'){
    if(req.method==='GET'){const r=await env.DB.prepare('SELECT data FROM media WHERE name=?').bind(name).first();return json(r?JSON.parse(r.data):{})}
    if(!isAdmin(me))return err('الصور يعدّلها بابا وماما فقط',403);
    const body=await readJson(req);
    if(name==='family'){if(body.img!==null&&!(typeof body.img==='string'&&IMG_RE.test(body.img)&&body.img.length<1e6))return err('صورة غير صحيحة');
      await env.DB.prepare('INSERT INTO media(name,owner,data,updated) VALUES(?,?,?,?) ON CONFLICT(name) DO UPDATE SET data=excluded.data,updated=excluded.updated').bind('family',me,JSON.stringify({img:body.img}),Date.now()).run();return json({ok:true})}
    const {member,img}=body;if(!MEMBERS.includes(member))return err('غير معروف');if(img!==null&&!(typeof img==='string'&&IMG_RE.test(img)&&img.length<4e5))return err('صورة غير صحيحة');
    const cur=await env.DB.prepare('SELECT data FROM media WHERE name=?').bind('avatars').first();const map=cur?JSON.parse(cur.data):{};
    if(img===null)delete map[member];else map[member]=img;
    await env.DB.prepare('INSERT INTO media(name,owner,data,updated) VALUES(?,?,?,?) ON CONFLICT(name) DO UPDATE SET data=excluded.data,updated=excluded.updated').bind('avatars',me,JSON.stringify(map),Date.now()).run();
    return json({ok:true});
  }
  const m=/^c_([a-z0-9]{6,24})$/.exec(name);if(!m)return err('غير موجود',404);
  if(req.method==='GET'){const r=await env.DB.prepare('SELECT owner,data FROM media WHERE name=?').bind(name).first();if(!r)return err('الشهادة غير موجودة',404);if(r.owner!==me&&!isAdmin(me))return err('غير مسموح',403);return json(JSON.parse(r.data))}
  const {img}=await readJson(req);if(!(typeof img==='string'&&IMG_RE.test(img)&&img.length<1e6))return err('صورة غير صحيحة');
  const exists=await env.DB.prepare('SELECT 1 FROM media WHERE name=?').bind(name).first();if(exists)return err('موجودة من قبل',409);
  await env.DB.prepare('INSERT INTO media(name,owner,data,updated) VALUES(?,?,?,?)').bind(name,me,JSON.stringify({img}),Date.now()).run();
  return json({ok:true});
}

// ===== النقل من Firebase والنسخ الاحتياطي =====
async function importData(req,env,me){
  const body=await readJson(req);
  const cur=await loadState(env);
  if(cur.state&&body.force!==true)return err('البيانات موجودة. للاستبدال أكّد الاستعادة.',409);
  if(!isObj(body.state)||!Array.isArray(body.state.goals))return err('ملف غير صحيح');
  const state=normalize(body.state);delete state.pins;state.pins={};
  if(typeof body.legacyUid==='string'&&body.legacyUid.length<80)state.settings.legacyUid=body.legacyUid;
  const stmts=[cur.state
    ?env.DB.prepare('UPDATE state SET data=?,v=v+1,updated=? WHERE id=1').bind(JSON.stringify(state),Date.now())
    :env.DB.prepare('INSERT INTO state(id,data,v,updated) VALUES(1,?,1,?)').bind(JSON.stringify(state),Date.now())];
  const put=(name,owner,data)=>env.DB.prepare('INSERT INTO media(name,owner,data,updated) VALUES(?,?,?,?) ON CONFLICT(name) DO UPDATE SET data=excluded.data,owner=excluded.owner,updated=excluded.updated').bind(name,owner,JSON.stringify(data),Date.now());
  const avatars={};if(isObj(body.avatars))for(const [k,v] of Object.entries(body.avatars))if(MEMBERS.includes(k)&&typeof v==='string'&&IMG_RE.test(v))avatars[k]=v;
  stmts.push(put('avatars',me,avatars));
  stmts.push(put('family',me,{img:typeof body.family==='string'&&IMG_RE.test(body.family)?body.family:null}));
  let certs=0;
  if(isObj(body.certs))for(const [id,img] of Object.entries(body.certs)){if(!/^[a-z0-9]{6,24}$/.test(id)||typeof img!=='string'||!IMG_RE.test(img))continue;const sub=state.subs.find(x=>x.cert===id);stmts.push(put('c_'+id,sub?sub.m:me,{img}));certs++}
  await env.DB.batch(stmts);
  await audit(env,me,(cur.state?'restore':'import')+' certs='+certs);
  return json({ok:true,certs});
}
async function exportData(env,me){
  const cur=await loadState(env);const rows=(await env.DB.prepare('SELECT name,owner,data FROM media').all()).results;
  const out={format:'adhker-family-backup',version:1,exportedAt:new Date().toISOString(),state:cur.state,avatars:{},family:null,certs:{}};
  for(const r of rows){const d=JSON.parse(r.data);if(r.name==='avatars')out.avatars=d;else if(r.name==='family')out.family=d.img||null;else if(r.name.startsWith('c_'))out.certs[r.name.slice(2)]=d.img}
  await audit(env,me,'export');
  return json(out,200,{'Content-Disposition':`attachment; filename="adhkar-backup-${new Date().toISOString().slice(0,10)}.json"`});
}

async function membersInfo(env){
  const rows=(await env.DB.prepare('SELECT m.name,m.pw IS NOT NULL AS has_pw,m.setup_exp,(SELECT COUNT(*) FROM sessions s WHERE s.name=m.name AND s.exp>? AND substr(s.id,1,2)<>?) AS devices FROM members m').bind(Date.now(),'h:').all()).results;
  return json(MEMBERS.map(n=>{const r=rows.find(x=>x.name===n)||{};return{name:n,hasPassword:!!r.has_pw,codeActive:(r.setup_exp||0)>Date.now(),devices:r.devices||0}}));
}

async function api(req,env,url){
  const path=url.pathname.slice(4);const method=req.method;
  if(method!=='GET'){
    // حماية من الطلبات المزوّرة من مواقع أخرى
    const origin=req.headers.get('Origin');if(origin&&origin!==url.origin)return err('غير مسموح',403);
    if(req.headers.get('X-Fam')!=='1')return err('غير مسموح',403);
  }
  if(path==='/login'&&method==='POST')return login(req,env);
  if(path==='/setup'&&method==='POST')return setup(req,env);
  if(path==='/logout'&&method==='POST'){const t=getCookie(req,COOKIE);if(t)await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(await sha256(t)).run();return json({ok:true},200,{'Set-Cookie':sessionCookie('',0)})}
  const me=await currentMember(req,env);
  if(!me)return err('سجّل الدخول',401);
  if(path==='/me')return json({name:me,admin:isAdmin(me)});
  if(path==='/password'&&method==='POST')return changePassword(req,env,me);
  // فتح «مشروعي للتفوق» بلا كلمة سر: رابط لمرة وحدة بيخلص بعد دقيقة. id بيبلّش بـ h: فما بينفع كجلسة هون.
  if(path==='/handoff/tafawuq'&&method==='POST'){
    const t=b64u(rand(32)),now=Date.now();
    await env.DB.prepare('INSERT INTO sessions(id,name,exp,created,ua) VALUES(?,?,?,?,?)').bind('h:'+await sha256(t),me,now+6e4,now,'handoff:tafawuq').run();
    await audit(env,me,'handoff:tafawuq');
    return json({url:(env.TAFAWUQ_URL||'https://tafawuq-study.wesamhassan2007.workers.dev')+'/#h='+t});
  }
  if(path==='/state'&&method==='GET'){
    const r=await env.DB.prepare('SELECT v FROM state WHERE id=1').first();
    const who={name:me,admin:isAdmin(me)};
    if(!r)return json({v:0,state:null,empty:true,me:who});
    if(url.searchParams.get('v')===String(r.v))return json({v:r.v,same:true});
    const cur=await loadState(env);return json({v:cur.v,state:viewFor(cur.state,me),me:who});
  }
  if(path==='/act'&&method==='POST')return act(req,env,me);
  const mm=/^\/media\/([A-Za-z0-9_]+)$/.exec(path);
  if(mm&&(method==='GET'||method==='PUT'))return mediaRoute(req,env,me,mm[1]);
  if(path.startsWith('/vault'))return vaultRoute(req,env,me,path.slice(6),{json,err,readJson,audit});
  // ===== الإدارة =====
  if(path.startsWith('/admin/')){
    if(!isAdmin(me))return err('لبابا وماما فقط',403);
    if(path==='/admin/members'&&method==='GET')return membersInfo(env);
    if(path==='/admin/setup-code'&&method==='POST'){const {name}=await readJson(req);if(!MEMBERS.includes(name))return err('غير معروف');return json({code:await makeSetupCode(env,name,me),hours:48})}
    if(path==='/admin/signout'&&method==='POST'){const {name}=await readJson(req);if(!MEMBERS.includes(name))return err('غير معروف');await env.DB.prepare('DELETE FROM sessions WHERE name=?').bind(name).run();await audit(env,me,'signout:'+name);return json({ok:true})}
    if(path==='/admin/import'&&method==='POST')return importData(req,env,me);
    if(path==='/admin/export'&&method==='GET')return exportData(env,me);
    if(path==='/admin/audit'&&method==='GET')return json((await env.DB.prepare('SELECT t,who,what FROM audit ORDER BY t DESC LIMIT 60').all()).results);
  }
  return err('غير موجود',404);
}

// تجهيز القاعدة مرة لكل نسخة من الخادم: إنشاء الجداول إن لم تكن موجودة،
// ورمز أول دخول لبابا (مرة واحدة فقط) من بصمة BOOTSTRAP_HASH. البصمة لا تكشف الرمز.
let ready=null;
const SCHEMA_ID=String(SCHEMA.join('|').split('').reduce((h,ch)=>(h*31+ch.charCodeAt(0))|0,7));
async function ensureDb(env){
  if(!ready)ready=(async()=>{
    // القاعدة جاهزة من قبل؟ سؤال واحد خفيف بدل إنشاء كل الجداول (فتح أسرع)
    try{const r=await env.DB.prepare("SELECT v FROM meta WHERE k='schema'").first();if(r&&r.v===SCHEMA_ID)return}catch{}
    await env.DB.batch(SCHEMA.map(s=>env.DB.prepare(s)));
    const h=env.BOOTSTRAP_HASH;
    if(typeof h==='string'&&h.length>20){
      const done=await env.DB.prepare("SELECT v FROM meta WHERE k='bootstrap'").first();
      if(!done){
        await env.DB.batch([
          env.DB.prepare("UPDATE members SET setup=?,setup_exp=? WHERE name='بابا' AND pw IS NULL AND setup IS NULL").bind(h,Date.now()+7*864e5),
          env.DB.prepare("INSERT OR IGNORE INTO meta(k,v) VALUES('bootstrap',?)").bind(String(Date.now()))
        ]);
      }
    }
    await env.DB.prepare("INSERT OR REPLACE INTO meta(k,v) VALUES('schema',?)").bind(SCHEMA_ID).run();
  })().catch(e=>{ready=null;throw e});
  return ready;
}

export default {
  async fetch(req,env){
    const url=new URL(req.url);
    if(url.pathname.startsWith('/api/')||url.pathname==='/vault'||url.pathname.startsWith('/vault/'))await ensureDb(env);
    if(url.pathname.startsWith('/api/')){
      try{return await api(req,env,url)}
      catch(e){if(e instanceof ActError)return err(e.message,e.status);console.error(e);return err('خطأ في الخادم',500)}
    }
    // خزانة الوثائق: الصفحة نفسها لا تُفتح إلا لبابا وماما
    if(url.pathname==='/vault'||url.pathname.startsWith('/vault/')){
      let me=null;try{me=await currentMember(req,env)}catch{}
      if(!me||!VAULT_MEMBERS.includes(me))return Response.redirect(url.origin+'/?vault=denied',302);
      const res=await env.ASSETS.fetch(req);const h=new Headers(res.headers);
      for(const [k,v] of Object.entries(SEC_HEADERS))h.set(k,v);
      h.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; frame-src blob:; object-src blob:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
      return new Response(res.body,{status:res.status,headers:h});
    }
    return env.ASSETS.fetch(req);
  }
};

