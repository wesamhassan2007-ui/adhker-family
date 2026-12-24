// منطق التطبيق المشترك بين المتصفح والخادم. الخادم يشغّل نفس القواعد فلا يمكن تجاوزها من المتصفح.
// ===== الإعدادات =====
const ADMINS=['بابا','ماما'];
const MEMBERS=['بابا','ماما','علي','يسرى','زهراء','بتول'];
const KIDS=MEMBERS.filter(m=>!ADMINS.includes(m));
const WALLET_MEMBERS=[...KIDS,'ماما'];
const EMOJI={'بابا':'👨','ماما':'🌷','علي':'👦','يسرى':'🌸','زهراء':'🌼','بتول':'🌺'};
const KEY='family_adhkar_v1',TZ='Africa/Abidjan',LAST='adhkar_last_member';
const RAJAB_MEMBERS=['ماما','بابا','زهراء','يسرى','علي'];
const RAJAB_POINTS=5,RAJAB_LIMIT=3,RAJAB_WINDOW=24*60*60*1000;
const rajabCalendar=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric',timeZone:TZ});
const RATE=1000;                 // كل 1000 نقطة = 1 دولار في المحفظة
const PTS={goal:10,zahra:5,allDay:10,streak:50,surah:50,stars:50};
const STAR_DAY=5,STAR_WEEK=5;
const AI_LEVELS=[[30,'فكرة صغيرة'],[75,'مشروع متوسط'],[150,'مشروع كبير متقن']];
const COURSE_LEVELS=[[100,'دورة قصيرة'],[250,'دورة متوسطة'],[500,'دورة طويلة']];
const HOME_BEHAVIORS=[
 {id:'bHomeLoudVoice',name:'صوت مرتفع في المنزل',pts:-10},
 {id:'bHitSibling',name:'ضرب أخوه',pts:-10}
];
const DEFAULT_BEHAVIORS=[
 {id:'b1',name:'استيقظ وحده للمدرسة',pts:10},{id:'b2',name:'استيقظ وحده لصلاة الصبح',pts:15},
 {id:'b3',name:'لم يستيقظ لصلاة الصبح',pts:-10},{id:'b4',name:'تأخر عن الصلاة',pts:-5},
 {id:'b5',name:'رتّب غرفته صباحاً',pts:10},{id:'b6',name:'فرش أسنانه قبل النوم',pts:5},
 {id:'b7',name:'نسي فرش أسنانه',pts:-5},{id:'b8',name:'رتّب أغراضه بعد الأكل',pts:5},
 {id:'b9',name:'التزم بالأوامر',pts:5},{id:'b10',name:'ثناء من المدرسة',pts:20},{id:'b11',name:'شكوى من المدرسة',pts:-20},...HOME_BEHAVIORS];
const SURAHS='الفاتحة،البقرة،آل عمران،النساء،المائدة،الأنعام،الأعراف،الأنفال،التوبة،يونس،هود،يوسف،الرعد،إبراهيم،الحجر،النحل،الإسراء،الكهف،مريم،طه،الأنبياء،الحج،المؤمنون،النور،الفرقان،الشعراء،النمل،القصص،العنكبوت،الروم،لقمان،السجدة،الأحزاب،سبأ،فاطر،يس،الصافات،ص،الزمر،غافر،فصلت،الشورى،الزخرف،الدخان،الجاثية،الأحقاف،محمد،الفتح،الحجرات،ق،الذاريات،الطور،النجم،القمر،الرحمن،الواقعة،الحديد،المجادلة،الحشر،الممتحنة،الصف،الجمعة،المنافقون،التغابن،الطلاق،التحريم،الملك،القلم،الحاقة،المعارج،نوح،الجن،المزمل،المدثر،القيامة،الإنسان،المرسلات،النبأ،النازعات،عبس،التكوير،الانفطار،المطففين،الانشقاق،البروج،الطارق،الأعلى،الغاشية،الفجر،البلد،الشمس،الليل،الضحى،الشرح،التين،العلق،القدر،البينة،الزلزلة،العاديات،القارعة،التكاثر،العصر،الهمزة،الفيل،قريش،الماعون،الكوثر،الكافرون،النصر،المسد،الإخلاص،الفلق،الناس'.split('،');
const ZAHRA=[{t:'اللهُ أكبر',n:34},{t:'الحمدُ لله',n:33},{t:'سبحانَ الله',n:33}],ZAHRA_TARGET=5,ZPROG='zahra_progress_v1',ZPEND='zahra_pending_v1';
const defaults=[{id:'s',name:'الصلاة على محمد وآل محمد',target:100,unit:'مرة',frequency:'يومي',members:[...MEMBERS],owner:'بابا'},{id:'i',name:'الاستغفار',target:400,unit:'مرة',frequency:'يومي',members:[...MEMBERS],owner:'بابا'},{id:'q',name:'قراءة القرآن الكريم',target:10,unit:'آيات',frequency:'يومي',members:[...MEMBERS],owner:'بابا'}];

