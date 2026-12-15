// خزانة الوثائق على الخادم: تخزين ملف مشفّر فقط، ولبابا وماما فقط.
// التشفير وفك التشفير يحصلان في المتصفح بكلمة سر الخزانة، وهذه الكلمة لا تصل للخادم أبداً.
export const VAULT_MEMBERS=['بابا','ماما'];
const PART=900*1024;          // حجم القطعة الواحدة في قاعدة البيانات
const MAX_SIZE=60*1024*1024;  // أقصى حجم للخزانة المشفّرة
const KEEP=5;                 // نحتفظ بآخر 5 نسخ للاستعادة

async function hex(buf){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(b=>b.toString(16).padStart(2,'0')).join('')}

export async function vaultRoute(req,env,me,path,{json,err,readJson,audit}){
  if(!VAULT_MEMBERS.includes(me))return err('خزانة الوثائق لبابا وماما فقط',403);
  const m=req.method;
  // قائمة النسخ المحفوظة
  if(path==='/versions'&&m==='GET'){
    const r=(await env.DB.prepare('SELECT id,size,sha,by,created,note FROM vault_versions WHERE complete=1 ORDER BY id DESC LIMIT ?').bind(KEEP).all()).results;
    return json(r);
  }
  // بدء رفع نسخة جديدة
  if(path==='/begin'&&m==='POST'){
    const {size,parts,sha,note,base,force}=await readJson(req);
    // منع الكتابة فوق نسخة أحدث حُفظت من جهاز آخر، إلا إذا أكّد صاحب الجهاز
    const latest=await env.DB.prepare('SELECT id FROM vault_versions WHERE complete=1 ORDER BY id DESC LIMIT 1').first();
    if(latest&&force!==true&&Number(base)!==latest.id)return err('على الخادم نسخة أحدث',409);
    if(!Number.isSafeInteger(size)||size<1||size>MAX_SIZE)return err('حجم غير مقبول');
    if(!Number.isSafeInteger(parts)||parts!==Math.ceil(size/PART))return err('عدد القطع غير صحيح');
    if(typeof sha!=='string'||!/^[0-9a-f]{64}$/.test(sha))return err('بصمة غير صحيحة');
    await env.DB.prepare('DELETE FROM vault_parts WHERE vid IN (SELECT id FROM vault_versions WHERE complete=0 AND created<?)').bind(Date.now()-36e5).run();
    await env.DB.prepare('DELETE FROM vault_versions WHERE complete=0 AND created<?').bind(Date.now()-36e5).run();
    const r=await env.DB.prepare('INSERT INTO vault_versions(size,parts,sha,by,created,note) VALUES(?,?,?,?,?,?) RETURNING id').bind(size,parts,sha,me,Date.now(),String(note||'').slice(0,120)).first();
    return json({id:r.id,part:PART});
  }
  let mm=/^\/(\d+)\/part\/(\d+)$/.exec(path);
  if(mm&&m==='PUT'){
    const vid=Number(mm[1]),i=Number(mm[2]);
    const v=await env.DB.prepare('SELECT parts,complete,by FROM vault_versions WHERE id=?').bind(vid).first();
    if(!v||v.complete||v.by!==me||i>=v.parts)return err('رفع غير صحيح');
    const buf=await req.arrayBuffer();if(buf.byteLength<1||buf.byteLength>PART)return err('قطعة غير صحيحة');
    await env.DB.prepare('INSERT OR REPLACE INTO vault_parts(vid,i,data) VALUES(?,?,?)').bind(vid,i,buf).run();
    return json({ok:true});
  }
  mm=/^\/(\d+)\/commit$/.exec(path);
  if(mm&&m==='POST'){
    const vid=Number(mm[1]);
    const v=await env.DB.prepare('SELECT size,parts,sha,complete,by FROM vault_versions WHERE id=?').bind(vid).first();
    if(!v||v.complete||v.by!==me)return err('رفع غير صحيح');
    const rows=(await env.DB.prepare('SELECT i,data FROM vault_parts WHERE vid=? ORDER BY i').bind(vid).all()).results;
    if(rows.length!==v.parts)return err('بعض القطع لم تصل، أعد المحاولة');
    const all=new Uint8Array(v.size);let off=0;for(const r of rows){const b=new Uint8Array(r.data);all.set(b,off);off+=b.byteLength}
    if(off!==v.size||await hex(all)!==v.sha)return err('الملف وصل ناقصاً، أعد المحاولة');
    await env.DB.prepare('UPDATE vault_versions SET complete=1 WHERE id=?').bind(vid).run();
    // حذف النسخ الأقدم من آخر KEEP
    const old=(await env.DB.prepare('SELECT id FROM vault_versions WHERE complete=1 ORDER BY id DESC LIMIT -1 OFFSET ?').bind(KEEP).all()).results;
    for(const o of old){await env.DB.batch([env.DB.prepare('DELETE FROM vault_parts WHERE vid=?').bind(o.id),env.DB.prepare('DELETE FROM vault_versions WHERE id=?').bind(o.id)])}
    await audit(env,me,'vault-save:'+vid);
    return json({ok:true,id:vid});
  }
  // تنزيل نسخة (آخر نسخة إذا لم يُحدَّد رقم)
  mm=/^\/(latest|\d+)\/data$/.exec(path);
  if(mm&&m==='GET'){
    const v=mm[1]==='latest'
      ?await env.DB.prepare('SELECT id,size,sha FROM vault_versions WHERE complete=1 ORDER BY id DESC LIMIT 1').first()
      :await env.DB.prepare('SELECT id,size,sha FROM vault_versions WHERE complete=1 AND id=?').bind(Number(mm[1])).first();
    if(!v)return json({empty:true});
    const rows=(await env.DB.prepare('SELECT data FROM vault_parts WHERE vid=? ORDER BY i').bind(v.id).all()).results;
    const all=new Uint8Array(v.size);let off=0;for(const r of rows){const b=new Uint8Array(r.data);all.set(b,off);off+=b.byteLength}
    await audit(env,me,'vault-open:'+v.id);
    return new Response(all,{headers:{'Content-Type':'application/octet-stream','Cache-Control':'no-store','X-Vault-Id':String(v.id),'X-Vault-Sha':v.sha,'X-Content-Type-Options':'nosniff'}});
  }
  return err('غير موجود',404);
}
