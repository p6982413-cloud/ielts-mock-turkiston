/* Avtomatik AI tekshiruvi (fon rejimida, 15 daqiqagacha ishlaydi).
   Topshirilgan, lekin hali baholanmagan va AI qoralamasi yo'q Writing'larni navbat bilan tekshiradi.
   Natija faqat admin ko'radigan qoralama (aidrafts) bo'lib saqlanadi; talaba ko'rmaydi.
   Uni ishga tushiradi: api.mjs (talaba topshirganda) va aiauto.mjs (har 5 daqiqada) */
import {getStore} from '@netlify/blobs';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {assess,AiErr} from './aicheck.mjs';
const E=process.env,KEY=E.ADMIN_PASSWORD||'';
const verify=t=>{try{const[b,h]=t.split('.'),x=createHmac('sha256',KEY).update(b).digest('hex');if(!KEY||!timingSafeEqual(Buffer.from(h),Buffer.from(x)))return null;const p=JSON.parse(Buffer.from(b,'base64'));return p.exp>Date.now()?p:null}catch{return null}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MAXMS=13*60*1000,   // bitta ishga tushishda eng ko'pi bilan 13 daqiqa
 GAP=5000,                // so'rovlar orasida pauza (daqiqalik limitni asrash uchun)
 COOL=10*60*1000,         // xato bo'lgan ishni 10 daqiqadan keyin qayta urinish
 MAXTRY=6,                // bitta ish uchun eng ko'pi bilan 6 urinish
 PAUSE=30*60*1000;        // limit tugasa, 30 daqiqa to'xtaydi

/* Ikki task natijasi: Task 2 ikki barobar vaznga ega (app.js dagi aiMerge bilan bir xil) */
const merge=res=>{const sum=res.reduce((a,x)=>a+x.task,0);
 return{c:[0,1,2,3].map(k=>Math.round(res.reduce((a,x)=>a+x.c[k]*x.task,0)/sum*2)/2),
  comment:res.map(x=>`TASK ${x.task}\n`+(x.errors.length?'Xatolar:\n'+x.errors.map((e,n)=>`${n+1}) ${e.original} → ${e.correction}\n   ${e.explanation}`).join('\n'):'Jiddiy xato topilmadi.')+'\nMaslahat: '+x.advice).join('\n\n')}};

async function queue(s){
 const keys=async p=>new Set((await s.list({prefix:p})).blobs.map(x=>x.key.slice(p.length)));
 const [fb,dr]=await Promise.all([keys('feedback/'),keys('aidrafts/')]);
 const {blobs}=await s.list({prefix:'attempts/'}),out=[];
 await Promise.all(blobs.filter(x=>x.key.endsWith('_writing')).map(async x=>{
  const aid=x.key.slice(9);if(fb.has(aid)||dr.has(aid))return;
  const a=await s.get(x.key,{type:'json'});
  if(a&&a.type=='writing'&&a.status=='submitted'&&[1,2].some(i=>String(a.answers?.['t'+i]||'').trim()))out.push({aid,t:a.submittedAt?.__ts||0})}));
 return out.sort((x,y)=>x.t-y.t)}

async function one(s,aid){
 const at=await s.get('attempts/'+aid,{type:'json'}),tasks=[1,2].filter(i=>String(at?.answers?.['t'+i]||'').trim());
 if(!at||at.status!='submitted'||!tasks.length)return 'skip';
 const sk='aistate/'+aid,sub=at.submittedAt?.__ts||0;
 let st=await s.get(sk,{type:'json'});
 if(!st||st.sub!==sub)st={n:0,t:0,done:{},sub};          // talaba qayta ishlagan bo'lsa, boshidan
 if(st.n>=MAXTRY||(st.n&&Date.now()-st.t<COOL))return 'skip';
 if(await s.get('feedback/'+aid)||await s.get('aidrafts/'+aid))return 'skip';
 try{
  for(const task of tasks){
   if(!st.done[task]){st.done[task]=await assess(s,aid,task,90000);await s.setJSON(sk,st);
    await s.setJSON('aistate/lock',{t:Date.now()});await sleep(GAP)}}
  /* Admin shu orada o'zi baholab qo'ygan bo'lsa, qoralama yozilmaydi */
  if(await s.get('feedback/'+aid)){await s.delete(sk);return 'skip'}
  const res=tasks.map(t=>({task:t,...st.done[t]})),o=merge(res);
  if(res.length<2)o.comment=`(Faqat Task ${res[0].task} yozilgan)\n`+o.comment;
  await s.setJSON('aidrafts/'+aid,{uid:at.uid,c:o.c,comment:o.comment});
  await s.delete(sk);
  return 'ok'}
 catch(e){
  const ai=e instanceof AiErr;
  st.n=ai&&e.status==404?99:st.n+1;st.t=Date.now();st.err=ai?e.message:String(e?.message||e);
  await s.setJSON(sk,st).catch(()=>{});
  console.error('aiauto',aid,st.err);
  return ai&&e.up==429?'limit':'fail'}}

export default async req=>{
 const b=await req.json().catch(()=>({}));
 if(!verify(b.tok||'')?.adm)return new Response('Ruxsat yo\'q',{status:403});
 if(!E.GEMINI_API_KEY)return new Response('GEMINI_API_KEY yo\'q',{status:500});
 const s=getStore({name:'db',consistency:'strong'}),t0=Date.now();
 /* Bir vaqtda faqat bitta ish ketadi: qulf har bir ish oldidan yangilanadi */
 const lock=await s.get('aistate/lock',{type:'json'});
 if(lock&&Date.now()-lock.t<6*60*1000)return new Response('band');
 const pz=await s.get('aistate/pause',{type:'json'});
 if(pz&&Date.now()<pz.until)return new Response('limit tugagan, kutilmoqda');
 await s.setJSON('aistate/lock',{t:Date.now()});
 let fails=0,ok=0;
 try{
  for(let round=0;round<5&&Date.now()-t0<MAXMS;round++){
   const q=await queue(s);let did=0;
   for(const {aid} of q){
    if(Date.now()-t0>MAXMS)break;
    await s.setJSON('aistate/lock',{t:Date.now()});
    const r=await one(s,aid);
    if(r=='ok'){fails=0;did++;ok++}
    else if(r=='fail'){if(++fails>=3)return new Response('ketma-ket xato, to\'xtadi')}
    else if(r=='limit'){await s.setJSON('aistate/pause',{until:Date.now()+PAUSE});return new Response('limit tugadi')}}
   if(!did)break}}
 finally{await s.delete('aistate/lock').catch(()=>{});console.log('aiauto: tayyor qoralama',ok)}
 return new Response('tayyor: '+ok)};
