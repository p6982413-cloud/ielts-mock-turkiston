/* Har 5 daqiqada fon tekshiruvini ishga tushiradi: topshirilganda tekshirilmay qolgan
   (server band bo'lgan yoki limit tugagan) Writing'larni qayta urinadi */
import {createHmac} from 'node:crypto';
const E=process.env;
export default async()=>{
 const KEY=E.ADMIN_PASSWORD||'';if(!KEY)return;
 const b=Buffer.from(JSON.stringify({uid:'auto',adm:1,exp:Date.now()+9e5})).toString('base64'),
  tok=b+'.'+createHmac('sha256',KEY).update(b).digest('hex'),
  base=E.SITE_URL||E.URL||'https://ielts-mock-turkiston.netlify.app';
 try{const r=await fetch(base+'/.netlify/functions/aiauto-background',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({tok})});
  console.log('aiauto',r.status)}
 catch(e){console.error('aiauto',e.message)}};
export const config={schedule:'*/5 * * * *'};
