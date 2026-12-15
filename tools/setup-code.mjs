// يطبع أمر SQL لإنشاء رمز أول دخول لشخص (يُستعمل مرة لبابا فقط؛ بعدها الرموز من لوحة الإدارة)
// node tools/setup-code.mjs بابا  -> يطبع الرمز وأمر SQL
import {createHash,randomBytes} from 'node:crypto';
const name=process.argv[2];const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code=process.argv[3]||[...randomBytes(10)].map(b=>ABC[b%ABC.length]).join('');
const hash=createHash('sha256').update(code).digest('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const exp=Date.now()+48*3600e3;
console.log(JSON.stringify({code:code.slice(0,5)+'-'+code.slice(5),sql:`UPDATE members SET setup='${hash}', setup_exp=${exp} WHERE name='${name}';`}));