// ===== شكل البيانات =====
const OBJ=['counts','pins','permissions','reminders','phones','points','wallet','behaviorLog','settledWeeks','quran','awarded','remindSent','settings','badges','qada','study'];
const ARR={ledger:400,stars:300,starLog:200,tasks:200,rewards:100,subs:200,behaviors:62,claims:200};
const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function empty(){return{goals:structuredClone(defaults),counts:{},pins:{},permissions:{},reminders:{},phones:{},remindSent:{},settings:{},badges:{},qada:{},study:{},points:{},wallet:{},behaviorLog:{},settledWeeks:{},quran:{},awarded:{},ledger:[],claims:[],stars:[],starLog:[],tasks:[],rewards:[],subs:[],behaviors:structuredClone(DEFAULT_BEHAVIORS),familyTotal:0,familyGoal:{title:'رحلة عائلية 🚌',target:3000,base:0}}}
function normalize(data){const base=empty();if(!isObj(data))return base;
  if(Array.isArray(data.goals))base.goals=data.goals.filter(g=>g&&typeof g==='object'&&typeof g.id==='string'&&typeof g.name==='string'&&Number.isInteger(g.target)&&g.target>0&&g.target<1e8&&Array.isArray(g.members)).slice(0,250);
  for(const f of OBJ)if(isObj(data[f]))base[f]={...data[f]};
  for(const [f,n] of Object.entries(ARR))if(Array.isArray(data[f]))base[f]=data[f].filter(isObj).slice(0,n);
  if(!base.settings.homeBehaviorsAdded){
    for(const behavior of HOME_BEHAVIORS){
      const existing=base.behaviors.find(b=>b.id===behavior.id||b.name===behavior.name);
      if(existing)base.behaviors[base.behaviors.indexOf(existing)]={...existing,pts:behavior.pts};
      else base.behaviors.push({...behavior});
    }
    base.settings.homeBehaviorsAdded=true;
  }
  if(Number.isFinite(data.familyTotal))base.familyTotal=data.familyTotal;
  if(isObj(data.familyGoal))base.familyGoal={...base.familyGoal,...data.familyGoal};
  trackStudy(base);
  return base}
// نقاط «مشروعي للتفوق» بتوصل كسطر بالسجل (k:'study') لكل ولد بكل يوم، والسجل بيحتفظ بآخر 400 سطر بس.
// لهيك منحفظ مجموعها هون: study[الولد]={days:{اليوم:النقاط},out:المصروف منها}. الصرف والخصم بينزلوا من نقاط الأذكار أول، والباقي من الدراسة.
function trackStudy(s){
  for(const e of s.ledger)if(e.k==='study'&&KIDS.includes(e.m)&&typeof e.day==='string'&&Number.isFinite(e.d)){
    const c=isObj(s.study[e.m])?s.study[e.m]:{};s.study[e.m]={...c,days:{...(isObj(c.days)?c.days:{}),[e.day]:e.d}}}
  for(const m of KIDS){const left=studyLeft(s,m),bal=Math.max(0,Number(s.points[m])||0);
    if(left>bal)s.study[m]={...s.study[m],out:(Number(s.study[m].out)||0)+left-bal}}}
function studyLeft(s,m){const c=isObj(s.study[m])?s.study[m]:{};
  return Object.values(isObj(c.days)?c.days:{}).reduce((a,n)=>a+(Number(n)||0),0)-(Number(c.out)||0)}
// رصيد الولد مقسوم حسب مصدره: adhkar + study = total دايماً
function pointsBySource(s,m){const total=Number(s.points[m])||0,study=Math.min(Math.max(0,studyLeft(s,m)),Math.max(0,total));return{adhkar:total-study,study,total}}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const isAdmin=m=>ADMINS.includes(m), isKid=m=>KIDS.includes(m);
function day(){return new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function addDays(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
function weekOf(d){const x=new Date(d+'T12:00:00Z');const n=(x.getUTCDay()+6)%7;x.setUTCDate(x.getUTCDate()-n);return x.toISOString().slice(0,10)}
function week(){return weekOf(day())}
function period(g){return g.frequency==='أسبوعي'?'W'+week():g.frequency==='مرة واحدة'?'ALL':day()}
function countKey(m,g){return [m,g.id,period(g)].join('|')}
const toNum=v=>Number(String(v??'').trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٫,]/g,'.').replace(/\s/g,'')||NaN);
function nowHM(){return new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit'}).format(new Date())}
const walletBalance=(s,m)=>Math.round((Number(s.wallet[m])||0)*RATE)+(Number(s.points[m])||0);
const walletCurrency=new Intl.NumberFormat('en-US',{
  style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:3
});
const formatBalance=units=>walletCurrency.format(units/RATE);
function logE(s,e){s.ledger.unshift({id:uid(),t:Date.now(),day:day(),...e});s.ledger=s.ledger.slice(0,ARR.ledger)}
function addPts(s,m,d,r,k){d=Math.round(Number(d)||0);if(!d||!MEMBERS.includes(m))return;
  s.familyTotal=(Number(s.familyTotal)||0)+d;logE(s,{m,d,r,k:k||''});
  if(WALLET_MEMBERS.includes(m))s.points[m]=(Number(s.points[m])||0)+d;
}
function restoreMamaPoints(s){
 if(s.settings.mamaPointsRestored)return;
 const earned=s.ledger.reduce((total,e)=>{
  if(e.m!=='ماما'||e.k==='wallet'||e.k==='payout')return total;
  return total+(Number(e.d)||0);
 },0);
 s.points['ماما']=(Number(s.points['ماما'])||0)+earned;
 s.settings.mamaPointsRestored=true;
}
function awardZahra(s,m,d){const n=Number(s.counts[[m,'zahra',d].join('|')]||0),pre='z|'+m+'|'+d+'|';
  for(let i=1;i<=n;i++)if(!((pre+i) in s.awarded)){s.awarded[pre+i]=d;addPts(s,m,PTS.zahra,'📿 تسبيحة الزهراء (ع)','zahra')}
  for(const k of Object.keys(s.awarded))if(k.startsWith(pre)&&Number(k.slice(pre.length))>n){delete s.awarded[k];addPts(s,m,-PTS.zahra,'↩️ تصحيح تسبيحة الزهراء','zahra')}}
function goalPts(g){const p=Number(g&&g.pts);return Number.isInteger(p)&&p>=0?p:PTS.goal}
const hasOrderedAdhkar=m=>m==='زهراء'||m==='بتول';
function memberGoals(s,m){
 const goals=s.goals.filter(g=>g.members.includes(m));
 if(!hasOrderedAdhkar(m))return goals;
 return [
  ...goals.filter(g=>g.id==='s').map(g=>({...g,target:100})),
  ...goals.filter(g=>g.id==='i'),
  ...goals.filter(g=>g.id!=='s'&&g.id!=='i')
 ];
}
function awardSync(s,m){const t=day(),aw=s.awarded,gs=memberGoals(s,m);
  for(const g of gs){const p=period(g),cnt=Number(s.counts[[m,g.id,p].join('|')]||0),k='g|'+m+'|'+g.id+'|'+p,should=cnt>=g.target,has=k in aw;
    if(should&&!has){const gp=goalPts(g);aw[k]=t+'|'+gp;addPts(s,m,gp,'🌿 أتمّ: '+g.name,'adhkar')}else if(!should&&has){const gp=Number(String(aw[k]).split('|')[1]??PTS.goal);delete aw[k];addPts(s,m,-(Number.isFinite(gp)?gp:PTS.goal),'↩️ تصحيح: '+g.name,'adhkar')}}
  const daily=gs.filter(g=>g.frequency==='يومي'),ak='all|'+m+'|'+t;
  const allDone=daily.length>0&&daily.every(g=>Number(s.counts[[m,g.id,t].join('|')]||0)>=g.target);
  if(allDone&&!(ak in aw)){aw[ak]=t;addPts(s,m,PTS.allDay,'🎉 أتمّ كل أذكار اليوم','adhkar')}else if(!allDone&&ak in aw){delete aw[ak];addPts(s,m,-PTS.allDay,'↩️ تصحيح: كل أذكار اليوم','adhkar')}
  const sk='streak|'+m+'|'+t;let streak=allDone;
  for(let i=1;i<7&&streak;i++)if(!(('all|'+m+'|'+addDays(t,-i)) in aw))streak=false;
  for(let i=1;i<7&&streak;i++)if(('streak|'+m+'|'+addDays(t,-i)) in aw)streak=false;
  if(streak&&!(sk in aw)){aw[sk]=t;addPts(s,m,PTS.streak,'🔥 مواظبة 7 أيام متتالية','adhkar')}else if(!allDone&&sk in aw){delete aw[sk];addPts(s,m,-PTS.streak,'↩️ تصحيح: مواظبة 7 أيام','adhkar')}
  awardZahra(s,m,t);
  const cut=addDays(t,-40);for(const k of Object.keys(aw))if(String(aw[k])<cut&&!k.includes('|ALL'))delete aw[k]}

function isRajab(now=Date.now()){
 return rajabCalendar.formatToParts(now).some(part=>part.type==='month'&&part.value==='7');
}
function recentRajabReads(s,m,now){
 const reads=s.settings.rajabReads?.[m];
 return Array.isArray(reads)?reads.filter(t=>Number.isFinite(t)&&t>now-RAJAB_WINDOW):[];
}
function awardRajabRead(s,m,now,prayer){
 const recent=recentRajabReads(s,m,now);
 if(recent.length>=RAJAB_LIMIT)return 0;
 s.settings.rajabReads={...s.settings.rajabReads,[m]:[...recent,now]};
 addPts(s,m,RAJAB_POINTS,'قراءة دعاء رجب: '+prayer,'rajab');
 if(m==='بابا')s.points[m]=(Number(s.points[m])||0)+RAJAB_POINTS;
 return recent.length+1;
}
const TTYPE={once:'مرة واحدة',daily:'يومية',weekly:'أسبوعية'};
function tKey(t){return t.type==='daily'?day():t.type==='weekly'?'W'+week():'ONCE'}
function canGive(s,from,to){
 if(!MEMBERS.includes(from)||!MEMBERS.includes(to))return 'غير معروف';
 if(from!==to&&isAdmin(to)&&!isKid(from))return 'نجوم الأهل من الأولاد';
 const today=day();
 if(s.stars.some(x=>x.from===from&&x.to===to&&x.day===today))return from===to?'أعطيت نفسك نجمة اليوم':'أعطيته نجمة اليوم';
 if(from!==to&&s.stars.filter(x=>x.to===to&&x.from!==to&&x.day===today).length>=STAR_DAY)return 'وصل لحدّ اليوم ('+STAR_DAY+')';
 return '';
}
function applyFamilyWalletGift(s,recipients){
 const counts=isObj(s.settings.walletGiftCounts)?{...s.settings.walletGiftCounts}:{};
 for(const m of recipients){
  s.wallet[m]=(Number(s.wallet[m])||0)+5;
  counts[m]=(Number(counts[m])||0)+1;
  logE(s,{m,d:0,usd:5,r:'🎁 هدية من بابا',k:'wallet'});
 }
 s.settings.walletGiftCounts=counts;
}
const BADGES=[['first','أول ذكر'],['streak7','مواظبة 7 أيام'],['zahra100','100 تسبيحة'],['fatiha','حافظ الفاتحة'],['juz30','حافظ جزء عمّ'],['stars5','5 نجوم في أسبوع'],['dollar','أول دولار'],['learner','متعلّم']];
function checkBadges(s,m){const b=isObj(s.badges[m])?{...s.badges[m]}:{};const aw=Object.keys(s.awarded);const q=s.quran[m]||{};
 const cond={first:aw.some(k=>k.startsWith('g|'+m+'|')),streak7:aw.some(k=>k.startsWith('streak|'+m+'|')),
  zahra100:Object.keys(s.counts).filter(k=>k.startsWith(m+'|zahra|')).reduce((a,k)=>a+Number(s.counts[k]||0),0)>=100,
  fatiha:!!q[0],juz30:Array.from({length:37},(_,i)=>77+i).every(i=>q[i]),stars5:s.ledger.some(e=>e.m===m&&e.k==='stars'),
  dollar:walletBalance(s,m)>=RATE||s.ledger.some(e=>e.m===m&&e.usd>0),learner:s.subs.some(x=>x.m===m&&x.status==='ok')};
 let changed=false;for(const [id] of BADGES)if(cond[id]&&!b[id]){b[id]=day();changed=true}if(changed)s.badges[m]=b}
const QP=[['fajr','الصبح'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']];
function awardQada(s,m){const q=s.qada[m];if(!q)return;const days=Math.min(...QP.map(([k])=>Number((q.c||{})[k]||0)));const prev=Number(q.pd||0);if(days!==prev){addPts(s,m,(days-prev)*5,'🤲 فعل خير','good');let log=Array.isArray(q.log)?q.log.filter(x=>x&&x.n<=days):[];const at=nowHM(),d=day();for(let n=prev+1;n<=days;n++)log.unshift({n,d,at});q.log=log.sort((a,b)=>b.n-a.n).slice(0,60);q.pd=days}}
function needsSettle(s){const w=week();return s.stars.some(x=>x.week<w&&!s.settledWeeks[x.week])}
function settle(s){const w=week();for(const wk of [...new Set(s.stars.filter(x=>x.week<w).map(x=>x.week))]){if(s.settledWeeks[wk])continue;for(const k of MEMBERS){const n=s.stars.filter(x=>x.to===k&&x.week===wk).length;if(n>=STAR_WEEK)addPts(s,k,PTS.stars,'⭐ جمع '+STAR_WEEK+' نجوم في أسبوع '+wk+(!WALLET_MEMBERS.includes(k)?' (لرصيد العائلة)':''),'stars')}s.settledWeeks[wk]=day()}s.stars=s.stars.filter(x=>x.week>=w);const cut=addDays(day(),-120);for(const k of Object.keys(s.settledWeeks))if(k<cut)delete s.settledWeeks[k]}

// ===== العمليات: كل تعديل على البيانات يمرّ من هنا، والخادم يفحص الصلاحية قبل التنفيذ =====
class ActError extends Error{constructor(msg,status=400){super(msg);this.status=status}}
const need=(c,msg,status)=>{if(!c)throw new ActError(msg,status)};
const adminOnly=me=>need(isAdmin(me),'هذه العملية لبابا وماما فقط',403);
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const str=(v,max)=>typeof v==='string'&&v.length<=max;
const DAY_RE=/^\d{4}-\d{2}-\d{2}$/;
const ACTIONS={
 count(s,me,{gid,n}){need(int(n,-1000000,1000000)&&n!==0,'العدد غير صحيح');const g=s.goals.find(x=>x.id===gid);need(g&&g.members.includes(me),'هذا الذكر ليس لك');
  const k=countKey(me,g),v=Math.max(0,Number(s.counts[k]||0)+n);need(Number.isFinite(v)&&v<=1e10,'العدد غير صحيح');s.counts[k]=v;awardSync(s,me)},
 zahraAdd(s,me,{d,n}){need(DAY_RE.test(String(d))&&d>=addDays(day(),-3)&&d<=day(),'تاريخ غير صحيح');need(int(n,1,50),'العدد غير صحيح');
  const k=[me,'zahra',d].join('|');s.counts[k]=Math.max(0,Number(s.counts[k]||0)+n);awardZahra(s,me,d)},
 zahraFix(s,me,{delta}){need(delta===1||delta===-1,'العدد غير صحيح');const t=day(),k=[me,'zahra',t].join('|');s.counts[k]=Math.max(0,Number(s.counts[k]||0)+delta);awardZahra(s,me,t)},
 reminder(s,me,{t}){need(/^([01]\d|2[0-3]):[0-5]\d$/.test(String(t)),'اختَر وقتاً صحيحاً');s.reminders[me]=t},
 toggleTask(s,me,{id}){const t=s.tasks.find(x=>x.id===id);need(t,'المهمة لم تعد موجودة');need(t.m===me||isAdmin(me),'هذه ليست مهمتك',403);t.done=isObj(t.done)?t.done:{};const k=tKey(t),p=Math.round(Number(t.pts)||0);
  if(t.done[k]){delete t.done[k];addPts(s,t.m,-p,'↩️ تراجع عن مهمة: '+t.title,'task')}else{t.done[k]=day();addPts(s,t.m,p,'✅ أنجز مهمة: '+t.title,'task')}
  const cut=addDays(day(),-40);for(const kk of Object.keys(t.done))if(kk!=='ONCE'&&String(t.done[kk])<cut)delete t.done[kk]},
 addTask(s,me,{title,m,type,pts,due,icon}){adminOnly(me);title=String(title||'').trim();need(title&&title.length<=120,'اكتب اسم المهمة');need(MEMBERS.includes(m)&&TTYPE[type],'بيانات غير صحيحة');need(int(pts,0,1000),'النقاط بين 0 و1000');
  s.tasks.unshift({id:uid(),title,m,type,pts,due:type==='once'&&DAY_RE.test(String(due))?due:'',icon:str(icon,20)?icon:'',done:{},by:me,t:Date.now()})},
 delTask(s,me,{id}){adminOnly(me);s.tasks=s.tasks.filter(t=>t.id!==id)},
 giveStar(s,me,{to}){const why=canGive(s,me,to);need(!why,why);s.stars.unshift({id:uid(),from:me,to,day:day(),week:week(),t:Date.now()});s.starLog.unshift({from:me,to,act:'give',t:Date.now()})},
 takeStar(s,me,{id,reason}){reason=String(reason||'').trim();need(reason,'اكتب السبب');const i=s.stars.findIndex(y=>y.id===id&&y.from===me&&y.week===week());need(i>=0,'لا يمكن سحب هذه النجمة');const x=s.stars[i];s.stars.splice(i,1);s.starLog.unshift({from:me,to:x.to,act:'take',reason:reason.slice(0,140),t:Date.now()})},
 requestReward(s,me,{text}){text=String(text||'').trim();need(text&&text.length<=140,'اكتب الجائزة التي تريدها');need(s.rewards.filter(r=>r.m===me&&(r.status==='req'||r.status==='offer')).length<5,'عندك 5 طلبات مفتوحة، انتظر الرد عليها');s.rewards.unshift({id:uid(),m:me,text,status:'req',t:Date.now()})},
 offerReward(s,me,{id,cost}){adminOnly(me);need(int(cost,1,1000000),'اكتب عدد النقاط');const r=s.rewards.find(x=>x.id===id);need(r&&r.status==='req','الطلب تغيّر');r.status='offer';r.cost=cost;r.by=me},
 setReward(s,me,{id,st}){const r=s.rewards.find(x=>x.id===id);need(r,'الطلب تغيّر');if(st==='declined')need(r.m===me&&r.status==='offer','العرض لم يعد متاحاً',403);else{need(st==='no','طلب غير صحيح');adminOnly(me)}r.status=st},
 acceptReward(s,me,{id}){const r=s.rewards.find(x=>x.id===id);need(r&&r.m===me&&r.status==='offer','العرض لم يعد متاحاً');const bal=Number(s.points[me]||0);need(bal>=r.cost,'رصيدك '+bal+' نقطة، والجائزة تحتاج '+r.cost);s.points[me]=bal-r.cost;logE(s,{m:me,d:-r.cost,r:'🎁 جائزة: '+r.text,k:'reward',spend:1});r.status='done';r.doneAt=day()},
 submitWork(s,me,{id,kind,title,details,link,org,dur,cert}){need(kind==='ai'||kind==='course','نوع غير صحيح');need(/^[a-z0-9]{6,24}$/.test(String(id)),'معرّف غير صحيح');title=String(title||'').trim();need(title&&title.length<=120,'اكتب العنوان');need(str(details||'',600),'الوصف طويل');link=String(link||'').trim();need(!link||(/^https?:\/\//i.test(link)&&link.length<=500),'الرابط يجب أن يبدأ بـ https://');
  need(!s.subs.some(x=>x.id===id),'أُرسل من قبل');const extra=kind==='course'?{org:String(org||'').slice(0,80),dur:String(dur||'').slice(0,40)}:{};
  s.subs.unshift({id,m:me,kind,title,details:String(details||''),link,...extra,cert:cert?id:'',status:'pending',t:Date.now(),day:day()})},
 decideSub(s,me,{id,pts}){adminOnly(me);const x=s.subs.find(y=>y.id===id);need(x&&x.status==='pending','الطلب تغيّر');const lv=(x.kind==='ai'?AI_LEVELS:COURSE_LEVELS).map(l=>l[0]);need(pts===0||lv.includes(pts),'نقاط غير صحيحة');
  if(pts>0){x.status='ok';x.pts=pts;x.by=me;addPts(s,x.m,pts,(x.kind==='ai'?'🤖 تعلّم: ':'🎓 دورة: ')+x.title,'learn')}else{x.status='no';x.by=me}},
 behave(s,me,{m,bid}){adminOnly(me);need(MEMBERS.includes(m),'غير معروف');const t=day(),k=m+'|'+bid+'|'+t;const bb=s.behaviors.find(x=>x.id===bid);need(bb,'السلوك غير موجود');if(s.behaviorLog[k])return;s.behaviorLog[k]={d:t,p:bb.pts,at:nowHM()};addPts(s,m,bb.pts,(bb.pts>0?'👍 ':'👎 ')+bb.name,'behavior');const cut=addDays(t,-40);for(const kk of Object.keys(s.behaviorLog))if(String(s.behaviorLog[kk]?.d)<cut)delete s.behaviorLog[kk]},
 unbehave(s,me,{m,bid}){adminOnly(me);const k=m+'|'+bid+'|'+day();const e=s.behaviorLog[k];if(!e)return;const bb=s.behaviors.find(x=>x.id===bid);delete s.behaviorLog[k];addPts(s,m,-Number(e.p||0),'↩️ تراجع: '+(bb?bb.name:'سلوك'),'behavior')},
 manualPts(s,me,{m,n,sign,r}){adminOnly(me);need(MEMBERS.includes(m),'غير معروف');need(int(n,1,100000),'اكتب عدد النقاط');need(sign===1||sign===-1,'غير صحيح');r=String(r||'').trim();need(r&&r.length<=80,'اكتب السبب');addPts(s,m,sign*n,(sign>0?'➕ ':'➖ ')+r,'manual')},
 toggleSurah(s,me,{m,i,mode}){adminOnly(me);need(MEMBERS.includes(m)&&int(i,0,113),'غير صحيح');const q=s.quran[m]=isObj(s.quran[m])?{...s.quran[m]}:{};if(q[i]){if(q[i].p)addPts(s,m,-q[i].p,'↩️ إلغاء حفظ سورة '+SURAHS[i],'quran');delete q[i]}else{const p=mode==='new'?PTS.surah:0;q[i]={d:day(),p};if(p)addPts(s,m,p,'📖 حفظ سورة '+SURAHS[i],'quran')}},
 birthday(s,me,{to,usd}){need(me==='بابا','هدية عيد الميلاد من بابا فقط',403);need(WALLET_MEMBERS.includes(to),'غير معروف');need(int(usd,1,1000),'اكتب المبلغ بالدولار (من 1 إلى 1000)');
  s.wallet[to]=(Number(s.wallet[to])||0)+usd;logE(s,{m:to,d:0,usd,r:'🎂 هدية عيد الميلاد من بابا',k:'wallet'});
  s.settings={...s.settings,birthdays:{...(isObj(s.settings.birthdays)?s.settings.birthdays:{}),[to]:{id:uid(),usd,t:Date.now(),seen:false}}}},
 birthdaySeen(s,me,{id}){const b=isObj(s.settings.birthdays)?s.settings.birthdays[me]:null;if(!isObj(b)||b.id!==id||b.seen)return;s.settings={...s.settings,birthdays:{...s.settings.birthdays,[me]:{...b,seen:true}}}},
 walletGift(s,me,{to}){need(me==='بابا','الهدية من بابا فقط',403);need(to==='all'||WALLET_MEMBERS.includes(to),'غير معروف');applyFamilyWalletGift(s,to==='all'?WALLET_MEMBERS:[to])},
 payout(s,me,{m,cents}){adminOnly(me);need(WALLET_MEMBERS.includes(m),'غير معروف');need(int(cents,1,10000000),'اكتب مبلغاً بالسنتات الكاملة');const units=cents*(RATE/100),balance=walletBalance(s,m);need(units<=balance,'المبلغ أكبر من رصيد المحفظة ('+formatBalance(balance)+')');
  const existing=Math.round((Number(s.wallet[m])||0)*RATE),fromWallet=Math.min(existing,units),fromPoints=units-fromWallet;s.wallet[m]=(existing-fromWallet)/RATE;s.points[m]=(Number(s.points[m])||0)-fromPoints;logE(s,{m,d:-fromPoints,usd:-cents/100,r:'💵 صرف '+formatBalance(units)+' نقداً',k:'payout'})},
 famGoal(s,me,{title,target,fresh}){adminOnly(me);title=String(title||'').trim();need(title&&int(target,1,1e9),'اكتب الهدف والنقاط');s.familyGoal={...s.familyGoal,title:title.slice(0,80),target,...(fresh?{base:Number(s.familyTotal)||0}:{})}},
 phones(s,me,{phones}){adminOnly(me);const ph={};for(const m of MEMBERS){const v=String((phones||{})[m]||'').trim();need(!v||/^\+?[\d\s-]{6,20}$/.test(v),'رقم '+m+' غير صحيح');if(v)ph[m]=v}s.phones=ph},
 behaviors(s,me,{list}){adminOnly(me);need(Array.isArray(list)&&list.length<=ARR.behaviors,'قائمة غير صحيحة');s.behaviors=list.map(b=>{need(isObj(b)&&str(b.id,40)&&b.id&&str(b.name,60)&&String(b.name).trim()&&int(b.pts,-1000,1000),'سلوك غير صحيح');return{id:b.id,name:String(b.name).trim(),pts:b.pts,icon:str(b.icon,20)?b.icon:''}})},
 remindSent(s,me,{m}){adminOnly(me);need(MEMBERS.includes(m),'غير معروف');s.remindSent[m+'|'+day()]=nowHM();const cut=addDays(day(),-7);for(const kk of Object.keys(s.remindSent))if(kk.split('|')[1]<cut)delete s.remindSent[kk]},
 groupLink(s,me,{l}){adminOnly(me);l=String(l||'').trim();need(!l||/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(l),'رابط المجموعة يبدأ بـ https://chat.whatsapp.com/');s.settings={...s.settings,groupLink:l}},
 permission(s,me,{m,on}){adminOnly(me);need(KIDS.includes(m),'غير معروف');s.permissions[m]=!!on},
 simple(s,me,{m,on}){adminOnly(me);need(KIDS.includes(m),'غير معروف');s.settings={...s.settings,simple:{...(s.settings.simple||{}),[m]:!!on}}},
 pics(s,me,{m,on}){adminOnly(me);need(KIDS.includes(m),'غير معروف');s.settings={...s.settings,pics:{...(s.settings.pics||{}),[m]:!!on}}},
 saveGoal(s,me,{id,name,target,unit,frequency,members,pts}){adminOnly(me);name=String(name||'').trim();need(name&&name.length<=3000,'اكتب اسم الذكر');need(int(target,1,1000000),'اكتب العدد المطلوب: رقم صحيح من 1 إلى مليون');
  need(['مرة','آيات','دقائق','صفحات','عمل'].includes(unit)&&['يومي','أسبوعي','مرة واحدة'].includes(frequency),'بيانات غير صحيحة');need(Array.isArray(members)&&members.length&&members.every(m=>MEMBERS.includes(m)),'اختر شخصاً واحداً على الأقل');need(int(pts,0,10000),'اكتب نقاط الإتمام: رقم من 0 إلى 10000');
  const g={id:id||'g'+Date.now()+'_'+Math.random().toString(36).slice(2,6),name,target,unit,frequency,members:[...new Set(members)],pts,owner:me};
  if(id){const i=s.goals.findIndex(x=>x.id===id);need(i>=0,'الهدف لم يعد موجوداً');s.goals[i]={...s.goals[i],...g}}else{need(s.goals.length<250,'أهداف كثيرة');s.goals.push(g)}for(const m of MEMBERS)awardSync(s,m)},
 removeGoal(s,me,{id}){adminOnly(me);s.goals=s.goals.filter(g=>g.id!==id)},
 qadaOwed(s,me,{total}){need(int(total,1,36500),'اكتب المدة بالأرقام');const q=isObj(s.qada[me])?{...s.qada[me]}:{c:{},pd:0};q.owed=total;q.c=isObj(q.c)?q.c:{};s.qada[me]=q},
 qadaAdd(s,me,{p}){need(isObj(p),'غير صحيح');const q=isObj(s.qada[me])?{...s.qada[me]}:{owed:0,c:{},pd:0};q.c={...(isObj(q.c)?q.c:{})};for(const [k,n] of Object.entries(p)){need(QP.some(x=>x[0]===k)&&int(n,-100,100),'غير صحيح');q.c[k]=Math.max(0,Number(q.c[k]||0)+n)}s.qada[me]=q;awardQada(s,me)},
 claimTask(s,me,{tid}){const tt=s.tasks.find(x=>x.id===tid);need(tt,'المهمة لم تعد موجودة');need(tt.m===me,'هذه ليست مهمتك',403);const pk=tKey(tt);need(!(tt.done||{})[pk],'تأكّدت هذه المهمة');const ex=s.claims.find(x=>x.m===me&&x.tid===tid&&x.pk===pk);need(!(ex&&ex.status==='pending'),'طلبك بانتظار الموافقة');const at=nowHM();if(ex){ex.status='pending';ex.at=at;ex.day=day()}else s.claims.unshift({id:uid(),m:me,tid,pk,day:day(),at,status:'pending'})},
 claimBeh(s,me,{bid}){const t=day(),b=s.behaviors.find(x=>x.id===bid);need(b&&b.pts>0,'السلوك غير موجود');need(!s.behaviorLog[me+'|'+bid+'|'+t],'تأكّد هذا العمل اليوم');const ex=s.claims.find(x=>x.m===me&&x.bid===bid&&x.day===t);need(!(ex&&ex.status==='pending'),'طلبك بانتظار التأكيد');const at=nowHM();if(ex){ex.status='pending';ex.at=at}else s.claims.unshift({id:uid(),m:me,bid,day:t,at,status:'pending'});const cut=addDays(t,-14);s.claims=s.claims.filter(x=>x.day>=cut)},
 decideClaim(s,me,{id,yes}){adminOnly(me);const c=s.claims.find(x=>x.id===id);need(c&&c.status==='pending','الطلب تغيّر');if(!yes){c.status='no';c.by=me;return}
  if(c.tid){const t=s.tasks.find(x=>x.id===c.tid);need(t,'المهمة لم تعد موجودة');t.done=isObj(t.done)?t.done:{};const k=c.pk||tKey(t);c.status='ok';c.by=me;if(!t.done[k]){t.done[k]=day();addPts(s,t.m,Math.round(Number(t.pts)||0),'✅ أنجز مهمة: '+t.title,'task')}return}
  const b=s.behaviors.find(x=>x.id===c.bid);need(b,'السلوك غير موجود');const k=c.m+'|'+c.bid+'|'+c.day;c.status='ok';c.by=me;if(!s.behaviorLog[k]){s.behaviorLog[k]={d:c.day,p:b.pts,at:c.at,by:'claim'};addPts(s,c.m,b.pts,'👍 '+b.name,'behavior')}},
 settle(s){if(needsSettle(s))settle(s)},
 rajab(s,me,{prayer}){need(RAJAB_MEMBERS.includes(me),'غير متاح',403);const now=Date.now();need(isRajab(now),'النقاط تُحتسب في شهر رجب');prayer=String(prayer||'').slice(0,80);return{count:awardRajabRead(s,me,now,prayer)}}
};
// يشغّل عملية على نسخة من البيانات ويرجع النسخة الجديدة. يرمي ActError إذا العملية ممنوعة.
function runAction(state,me,name,args){
 need(MEMBERS.includes(me),'غير مسموح',401);
 need(Object.prototype.hasOwnProperty.call(ACTIONS,name),'عملية غير معروفة',404);
 const next=normalize(state);restoreMamaPoints(next);
 const result=ACTIONS[name](next,me,isObj(args)?args:{})||{};
 for(const k of KIDS)checkBadges(next,k);
 trackStudy(next);
 return {state:next,result};
}
// ما يراه كل شخص: قضاء الصلاة خاص بصاحبه، وأرقام الهواتف للأهل فقط.
function viewFor(state,me){const v=normalize(state);delete v.pins;v.qada=isObj(v.qada[me])?{[me]:v.qada[me]}:{};if(!isAdmin(me))v.phones={};return v}

export {ADMINS,MEMBERS,KIDS,WALLET_MEMBERS,EMOJI,KEY,TZ,LAST,RAJAB_MEMBERS,RAJAB_POINTS,RAJAB_LIMIT,RAJAB_WINDOW,rajabCalendar,RATE,PTS,STAR_DAY,STAR_WEEK,AI_LEVELS,COURSE_LEVELS,HOME_BEHAVIORS,DEFAULT_BEHAVIORS,SURAHS,ZAHRA,ZAHRA_TARGET,ZPROG,ZPEND,defaults,OBJ,ARR,isObj,empty,normalize,trackStudy,pointsBySource,uid,isAdmin,isKid,day,addDays,weekOf,week,period,countKey,toNum,nowHM,walletBalance,walletCurrency,formatBalance,logE,addPts,restoreMamaPoints,awardZahra,goalPts,hasOrderedAdhkar,memberGoals,awardSync,isRajab,recentRajabReads,awardRajabRead,TTYPE,tKey,canGive,applyFamilyWalletGift,BADGES,checkBadges,QP,awardQada,needsSettle,settle,ActError,ACTIONS,runAction,viewFor};
