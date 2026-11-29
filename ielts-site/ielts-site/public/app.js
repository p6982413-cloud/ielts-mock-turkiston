import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged,createUserWithEmailAndPassword,doc,getDoc,setDoc,updateDoc,deleteDoc,addDoc,collection,getDocs,query,where,serverTimestamp,getToken} from "./db.js";
/* Logo index.html dagi favicon bilan bir xil rasm — alohida nusxa kerak emas */
const LOGO=document.querySelector('link[rel=icon]')?.href||'';
const LS=k=>{try{return localStorage.getItem(k)}catch{return null}};try{document.body.classList.toggle('dk',!!localStorage.getItem('dk'))}catch{}
const $=s=>document.querySelector(s),app=$('#app'),DOM='@ielts-mock.uz',A=window.A={};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const auth=getAuth(),db={},sa={};
const ts=t=>t?.toDate?t.toDate().toLocaleString('uz'):'-',norm=s=>String(s??'').trim().toLowerCase().replace(/\s+/g,' ');
const log=a=>addDoc(collection(db,'log'),{a,t:serverTimestamp()}).catch(()=>{});
const col=n=>getDocs(collection(db,n)),wc=s=>(s.trim().match(/\S+/g)||[]).length;
const SEC=['listening','reading','writing'];
/* Listening va Reading uchun alohida band shkalalari (40 ta savol) */
const BTL=[[39,9],[37,8.5],[35,8],[32,7.5],[30,7],[26,6.5],[23,6],[18,5.5],[16,5],[13,4.5],[10,4],[8,3.5],[6,3],[4,2.5]];
const BTR=[[39,9],[37,8.5],[35,8],[33,7.5],[30,7],[27,6.5],[23,6],[19,5.5],[15,5],[13,4.5],[10,4],[8,3.5],[6,3],[4,2.5]];
const band=(raw,tot,type)=>((type=='listening'?BTL:BTR).find(t=>Math.round(raw*40/tot)>=t[0])||[0,2])[1];

/* ---------- JSON test: tekshirish + chizish ---------- */
const X=esc,fmt=s=>X(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>'),LB=i=>String.fromCharCode(65+i),TF={t:'TRUE',f:'FALSE',ng:'NOT GIVEN',y:'YES',n:'NO'};
function build(kind,txt){const j=JSON.parse(txt),k={},ps=[];let n=1;if(!Array.isArray(j.parts)||!j.parts.length)throw Error('"parts" ro\'yxati kerak ('+kind+')');
 j.parts.forEach((p,pi)=>{const gs=(p.groups||[]).map((g,gi)=>{const w=`${kind} parts[${pi}].groups[${gi}]`,yn=g.variant=='yn',o=(g.options||[]).map((x,i)=>typeof x=='string'?{l:LB(i),t:x}:{l:x.label,t:x.text});
  const ak=(m,a)=>{if(a==null||a==='')throw Error(w+": "+m+"-savolda javob (answer) yo'q");k[m]=(Array.isArray(a)?a:String(a).split('/')).map(x=>{x=norm(x);return g.type=='tfng'?norm(TF[x.replace(/\s/g,'')]||x):x})};
  const g2={type:g.type,title:g.title||'',ins:g.instructions||'',img:g.image||'',opts:o};
  if(g.type=='fill'){const A=g.answers||{};let ai=0;g2.text=String(g.text||'').replace(/\[(\d*)\]/g,(_,d)=>{const m=d?+d:n;n=m+1;ak(m,Array.isArray(A)?A[ai++]:A[m]);return`[${m}]`})}
  else{if(!['mcq','tfng','match','short'].includes(g.type))throw Error(w+': noma\'lum type "'+g.type+'"');g2.q=(g.questions||[]).map(q=>{const m=q.n||n;n=m+1;ak(m,q.answer);return{n:m,t:q.text||'',o:(q.options||[]).map((x,i)=>typeof x=='string'?{l:LB(i),t:x}:{l:x.label,t:x.text})}});if(g.type=='tfng')g2.opts=(yn?['YES','NO','NOT GIVEN']:['TRUE','FALSE','NOT GIVEN']).map(x=>({l:x,t:''}))}
  return g2});ps.push({title:p.title||'Part '+(pi+1),intro:p.intro||'',passageTitle:p.passageTitle||'',passage:[].concat(p.passage||[]).join('\n\n'),groups:gs})});
 return{sec:{mockId:'',type:kind,v:2,minutes:Math.min(+j.minutes||60,60),parts:ps},map:k,total:Object.keys(k).length}}
/* ---------- Saqlangan bo'limni tahrirlash uchun qayta JSON ga aylantirish ---------- */
function unbuild(sec,map){if(!sec||!Array.isArray(sec.parts))return '';
 const ans=n=>(map?.[n]||[]).join('/');
 const parts=sec.parts.map(p=>{const o={title:p.title,intro:p.intro||''};if(p.passageTitle)o.passageTitle=p.passageTitle;if(p.passage)o.passage=p.passage.split(/\n\n/);
  o.groups=p.groups.map(g=>{const r={type:g.type,title:g.title||''};if(g.ins)r.instructions=g.ins;if(g.img)r.image=g.img;
   if(g.type=='fill'){r.text=g.text;r.answers={};(g.text.match(/\[(\d+)\]/g)||[]).forEach(x=>{const n=+x.slice(1,-1);r.answers[n]=ans(n)})}
   else{if(g.type=='tfng'){if((g.opts||[])[0]?.l=='YES')r.variant='yn'}else if(g.opts?.length)r.options=g.opts.map(x=>({label:x.l,text:x.t}));
    r.questions=(g.q||[]).map(q=>{const x={n:q.n,text:q.t};if(q.o?.length)x.options=q.o.map(y=>({label:y.l,text:y.t}));x.answer=ans(q.n);return x})}
   return r});return o});
 return JSON.stringify({minutes:sec.minutes||60,parts},null,1)}

function qhtml(g){let h=`<div class=grp><h4>${X(g.title)}</h4><p class=ins>${fmt(g.ins)}</p>`;if(g.img&&/^(\/|https:)/.test(g.img))h+=`<img src="${X(g.img)}" style="max-width:100%">`;
 if(g.type=='fill')return h+`<div class=q>${fmt(g.text).replace(/\[(\d+)\]/g,(_,m)=>`<input type=text name=q${m} placeholder=${m} autocomplete=off spellcheck=false>`)}</div></div>`;
 if(g.type=='match')h+=`<div class=box>${g.opts.map(o=>`<div><b>${X(o.l)}</b> ${X(o.t)}</div>`).join('')}</div>`;
 return h+g.q.map(q=>`<div class=q><span class=qn>${q.n}</span> ${fmt(q.t)}${g.type=='short'?`<br><input type=text name=q${q.n} autocomplete=off spellcheck=false>`:g.type=='match'?` <select name=q${q.n}><option value="">—</option>${g.opts.map(o=>`<option>${X(o.l)}</option>`).join('')}</select>`:`<div class=opts>${(q.o&&q.o.length?q.o:g.opts).map(o=>`<label><input type=radio name=q${q.n} value="${X(o.l)}"> <b>${X(o.l)}</b> ${X(o.t)}</label>`).join('')}</div>`}</div>`).join('')+'</div>'}

/* ---------- Kirish ---------- */
function landing(msg=''){app.innerHTML=`<div class=land><section class=lh><div class=logo><img src="${LOGO}" alt="">TURKISTON LC</div><h1>Computer-based IELTS mock imtihon platformasi</h1><p>Listening, Reading va Writing — haqiqiy kompyuter imtihoniga o'xshash muhitda.</p></section><section class=lf><div class=card><h3>Talaba kirishi</h3><input id=sl placeholder="Login kodi"><input id=sp type=password placeholder="Parol"><button onclick="A.login(0)">Kirish</button></div><div class=card><h3>Admin kirishi</h3><input id=ae placeholder="Admin email"><input id=ap type=password placeholder="Parol"><button onclick="A.login(1)">Kirish</button></div><p class=no>${msg}</p></section></div>`}
function shell(tabs,tab,act,ttl,sub,who){app.innerHTML=`<div class=shell><aside class=side><div class=logo><img src="${LOGO}" alt="">TURKISTON LC</div><small>MENU</small>${tabs.map(t=>`<a class="ni ${t[0]==tab?'on':''}" onclick="${act}('${t[0]}')"><span>${t[2]}</span>${t[1]}</a>`).join('')}<div class=me><div class=av>${esc((who||'?')[0])}</div><div><b>${esc(who)}</b><br><small style="margin:0">${esc(sub)}</small></div><button class=s onclick="A.out()" title="Chiqish">⏻</button></div></aside><main><div class=top><h2>${ttl}</h2><span><small>${new Date().toLocaleDateString('uz')}</small><button class=s onclick="A.dk()" title="Tungi rejim">🌙</button></span></div><div id=pg>Yuklanmoqda…</div></main></div>`}
A.login=async adm=>{try{await signInWithEmailAndPassword(auth,adm?$('#ae').value.trim():$('#sl').value.trim().toLowerCase()+DOM,adm?$('#ap').value:$('#sp').value)}catch(e){landing("Login yoki parol noto'g'ri")}};
A.out=()=>{try{localStorage.removeItem('cur')}catch{}return signOut(auth)};
let me={};
onAuthStateChanged(auth,async u=>{if(!u)return landing();
 if(u.admin)return admin('stats');
 const s=await getDoc(doc(db,'students',u.uid)).catch(()=>null);
 if(s?.exists()&&s.data().active){me={id:u.uid,...s.data()};
  /* Sahifa yangilanganda tugallanmagan test bo'lsa — o'sha joydan davom ettiramiz */
  const cur=LS('cur');
  if(cur){const a=await getDoc(doc(db,'attempts',u.uid+'_'+cur)).catch(()=>null);
   if(a?.exists()&&a.data().status==='in_progress')return A.open(cur);
   try{localStorage.removeItem('cur')}catch{}}
  return student()}
 await signOut(auth);landing("Hisob faol emas yoki topilmadi")});

/* ---------- Xavfsiz render (skriptlar o'chiriladi) ---------- */
function clean(html){const d=new DOMParser().parseFromString(html||'','text/html');
 d.querySelectorAll('script,iframe,object,embed,link,style,base,meta').forEach(e=>e.remove());
 d.querySelectorAll('*').forEach(e=>[...e.attributes].forEach(a=>{if(/^on/i.test(a.name)||/^\s*(javascript|data):/i.test(a.value)&&a.name!='src')e.removeAttribute(a.name)}));return d.body}
function hl(el){el.addEventListener('mouseup',()=>{const s=getSelection();if(s.isCollapsed||!s.rangeCount)return;const r=s.getRangeAt(0);
 if(!el.contains(r.commonAncestorContainer)||r.commonAncestorContainer.nodeName=='TEXTAREA')return;
 if(r.cloneContents().querySelector('input,select,textarea'))return;try{const m=document.createElement('mark');r.surroundContents(m)}catch(e){}s.removeAllRanges()});
 el.addEventListener('click',e=>{if(e.target.tagName=='MARK'){const m=e.target;m.replaceWith(...m.childNodes)}})}

/* ---------- Guruh ruxsatlarini sinxronlash yordamchilari ---------- */
const gslug=n=>norm(n).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')||'grp';
async function syncStudentGroupPerms(uid,groupName){
 const gn=String(groupName||'').trim();if(!gn)return;
 const gpSnap=await col('group_permissions').catch(()=>({docs:[]}));
 const matching=gpSnap.docs.map(d=>d.data()).filter(x=>norm(x.groupName)===norm(gn)&&x.granted);
 for(const gp of matching){
  await setDoc(doc(db,'permissions',uid+'_'+gp.sectionId),{uid,sectionId:gp.sectionId,mockId:gp.mockId,granted:true,fromGroup:gn,grantedDate:gp.grantedDate||''},{merge:true}).catch(()=>{});
 }
}
async function hasSectionAccess(uid,sid,groupName){
 const pDoc=await getDoc(doc(db,'permissions',uid+'_'+sid)).catch(()=>null);
 if(pDoc?.exists()&&pDoc.data().granted)return true;
 const gn=String(groupName||'').trim();if(!gn)return false;
 const gpDoc=await getDoc(doc(db,'group_permissions',gslug(gn)+'_'+sid)).catch(()=>null);
 if(gpDoc?.exists()&&gpDoc.data().granted)return true;
 const gpAll=await col('group_permissions').catch(()=>({docs:[]}));
 return gpAll.docs.some(d=>{const x=d.data();return x.sectionId===sid&&norm(x.groupName)===norm(gn)&&x.granted});
}

/* ---------- Avtomatik baholash yordamchisi (keys ruxsati bo'lsa darhol hisoblaydi) ---------- */
async function autoSaveObjectiveResult(uid,sid,mid,type,ans){
 if(type!=='listening'&&type!=='reading')return null;
 const kDoc=await getDoc(doc(db,'keys',sid)).catch(()=>null);
 if(!kDoc?.exists())return null;
 const k=kDoc.data().map||{};
 const nums=Object.keys(k).map(Number).sort((x,y)=>x-y);
 if(!nums.length)return null;
 let c=0,w=0,b=0;
 const details=nums.map(n=>{
  const given=ans[n]||'',g=norm(given),ok=!!g&&k[n].includes(g);
  g?(ok?c++:w++):b++;
  return {n,given,key:k[n].join(' / '),ok,blank:!g};
 });
 const resObj={uid,sectionId:sid,mockId:mid,type,correct:c,wrong:w,blank:b,total:nums.length,raw:c,band:band(c,nums.length||40,type),manual:false,details,t:serverTimestamp()};
 await setDoc(doc(db,'results',uid+'_'+sid),resObj,{merge:true}).catch(()=>{});
 return resObj;
}

/* ---------- Talaba paneli ---------- */
let ST_CACHE={M:{},T:{},R:{}};
async function student(note='',tab=window.stab||'h'){window.stab=tab;const uid=auth.currentUser.uid,q=n=>getDocs(query(collection(db,n),where('uid','==',uid)));
 const stDoc=await getDoc(doc(db,'students',uid)).catch(()=>null);
 if(stDoc?.exists())me={id:uid,...stDoc.data()};
 const [ms,ps,gps,as,rs]=await Promise.all([
  col('mocks'),
  q('permissions'),
  col('group_permissions').catch(()=>({docs:[]})),
  q('attempts'),
  q('results')
 ]);
 const P={},T={},R={};
 ps.forEach(d=>P[d.data().sectionId]=d.data().granted);
 const myGrp=norm(me.group||'');
 if(myGrp){gps.docs.forEach(d=>{const x=d.data();if(norm(x.groupName)===myGrp&&x.granted)P[x.sectionId]=true})}
 as.forEach(d=>T[d.data().sectionId]=d.data());
 rs.forEach(d=>R[d.data().sectionId]=d.data());

 const D=x=>x?.toMillis?x.toMillis():0,KDate=t=>{const d=new Date(t);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()},IC={listening:'🎧',reading:'📖',writing:'✍️'},NM={listening:'Listening',reading:'Reading',writing:'Writing'},M={};ms.forEach(m=>M[m.id]=m.data());
 ST_CACHE={M,T,R};

 const cell=(m,t)=>{const sid=m.id+'_'+t,a=T[sid],r=R[sid];
  if(a?.status==='submitted')return `<span class=tag>Topshirilgan</span> ${r&&r.band!=null?`${r.raw!=null?r.raw+'/'+r.total+' · ':''}Band ${r.band}`:''}`;
  if(a)return `<button onclick="A.open('${sid}')">Davom etish</button>`;
  return P[sid]?`<button onclick="A.start('${m.id}','${t}')">START</button>`:'<span class=tag style="background:#f1f5f9;color:#64748b">🔒 Yopiq</span>'};
 const at=Object.values(T),sub=at.filter(x=>x.status==='submitted'),rows=Object.entries(R).filter(([k,r])=>r.band!=null).map(([k,r])=>({r,type:r.type||T[k]?.type,t:D(T[k]?.submittedAt)||D(T[k]?.startedAt)})).sort((x,y)=>y.t-x.t);
 const avg=rows.length?rows.reduce((x,y)=>x+y.r.band,0)/rows.length:null,ready=Object.keys(P).filter(k=>P[k]&&!T[k]),act=new Set(at.map(x=>KDate(D(x.startedAt))));
 let streak=0,d0=new Date();if(!act.has(KDate(d0)))d0=new Date(d0-864e5);while(act.has(KDate(d0))){streak++;d0=new Date(d0-864e5)}
 const mins=sub.reduce((x,y)=>x+Math.max(0,D(y.submittedAt)-D(y.startedAt)),0)/6e4,tb=+LS('tb')||7,ed=LS('ed'),dl=ed?Math.ceil((new Date(ed)-Date.now())/864e5):null,hr=new Date().getHours(),gr=hr<12?'Xayrli tong':hr<18?'Xayrli kun':'Xayrli kech';
 const best=t=>Math.max(0,...rows.filter(x=>x.type==t).map(x=>x.r.band));
 const BG=[['🚀','Birinchi qadam',"1 ta bo'lim topshirildi",sub.length>0],['🔥','3 kun seriya','3 kun ketma-ket mashq',streak>=3],['🎧','Listening 6+','Listening band 6 yoki yuqori',best('listening')>=6],['📖','Reading 6+','Reading band 6 yoki yuqori',best('reading')>=6],['✍️','Writing','Writing topshirildi',sub.some(x=>x.type=='writing')],['🏆',"To'liq mock","Bir mockning 3 bo'limi topshirildi",ms.docs.some(m=>SEC.every(t=>T[m.id+'_'+t]?.status==='submitted'))],['⭐','Band 7+',"Istalgan bo'limda band 7+",rows.some(x=>x.r.band>=7)]];
 const sc=(ic,col,v,l,f)=>`<div class=sc ${f?`onclick="${f}" style="cursor:pointer" title="O'zgartirish"`:''}><span class=ic style="background:${col}22">${ic}</span><h2>${v}</h2><small>${l}</small></div>`;
 const ct=window.ct||'all',W=520,H=150,WD=['Yak','Dush','Sesh','Chor','Pay','Jum','Shan'],dd=[...Array(7)].map((_,i)=>new Date(Date.now()-(6-i)*864e5)),Y=v=>H-24-v/9*(H-44),Xp=i=>34+i*(W-54)/6;
 const val=dd.map(x=>{const v=rows.filter(r=>KDate(r.t)==KDate(x)&&(ct=='all'||r.type==ct)).map(r=>r.r.band);return v.length?v.reduce((p,c)=>p+c)/v.length:null}),pt=val.map((v,i)=>v==null?null:[Xp(i),Y(v),v]).filter(Boolean);
 const chart=`<svg viewBox="0 0 ${W} ${H}" style="width:100%">${[0,3,6,9].map(g=>`<line x1="30" x2="${W-8}" y1="${Y(g)}" y2="${Y(g)}" stroke="#d9e2dd"/><text x="4" y="${Y(g)+4}" font-size="10" fill="#94a3b8">${g}</text>`).join('')}${pt.length>1?`<polyline points="${pt.map(p=>p[0]+','+p[1]).join(' ')}" fill="none" stroke="#1fa463" stroke-width="3"/>`:''}${pt.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#1fa463"/><text x="${p[0]}" y="${p[1]-10}" font-size="11" text-anchor="middle" fill="#1fa463">${p[2].toFixed(1)}</text>`).join('')}${dd.map((x,i)=>`<text x="${Xp(i)}" y="${H-6}" font-size="10" text-anchor="middle" fill="#94a3b8">${WD[x.getDay()]}</text>`).join('')}</svg>`;
 const cm=window.cm||0,nw=new Date(),cd=new Date(nw.getFullYear(),nw.getMonth()+cm,1),dim=new Date(cd.getFullYear(),cd.getMonth()+1,0).getDate(),MN=['Yanvar','Fevral','Mart','Aprel','May','Iyun','Iyul','Avgust','Sentabr','Oktabr','Noyabr','Dekabr'];
 const cal=`<div class=cal><div class=ch><button class=s onclick="A.cm(-1)">‹</button><b>${MN[cd.getMonth()]} ${cd.getFullYear()}</b><button class=s onclick="A.cm(1)">›</button></div><div class=cg>${['Du','Se','Ch','Pa','Ju','Sh','Ya'].map(x=>`<small>${x}</small>`).join('')}${'<i></i>'.repeat((cd.getDay()+6)%7)}${[...Array(dim)].map((_,i)=>{const k=cd.getFullYear()+'-'+cd.getMonth()+'-'+(i+1);return `<span class="${act.has(k)?'on':''} ${k==KDate(Date.now())?'td':''}">${i+1}</span>`}).join('')}</div></div>`;
 const qsl=[...Object.entries(T).filter(([k,x])=>x.status!=='submitted').map(([k])=>[k,'Davom etish',`A.open('${k}')`]),...ready.map(k=>[k,'START',`A.start('${k.split('_')[0]}','${k.split('_')[1]}')`])];
 const qs=qsl.map(([k,b,f])=>{const [mi,t]=k.split('_');return `<div class=qs><span>${IC[t]} <b>${esc(M[mi]?.title||'Mock')}</b> · ${NM[t]}</span><button onclick="${f}">${b}</button></div>`}).join('')||"<p class=mut>Hozircha ruxsat berilgan bo'lim yo'q. Admin ruxsatini kuting.</p>";
 const mocks=ms.docs.map(m=>`<div class=mk><div><b>${esc(m.data().title)}</b><br><small>${esc(m.data().date||'')}</small></div>${SEC.map(t=>`<div class=sec><span>${IC[t]} ${t}</span>${cell(m,t)}</div>`).join('')}</div>`).join('')||"<p class=mut>Hozircha mock yo'q</p>";

 const stuMocks=[...new Set([...Object.values(T).map(x=>x.mockId),...Object.values(R).map(x=>x.mockId)].filter(Boolean))];
 const mockCards=stuMocks.map(mid=>{
  const m=M[mid]||{};
  const bs=SEC.map(t=>R[mid+'_'+t]?.band??null);
  const ov=bs.every(x=>x!=null)?(Math.round(bs.reduce((x,y)=>x+y,0)/3*2)/2).toFixed(1):'—';
  const vals=SEC.map((t,i)=>{
   const r=R[mid+'_'+t],a=T[mid+'_'+t];
   if(r?.band!=null)return `${r.band}${r.raw!=null?` <small style="font-size:13px;font-weight:400">(${r.raw}/${r.total})</small>`:''}`;
   if(a?.status==='submitted')return '<span style="font-size:13px;color:#64748b">Tekshirilmoqda</span>';
   if(a)return '<span style="font-size:13px;color:#64748b">Jarayonda</span>';
   return '—';
  });
  const hasObj=T[mid+'_listening']?.status==='submitted'||T[mid+'_reading']?.status==='submitted';
  return `<div class=card>
   <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
    <div><h3 style="margin:0">${esc(m.title||'Mock')}</h3><small class=mut>${esc(m.date||'')}</small></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
     ${hasObj?`<button class=s onclick="A.review('${mid}',this)">📋 Batafsil javoblar (1–40)</button>`:''}
     <button onclick="A.myPdf('${mid}',this)">⬇ PDF yuklash (to'liq natija)</button>
    </div>
   </div>
   <div class=sg>${[['🎧 Listening',vals[0]],['📖 Reading',vals[1]],['✍️ Writing',vals[2]],['🏆 Umumiy',ov]].map(x=>`<div class=sc><small>${x[0]}</small><h2>${x[1]}</h2></div>`).join('')}</div>
   <div id="rev_${mid}" style="margin-top:14px"></div>
  </div>`;
 }).join('');

 const hist=rows.length?`<div class=card><h3>Batafsil natijalar tarixi</h3><table><tr><th>Mock</th><th>Bo'lim</th><th>Band</th><th>To'g'ri</th><th>Sana</th><th>Yuklab olish</th></tr>${rows.map(x=>`<tr><td>${esc(M[x.r.mockId]?.title||'—')}</td><td>${IC[x.type]||''} ${NM[x.type]||''}</td><td><b>${x.r.band}</b></td><td>${x.r.raw!=null?x.r.raw+'/'+x.r.total:'—'}</td><td>${x.t?new Date(x.t).toLocaleDateString('uz'):'—'}</td><td>${x.r.mockId?`<button class=s style="padding:5px 10px;margin:0" onclick="A.myPdf('${x.r.mockId}',this)">⬇ PDF</button>`:'—'}</td></tr>`).join('')}</table></div>`:`<div class=card><p class=mut>Hali tasdiqlangan natija yo'q</p></div>`;
 const pr=avg!=null?Math.min(100,Math.round(avg/tb*100)):0,TT={h:'Dashboard',m:'Mock imtihonlar',r:'Natijalarim',b:'Yutuqlar',c:'Sertifikatlar'};
 shell([['h','Dashboard','⌂'],['m','Mocklar','📝'],['r','Natijalar','📊'],['c','Sertifikatlar','🎓'],['b','Yutuqlar','🏅']],tab,'A.stab',TT[tab],me.group||'Talaba',me.name);
 $('#pg').innerHTML=(note?`<div class=note>${note}</div>`:'')+(tab=='h'?`<div class=dg><div>
 <div class=hero2><h2>${gr}, ${esc(me.name)}! 👋</h2><p>${me.group?`Guruh: <b>${esc(me.group)}</b> · `:''}Muntazamlik — mahoratning kaliti.</p>${avg!=null?`<div class=pb><i style="width:${pr}%"></i></div><p style="margin-top:6px;font-size:13px">Maqsad ${tb.toFixed(1)} ga: ${pr}%</p>`:''}</div>
 <div class=sg>${sc('🎯','#1fa463',tb.toFixed(1),'Maqsad band',"A.tb()")}${sc('📈','#6c3df4',avg!=null?avg.toFixed(1):'—',"O'rtacha band")}${sc('📅','#ef4444',dl!=null?(dl>0?dl:0):'—','Imtihongacha (kun)',"A.ed()")}${sc('⏱️','#f59e0b',mins<60?Math.round(mins)+' daq':(mins/60).toFixed(1)+' soat','Mashq vaqti')}${sc('🔥','#f97316',streak,'Kunlik seriya')}</div>
 <div class=card><h3>Haftalik natijalar</h3><div class=tabs>${[['all','Hammasi'],['listening','Listening'],['reading','Reading'],['writing','Writing']].map(([k,l])=>`<a class="${ct==k?'d':''}" onclick="A.cht('${k}')">${l}</a>`).join('')}</div>${chart}</div>
 <div class=card><h3>Tezkor start</h3>${qs}</div></div>
 <div><div class=card>${cal}</div><div class=card><h3>Yutuqlar <small>${BG.filter(x=>x[3]).length}/${BG.length}</small></h3><div class=bg>${BG.map(b=>`<div class="${b[3]?'':'off'}" title="${esc(b[2])}"><b>${b[0]}</b>${b[1]}</div>`).join('')}</div></div></div></div>`
 :tab=='m'?`<div class=card><h3>Mock imtihonlar</h3>${mocks}</div>`:tab=='r'?`${mockCards}${hist}`:tab=='c'?certTab(M,T,R,stuMocks)
 :`<div class=card><h3>Yutuqlar</h3><div class=bg style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">${BG.map(b=>`<div class="${b[3]?'':'off'}"><b>${b[0]}</b>${b[1]}<br><small>${b[2]}</small></div>`).join('')}</div></div>`)};

/* ---------- Talaba uchun barcha savollar ro'yxatini olish (results.details yoki keys orqali) ---------- */
async function getStudentSectionDetails(mid,t){
 const sid=mid+'_'+t,a=ST_CACHE.T[sid],r=ST_CACHE.R[sid];
 if(!a||a.status!=='submitted')return null;
 if(Array.isArray(r?.details)&&r.details.length){
  return {rows:r.details,c:r.correct??r.raw??0,w:r.wrong??0,b:r.blank??0,tot:r.total??r.details.length,bd:r.band};
 }
 const kd=await getDoc(doc(db,'keys',sid)).catch(()=>null);
 if(kd?.exists()){
  const k=kd.data().map||{},ans=a.answers||{},nums=Object.keys(k).map(Number).sort((x,y)=>x-y);
  let c=0,w=0,b=0;
  const rows=nums.map(n=>{const given=ans[n]||'',g=norm(given),ok=!!g&&k[n].includes(g);g?(ok?c++:w++):b++;return{n,given,key:k[n].join(' / '),ok,blank:!g}});
  return {rows,c,w,b,tot:nums.length,bd:r?.band??band(c,nums.length||40,t)};
 }
 const ans=a.answers||{},nums=Object.keys(ans).map(Number).sort((x,y)=>x-y);
 if(nums.length){
  return {rows:nums.map(n=>({n,given:ans[n],key:null,ok:null,blank:!ans[n]})),c:r?.correct??r?.raw??null,w:r?.wrong??null,b:r?.blank??null,tot:r?.total??nums.length,bd:r?.band??null,noKey:true};
 }
 return null;
}

/* ---------- Talabaning barcha savollar tahlilini ekranda ko'rsatish ---------- */
A.review=async(mid,btn)=>{
 const box=$('#rev_'+mid);if(!box)return;
 if(box.innerHTML.trim()){box.innerHTML='';return}
 const t0=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='Yuklanmoqda…'}
 try{
  const buildSec=async(t,title)=>{
   const d=await getStudentSectionDetails(mid,t);
   if(!d)return '';
   return `<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--ln)">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
     <h4 style="margin:0">${title}${d.c!=null?` — To'g'ri: <span class=ok>${d.c}</span> / ${d.tot} · Noto'g'ri: <span class=no>${d.w}</span> · Javobsiz: ${d.b}`:''}</h4>
    </div>
    <table>
     <tr><th>#</th><th>Sizning javobingiz</th><th>To'g'ri javob</th><th>Holat</th></tr>
     ${d.rows.map(r=>`<tr style="${r.ok===false?'background:#fef2f2':r.ok===true?'background:#f0fdf4':''}">
      <td><b>${r.n}</b></td>
      <td>${esc(r.given||'—')}</td>
      <td><b>${r.key!=null?esc(r.key):'Admin tasdiqlashi kutilmoqda'}</b></td>
      <td class="${r.ok===true?'ok':r.ok===false?'no':'mut'}">${r.ok==null?'Tekshirilmoqda':r.blank?'Javobsiz':r.ok?"✓ To'g'ri":"✗ Noto'g'ri"}</td>
     </tr>`).join('')}
    </table>
   </div>`;
  };
  /* Audio transcript (admin kiritgan bo'lsa va Listening topshirilgan bo'lsa) */
  const trB=async()=>{if(ST_CACHE.T[mid+'_listening']?.status!=='submitted')return '';
   const kd=await getDoc(doc(db,'keys',mid+'_listening')).catch(()=>null),tr=kd?.exists()?(kd.data().transcript||''):'';
   return tr?`<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">📄 Audio transcript</summary><div style="white-space:pre-wrap;margin-top:8px">${esc(tr)}</div></details>`:''};
  const html=(await buildSec('listening','🎧 Listening'))+(await trB())+(await buildSec('reading','📖 Reading'));
  box.innerHTML=html||"<p class=mut>Tahlil uchun topshirilgan Listening yoki Reading topilmadi.</p>";
 }finally{if(btn){btn.disabled=false;btn.textContent=t0}}
};

/* ---------- Talabaning shaxsiy natijasini PDF yuklab olish (barcha 1–40 savollar to'liq) ---------- */
A.myPdf=async(mid,btn)=>{
 const uid=auth.currentUser.uid,M=ST_CACHE.M[mid]||{},nm=me.name||'Talaba';
 const t0=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='PDF tayyorlanmoqda…'}
 try{
  const [ws,fb,dL,dR]=await Promise.all([
   getDoc(doc(db,'sections',mid+'_writing')).catch(()=>null),
   getDoc(doc(db,'feedback',uid+'_'+mid+'_writing')).catch(()=>null),
   getStudentSectionDetails(mid,'listening'),
   getStudentSectionDetails(mid,'reading')
  ]);
  const S=ws?.exists()?ws.data():{},F=fb?.exists()?fb.data():{};
  const rL=ST_CACHE.R[mid+'_listening'],rR=ST_CACHE.R[mid+'_reading'],rW=ST_CACHE.R[mid+'_writing'];
  const bs=[rL?.band??null,rR?.band??null,rW?.band??null];
  const ob=bs.every(x=>x!=null)?Math.round(bs.reduce((x,y)=>x+y,0)/3*2)/2:null;

  const gt=(t,d)=>{
   const a=ST_CACHE.T[mid+'_'+t],r=ST_CACHE.R[mid+'_'+t];
   if(!a)return "<p>Bu bo'lim ishlanmagan.</p>";
   if(a.status!=='submitted')return '<p>Topshirilmagan.</p>';
   if(!d)return `<p>Natija: ${r?.raw!=null?r.raw+'/'+r.total+' · ':''}Band: <b>${r?.band??'—'}</b></p>`;
   return `<p>Jami: ${d.tot}${d.c!=null?` · To'g'ri: ${d.c} · Noto'g'ri: ${d.w} · Javobsiz: ${d.b}`:''} · Band: <b>${d.bd??r?.band??'—'}</b></p>`+
    `<table><tr><th>#</th><th>Sizning javobingiz</th><th>To'g'ri javob</th><th>Holat</th></tr>${d.rows.map(x=>`<tr style="${x.ok===false?'background:#fee2e2':x.ok===true?'background:#dcfce7':''}"><td>${x.n}</td><td>${esc(x.given||'—')}</td><td>${x.key!=null?esc(x.key):'—'}</td><td>${x.ok==null?'Tekshirilmoqda':x.blank?'Javobsiz':x.ok?"To'g'ri":"Noto'g'ri"}</td></tr>`).join('')}</table>`;
  };

  const wA=ST_CACHE.T[mid+'_writing'],wa=wA?.answers||{};
  const wt=!wA?"<p>Bu bo'lim ishlanmagan.</p>":
   [1,2].map(i=>`<h3>Task ${i} (${wc(wa['t'+i]||'')} so'z)</h3><div class=tx><b>Savol:</b>\n${esc(S['t'+i]||'')}${i==1&&/^data:image\//.test(S.img||'')?`<br><img src="${esc(S.img)}" style="max-width:100%;margin-top:6px">`:''}</div><div class=tx>${wa['t'+i]?esc(wa['t'+i]):'<i>Yozilmagan</i>'}</div>`).join('')+
   (F.c?.some(x=>x!=null)?`<table><tr>${CR.map(x=>`<th>${x}</th>`).join('')}</tr><tr>${F.c.map(x=>`<td>${esc(x??'—')}</td>`).join('')}</tr></table>`:'')+
   (F.comment?`<h3>O'qituvchi izohi</h3><div class=tx>${esc(F.comment)}</div>`:'');

  const H=`<div class=hd><img src="${LOGO}" alt=""><div><h1>TURKISTON LC</h1><div>IELTS Mock — Umumiy natijalar varaqasi</div></div></div>`
   +`<h2>${esc(nm)}</h2><p>Guruh: ${esc(me.group||'—')} · Mock: ${esc(M.title||'')}${M.date?' · '+fd(M.date):''}</p>`
   +`<table><tr><th>Listening</th><th>Reading</th><th>Writing</th><th>Umumiy</th></tr><tr><td>${rL?.band??'—'}</td><td>${rR?.band??'—'}</td><td>${rW?.band??'—'}</td><td><b>${ob??'—'}</b></td></tr></table>`
   +`<h2>Listening — barcha javoblar (1–${dL?.tot||40})</h2>${gt('listening',dL)}`
   +`<h2>Reading — barcha javoblar (1–${dR?.tot||40})</h2>${gt('reading',dR)}`
   +`<h2>Writing</h2>${wt}`;

  const fn=('Natija - '+nm+' - '+(M.title||'mock')).replace(/[\\/:*?"<>|]+/g,' ').trim()+'.pdf',
  pr=()=>{const d=document.createElement('div');d.id='rep';d.className='rp';d.innerHTML=H;document.body.append(d);const tOld=document.title;document.title=fn.replace(/\.pdf$/,'');const fin=()=>{d.remove();document.title=tOld;removeEventListener('afterprint',fin)};addEventListener('afterprint',fin);setTimeout(()=>window.print(),100)},
  lb=()=>window.html2pdf?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});

  try{await lb();const el=document.createElement('div');el.className='rp';el.style.cssText='width:720px;background:#fff;color:#000;font:13px/1.5 Arial,sans-serif';el.innerHTML=H;
   await Promise.all([...el.querySelectorAll('img')].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
   await window.html2pdf().set({margin:[10,10,10,10],filename:fn,image:{type:'jpeg',quality:.95},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:['tr','h2','h3']}}).from(el).save()}
  catch(e){alert("PDF yaratib bo'lmadi ("+(e?.message||'internet xatosi')+"). Chop etish oynasi ochiladi — u yerda 'PDF sifatida saqlash' ni tanlang.");pr()}
 }finally{if(btn){btn.disabled=false;btn.textContent=t0}}
};

/* ---------- Sertifikatlar (Test Report Form uslubidagi mock sertifikat) ---------- */
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],pad2=n=>String(n).padStart(2,'0');
const cefr=b=>b>=8.5?'C2':b>=7?'C1':b>=5.5?'B2':b>=4?'B1':'A2';
const hnum=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return String(100000+h%900000)};
const certBands=(mid,R)=>SEC.map(t=>R[mid+'_'+t]?.band??null);
/* Umumiy band: 2 ta bo'lim bo'lsa 2 tasining, 3 ta bo'lsa 3 tasining o'rtachasi (0.5 ga yaxlitlanadi) */
const certOverall=bs=>{const v=bs.filter(x=>x!=null);return v.length>=2?Math.round(v.reduce((x,y)=>x+y,0)/v.length*2)/2:null};

function certTab(M,T,R,mids){
 const list=mids.map(mid=>{const bs=certBands(mid,R),ov=certOverall(bs),m=M[mid]||{};
  return `<div class=qs><span><b>${esc(m.title||'Mock')}</b> <small class=mut>${esc(m.date||'')}</small><br><small>🎧 ${bs[0]??'—'} · 📖 ${bs[1]??'—'} · ✍️ ${bs[2]??'—'} · Umumiy: <b>${ov??'—'}</b></small></span>${ov!=null?`<button onclick="A.cert('${mid}',this)">⬇ Sertifikat yuklash</button>`:'<small class=mut>Kamida 2 ta bo\'lim natijasi kerak</small>'}</div>`}).join('')||"<p class=mut>Hali topshirilgan mock yo'q</p>";
 return `<div class=card><h3>Mening rasmim</h3><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
  <div style="width:90px;height:120px;border:1px solid var(--ln);border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#f1f5f9">${me.photo?`<img src="${esc(me.photo)}" style="width:100%;height:100%;object-fit:cover" alt="">`:'<small class=mut>Rasm yo\'q</small>'}</div>
  <div><input type=file accept="image/*" onchange="A.photo(this)"><p class=mut style="margin-top:6px">Istalgan formatdagi rasm yuklang (JPG, PNG, WEBP…) — u avtomatik 3x4 qilib o'rtasidan kesiladi va sertifikatga qo'yiladi.</p></div></div></div>
 <div class=card><h3>Sertifikatlarim</h3>${list}</div>`}

/* Rasm: istalgan formatdagi rasm o'rtasidan 3x4 qilib kesiladi (EXIF burilishi ham hisobga olinadi) */
A.photo=async inp=>{const f=inp.files[0];inp.value='';if(!f)return;
 const ext=(f.name.split('.').pop()||'').toLowerCase();
 if(!(/^image\//.test(f.type)||['jpg','jpeg','png','webp','gif','bmp','heic','heif','avif'].includes(ext)))return alert('Rasm faylini tanlang');
 try{let src,w,h;
  try{const bm=await createImageBitmap(f,{imageOrientation:'from-image'});src=bm;w=bm.width;h=bm.height}
  catch(_){const u=URL.createObjectURL(f);
   src=await new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error("Bu format brauzerda ochilmadi. Rasmni JPG yoki PNG qilib qayta yuklang"));im.src=u});
   w=src.naturalWidth;h=src.naturalHeight;URL.revokeObjectURL(u)}
  const W=360,H=480,c=document.createElement('canvas');c.width=W;c.height=H;
  const r=W/H,cw=w/h>r?h*r:w,ch=w/h>r?h:w/r,sx=(w-cw)/2,sy=(h-ch)/2,x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(src,sx,sy,cw,ch,0,0,W,H);
  const url=c.toDataURL('image/jpeg',.9);
  await updateDoc(doc(db,'students',auth.currentUser.uid),{photo:url});me.photo=url;student('',window.stab)}
 catch(e){alert('Rasm saqlanmadi: '+(e?.message||e))}};

/* Rasmni (logo, foto, muhr) Word uchun PNG baytlariga aylantirish */
const loadImg=src=>new Promise(ok=>{if(!src)return ok(null);const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
const cvBytes=c=>new Promise((ok,no)=>c.toBlob(b=>b?b.arrayBuffer().then(a=>ok(new Uint8Array(a))):no(Error('rasm tayyorlanmadi')),'image/png'));
const imgPng=async(src,W,H,round)=>{const im=await loadImg(src);if(!im)return null;
 try{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  if(round){x.beginPath();x.arc(W/2,H/2,W/2,0,7);x.clip()}
  x.drawImage(im,0,0,W,H);return await cvBytes(c)}catch(_){return null}};
/* Muhr: doira, aylana yozuvlar va markazda logo (canvas'da chiziladi) */
const stampPng=async()=>{const c=document.createElement('canvas');c.width=c.height=450;const x=c.getContext('2d');
 x.scale(3,3);x.translate(75,75);x.rotate(-8*Math.PI/180);x.strokeStyle=x.fillStyle='#9b1c9b';
 [[72,3],[51,1.5]].forEach(([r,w])=>{x.lineWidth=w;x.beginPath();x.arc(0,0,r,0,2*Math.PI);x.stroke()});
 x.textAlign='center';x.textBaseline='middle';
 const arc=(s,r,f,top)=>{x.font='bold '+f+'px Arial';const ws=[...s].map(ch=>x.measureText(ch).width+1.5),tot=ws.reduce((a,b)=>a+b,0);
  let a=-tot/2/r;[...s].forEach((ch,i)=>{const m=a+ws[i]/2/r;x.save();x.rotate(top?m:-m);x.fillText(ch,0,top?-r:r);x.restore();a+=ws[i]/r})};
 arc('TURKISTON LC',61.5,11,true);arc('MOCK TEST · VALIDATED',61.5,9,false);
 const lg=await loadImg(LOGO);
 if(lg){x.save();x.beginPath();x.arc(0,0,45,0,2*Math.PI);x.clip();x.globalAlpha=.9;x.drawImage(lg,-45,-45,90,90);x.restore()}
 try{return await cvBytes(c)}catch(_){return null}};
const loadDocx=()=>window.docx?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js';s.onload=ok;s.onerror=()=>{s.remove();no(Error('Word kutubxonasi yuklanmadi, internetni tekshiring'))};document.head.append(s)});

A.cert=async(mid,btn)=>{
 const M=ST_CACHE.M[mid]||{},R=ST_CACHE.R,T=ST_CACHE.T,bs=certBands(mid,R),ov=certOverall(bs);
 if(ov==null)return alert("Sertifikat uchun kamida 2 ta bo'lim natijasi kerak");
 const ms=Object.keys(T).filter(k=>k.startsWith(mid+'_')&&T[k].status==='submitted').map(k=>T[k].submittedAt?.toMillis?.()||0),
  d=new Date(Math.max(0,...ms)||Date.now()),dt=pad2(d.getDate())+'/'+MON[d.getMonth()]+'/'+d.getFullYear(),
  n0=new Date(),issue=pad2(n0.getDate())+'/'+MON[n0.getMonth()]+'/'+n0.getFullYear(),nm=me.name||'Talaba',
  f1=n=>n==null?'—':Number(n).toFixed(1),
  parts=nm.trim().split(/\s+/),fam=parts[0]||'',fst=parts.slice(1).join(' ');
 const fn=('Sertifikat - '+nm+' - '+(M.title||'mock')).replace(/[\\/:*?"<>|]+/g,' ').trim()+'.docx',
  t0=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='Word tayyorlanmoqda…'}
 try{
  await loadDocx();
  const [logo,photo,stamp]=await Promise.all([imgPng(LOGO,240,240,true),imgPng(me.photo,360,480),stampPng()]);
  const {Document,Packer,Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,WidthType,BorderStyle,ShadingType,AlignmentType,VerticalAlign,TableLayoutType}=window.docx;
  const FULL=10772,
   NO={style:BorderStyle.NONE,size:0,color:'FFFFFF'},LN={style:BorderStyle.SINGLE,size:6,color:'666666'},
   noB={top:NO,bottom:NO,left:NO,right:NO},boxB={top:LN,bottom:LN,left:LN,right:LN},
   run=(t,o={})=>new TextRun({text:String(t),size:o.size||19,bold:o.bold,italics:o.italics,color:o.color||'111111'}),
   /* matnda \n bo'lsa alohida qatorlarga bo'linadi */
   P=(t,o={})=>String(t).split('\n').map(s=>new Paragraph({alignment:o.align,children:[run(s,o)]})),
   pic=(data,w,h,align)=>new Paragraph({alignment:align,children:data?[new ImageRun({data,transformation:{width:w,height:h}})]:[]}),
   cell=(w,children,o={})=>new TableCell({width:{size:w,type:WidthType.DXA},borders:o.box?boxB:noB,
     shading:o.gray?{fill:'DCDCDC',type:ShadingType.CLEAR,color:'auto'}:undefined,verticalAlign:o.top?VerticalAlign.TOP:VerticalAlign.CENTER,
     margins:{top:50,bottom:50,left:80,right:80},children}),
   txt=(w,t,o={})=>cell(w,P(t,o),o),
   table=(widths,rows,h)=>new Table({layout:TableLayoutType.FIXED,columnWidths:widths,width:{size:widths.reduce((a,b)=>a+b,0),type:WidthType.DXA},
     borders:{...noB,insideHorizontal:NO,insideVertical:NO},rows:rows.map(cells=>new TableRow({cantSplit:true,height:h?{value:h,rule:'atLeast'}:undefined,children:cells}))}),
   gap=(s=100)=>new Paragraph({spacing:{before:0,after:0,line:s,lineRule:'exact'},children:[]}),
   hr=()=>new Paragraph({spacing:{before:60,after:80},border:{bottom:{style:BorderStyle.SINGLE,size:12,color:'CCCCCC',space:1}},children:[]}),
   head=t=>new Paragraph({spacing:{after:60},children:[run(t,{size:22,bold:true})]}),
   C=AlignmentType.CENTER,RT=AlignmentType.RIGHT;

  /* Nomzod ma'lumotlari (chapda) va 3x4 rasm (o'ngda) */
  const info=[];
  [['Family Name',fam.toUpperCase()],['First Name(s)',fst.toUpperCase()],['Candidate ID',(me.login||'').toUpperCase()]].forEach(([l,v])=>
   info.push(table([1900,6600],[[txt(1900,l),txt(6600,v,{box:true,gray:true})]],440),gap()));

  const res=[['Listening',f1(bs[0])],['Reading',f1(bs[1])],['Writing',f1(bs[2])],['Speaking','—'],['Overall\nBand Score',f1(ov)],['CEFR\nLevel',cefr(ov)]];

  const body=[
   table([1200,7172,2400],[[cell(1200,[pic(logo,60,60)]),txt(7172,'TURKISTON LC',{size:56,bold:true}),txt(2400,'MOCK TEST\nREPORT',{size:17,bold:true,color:'444444',align:RT})]]),
   gap(),
   table([3000,7772],[[txt(3000,'Test Report Form',{size:28,bold:true}),txt(7772,'IELTS Academic — Mock',{size:22,align:C,box:true})]],460),
   gap(),
   table([800,9972],[[txt(800,'NOTE',{size:17,bold:true,top:true}),txt(9972,'This report is issued by Turkiston LC for a practice (mock) test. It is not an official IELTS Test Report Form and cannot be used for any official purpose.',{size:15,italics:true,color:'444444'})]]),
   gap(),
   table([1650,1200,1250,1750,3172,1750],[[
     txt(1650,'Centre Number'),txt(1200,'TLC',{box:true}),txt(1250,'Test Date',{align:RT}),txt(1750,dt,{box:true}),
     txt(3172,'Candidate Number',{align:RT}),txt(1750,hnum(auth.currentUser.uid+mid),{box:true})]],440),
   hr(),head('Candidate Details'),
   table([8672,2100],[[cell(8672,[...info,gap(20)],{top:true}),cell(2100,[pic(photo,120,160,C)],{top:true,box:true})]]),
   hr(),
   table([1900,2100,700,800,1600,3672],[[txt(1900,'Date of Birth'),txt(2100,me.dob||'',{box:true}),txt(700,'Sex',{align:RT}),txt(800,me.sex||'',{box:true,align:C}),txt(1600,'Scheme Code',{align:RT}),txt(3672,'Mock Candidate',{box:true})]],440),
   ...[['Country or Region of Origin',me.region],['Country of Nationality',me.country],['First Language',me.lang]].flatMap(([l,v])=>[gap(),table([2900,7872],[[txt(2900,l),txt(7872,v||'',{box:true})]],440)]),
   hr(),head('Test Results'),
   table([1030,640,930,640,880,640,1070,640,1300,640,1082,640],[res.flatMap((r,i)=>{const w=[1030,930,880,1070,1300,1082][i];return [txt(w,r[0],{size:17,bold:true}),txt(640,r[1],{box:true,gray:true,align:C})]})],520),
   hr(),head('Administrator Comments'),
   table([4472,150,3000,150,3000],[[
     txt(4472,'Mock: '+(M.title||'—')+'\nGroup: '+(me.group||'—')+'\nSections: '+SEC.filter((t,i)=>bs[i]!=null).join(', '),{box:true,top:true,size:18}),
     txt(150,''),txt(3000,'Mock result issued by Turkiston LC.\nNot valid for official use.',{box:true,bold:true,align:C}),
     txt(150,''),cell(3000,[...P('Validation Stamp',{bold:true,align:C}),pic(stamp,112,112,C)],{box:true,top:true})]],2200),
   gap(200),
   table([2972,1300,1600,2000,2900],[[txt(2972,''),txt(1300,'Issue Date',{align:RT}),txt(1600,issue,{box:true}),txt(2000,'Test Report\nForm Number',{align:RT}),txt(2900,'TLC/'+d.getFullYear()+'/'+hnum(mid+auth.currentUser.uid),{box:true})]],480),
   hr(),
   new Paragraph({alignment:C,children:[run('Turkiston LC — mock test report. This document is not an official IELTS result.',{size:16,color:'444444'})]})
  ];
  const file=new Document({styles:{default:{document:{run:{font:'Arial'}}}},
    sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:567,bottom:567,left:567,right:567}}},children:body}]});
  const url=URL.createObjectURL(await Packer.toBlob(file)),a=document.createElement('a');
  a.href=url;a.download=fn;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)}
 catch(e){alert("Word fayl yaratib bo'lmadi: "+(e?.message||e))}
 finally{if(btn){btn.disabled=false;btn.textContent=t0}}
};

A.stab=t=>student('',t);A.cm=d=>{window.cm=(window.cm||0)+d;student('',window.stab)};A.cht=t=>{window.ct=t;student('',window.stab)};
A.tb=()=>{const v=prompt("Maqsadli band (1–9), masalan 7.0:",LS('tb')||'7');if(v&&+v>=1&&+v<=9){try{localStorage.setItem('tb',v)}catch{}student('',window.stab)}};
A.ed=()=>{const v=prompt("Imtihon sanasi (YYYY-MM-DD):",LS('ed')||'');if(v!==null){try{localStorage.setItem('ed',v.trim())}catch{}student('',window.stab)}};
A.dk=()=>{try{localStorage.setItem('dk',document.body.classList.toggle('dk')?'1':'')}catch{}};
A.start=async(mid,t)=>{const uid=auth.currentUser.uid,sid=mid+'_'+t;
 const stDoc=await getDoc(doc(db,'students',uid)).catch(()=>null);
 const grp=stDoc?.exists()?stDoc.data().group:(me.group||'');
 const allowed=await hasSectionAccess(uid,sid,grp);
 if(!allowed)return alert("Bu bo'limga sizga yoki guruhingizga ruxsat berilmagan.");
 try{await setDoc(doc(db,'permissions',uid+'_'+sid),{uid,sectionId:sid,mockId:mid,granted:true},{merge:true}).catch(()=>{});
  try{localStorage.removeItem('ap_'+uid+'_'+sid)}catch{}
  await setDoc(doc(db,'attempts',uid+'_'+sid),{uid,sectionId:sid,mockId:mid,type:t,startedAt:serverTimestamp(),status:'in_progress',answers:{}})}
 catch(e){return alert("Boshlab bo'lmadi: ruxsat yo'q yoki bo'lim allaqachon boshlangan")}A.open(sid)};

A.open=async sid=>{const uid=auth.currentUser.uid,aid=uid+'_'+sid;
 const [as,ss,pe]=await Promise.all([getDoc(doc(db,'attempts',aid)),getDoc(doc(db,'sections',sid)),getDoc(doc(db,'permissions',aid)).catch(()=>null)]);
 const at=as.data(),sc=ss.data();if(at.status!=='in_progress'){try{localStorage.removeItem('cur')}catch{}return student()}
 /* Joriy test belgilanadi: sahifa yangilansa shu testga qaytariladi */
 try{localStorage.setItem('cur',sid)}catch{}
 const extra=+(pe?.exists()?pe.data().extra:0)||0;
 const start=at.startedAt.toMillis(),end=start+(Math.min(sc.minutes||60,60)+extra)*6e4,t=sc.type,ans=at.answers||{};let done=false,aud=null;
 const ex=document.createElement('div');ex.className='exam';
 ex.innerHTML=`<div class=bar><b style="margin:0">${t.toUpperCase()}</b><button class=s id=fs>To'liq ekran</button><span id=sv></span><b id=tm></b><button id=sb>Topshirish</button></div><div class=split><div id=L></div><div id=R></div></div><div class=nav id=nv></div>`;
 document.body.append(ex);ex.requestFullscreen?.().catch(()=>{});$('#fs').onclick=()=>ex.requestFullscreen?.();
 if(t=='listening')ex.querySelector('.split').classList.add('ls');const L=$('#L'),R=$('#R'),nv=$('#nv'),mount=(el,h)=>{el.append(...clean(h).childNodes);hl(el)};
 const restore=()=>ex.querySelectorAll('[name^=q]').forEach(e=>{const v=ans[e.name.slice(1)];if(v==null)return;e.type=='radio'?e.checked=e.value==v:e.type=='checkbox'?e.checked=String(v).split(',').includes(e.value):e.value=v});
 let col2=()=>({}),go=()=>{};
 if(sc.parts){const Lp=[],Rp=[];L.innerHTML=(t=='listening'?'<div class=au><b>🎧 Listening</b> <span id=au>Audio yuklanmoqda…</span></div>':'')+'<div class=nav id=pt style="border:0;padding:0 0 10px"></div>';R.innerHTML='';
  sc.parts.forEach(p=>{const a=document.createElement('div'),b=document.createElement('div');a.innerHTML=`<h3>${X(p.title)}</h3><p>${fmt(p.intro)}</p>${p.passage?`<h3>${X(p.passageTitle)}</h3>${p.passage.split(/\n\n/).map(x=>`<p>${fmt(x)}</p>`).join('')}`:''}`;b.innerHTML=p.groups.map(qhtml).join('');hl(a);hl(b);L.append(a);R.append(b);Lp.push(a);Rp.push(b)});
  const show=i=>{Lp.forEach((e,j)=>{e.hidden=Rp[j].hidden=j!=i});[...$('#pt').children].forEach((x,j)=>x.className=j==i?'d':'')};
  $('#pt').innerHTML=sc.parts.map(p=>`<a>${X(p.title)}</a>`).join('');[...$('#pt').children].forEach((x,j)=>x.onclick=()=>show(j));go=el=>{const i=Rp.findIndex(r=>r.contains(el));i>=0&&show(i)};show(0);
  if(t=='listening'){const src=typeof sc.audio=='string'?'/'+sc.audio.replace(/^\/+/,''):'/media/'+sc.audio.id+'?t='+encodeURIComponent(getToken()),au=$('#au'),pk='ap_'+aid;
   /* Audio pozitsiyasi saqlanadi: internet uzilsa yoki sahifa yangilansa, to'xtagan joyidan davom etadi */
   let pos=+LS(pk)||0,last=0;
   const mk=()=>{aud=new Audio(src);
    aud.onloadedmetadata=()=>{aud.currentTime=Math.min(pos,aud.duration||pos);au.textContent='Audio ijro etilmoqda';aud.play().catch(()=>{au.innerHTML='<button>▶ Audioni yoqish</button>';au.onclick=()=>aud.play()})};
    aud.ontimeupdate=()=>{if(aud.currentTime>0&&!aud.seeking){pos=aud.currentTime;if(Date.now()-last>2000){last=Date.now();try{localStorage.setItem(pk,String(pos))}catch{}}}};
    aud.onpause=()=>{if(!done&&!aud.ended)aud.play().catch(()=>{})};
    aud.onratechange=()=>aud.playbackRate=1;
    aud.onwaiting=()=>au.textContent='⏳ Internet sekin — audio kutmoqda…';
    aud.onplaying=()=>au.textContent='Audio ijro etilmoqda';
    aud.onerror=()=>{au.innerHTML='<span class=no>Internet uzildi — ulanganda audio qolgan joyidan davom etadi</span>'}};
   mk();
   const rec=()=>{if(done||aud.ended)return;if(aud.error||aud.networkState==3||aud.readyState===0){const o=aud;o.onpause=null;o.onerror=null;o.pause();mk()}else aud.play().catch(()=>{})};
   addEventListener('online',rec);
   const ai=setInterval(()=>{if(done)return clearInterval(ai);if(navigator.onLine&&aud&&(aud.error||aud.networkState==3))rec()},3000)}}
 if(t=='listening'&&!sc.parts){L.innerHTML=`<h3>Listening</h3><p>Audio avtomatik ijro etiladi. To'xtatish, oldinga/orqaga surish va tezlikni o'zgartirish mumkin emas.</p><div id=au></div>`;mount(R,sc.html);
  Promise.resolve(sc.audio||Promise.reject()).then(url=>{aud=new Audio('/'+String(url).replace(/^\/+/,''));const exp=()=>(Date.now()-start)/1000;
   aud.onloadedmetadata=()=>{aud.currentTime=Math.min(exp(),aud.duration);aud.play().catch(()=>$('#au').innerHTML='<button id=pa>Audioni yoqish</button>',$('#au').onclick=()=>aud.play())};
   aud.onpause=()=>{if(!done&&!aud.ended)aud.play().catch(()=>{})};aud.onratechange=()=>aud.playbackRate=1;
   setInterval(()=>{if(!done&&!aud.ended&&Math.abs(aud.currentTime-exp())>3)aud.currentTime=exp()},1000)}).catch(()=>L.innerHTML+='<p class=no>Audio topilmadi</p>')}
 if(t=='reading'&&!sc.parts){const D=[1,2,3].map(i=>clean(sc['p'+i])),Lp=[],Rp=[];
  L.innerHTML='<div class=nav id=pt style="border:0;padding:0 0 10px"></div>';R.innerHTML='';
  D.forEach((d,i)=>{const a=document.createElement('div'),b=document.createElement('div');a.append(d.querySelector('#passage')||d);const q=d.querySelector('#questions');if(q)b.append(q);hl(a);hl(b);L.append(a);R.append(b);Lp.push(a);Rp.push(b)});
  const show=i=>{Lp.forEach((e,j)=>{e.hidden=Rp[j].hidden=j!=i});[...$('#pt').children].forEach((x,j)=>x.className=j==i?'d':'')};
  $('#pt').innerHTML=[1,2,3].map(i=>`<a>Passage ${i}</a>`).join('');[...$('#pt').children].forEach((x,j)=>x.onclick=()=>show(j));show(0)}
 if(t=='writing'){const tk=(n,h)=>`<div class=tk id=k${n}><h3>Task ${n}${n==1?' ('+sc.kind+')':''}</h3>${n==1?'<img id=im style="max-width:100%">':''}<p style="white-space:pre-wrap"></p></div>`;
  L.innerHTML=`<div class=nav style="border:0;padding:0 0 10px"><a id=b1>Task 1</a><a id=b2>Task 2</a></div>${tk(1)}${tk(2)}`;
  const em='(Savol matni kiritilmagan — adminga xabar bering)';$('#k1 p').textContent=sc.t1||em;$('#k2 p').textContent=sc.t2||em;sc.img?$('#im').src=sc.img:$('#im').remove();
  R.innerHTML=`<textarea id=w1 style="height:70%" spellcheck=false></textarea><textarea id=w2 style="height:70%" spellcheck=false hidden></textarea><p id=wcn></p>`;
  $('#w1').value=ans.t1||'';$('#w2').value=ans.t2||'';
  const cnt=()=>{const a=wc($('#w1').value),b=wc($('#w2').value);$('#wcn').innerHTML=`Task 1: ${a} so'z${a<150?' <span class=no>(kamida 150)</span>':''} · Task 2: ${b} so'z${b<250?' <span class=no>(kamida 250)</span>':''} · Jami: ${a+b} · Belgilar: ${$('#w1').value.length}/${$('#w2').value.length}`};
  const sh=n=>{[1,2].forEach(i=>{$('#k'+i).hidden=$('#w'+i).hidden=i!=n;$('#b'+i).className=i==n?'d':''})};
  $('#b1').onclick=()=>sh(1);$('#b2').onclick=()=>sh(2);sh(1);ex.addEventListener('input',cnt);cnt();col2=()=>({t1:$('#w1').value,t2:$('#w2').value})}
 else{restore();const names=[...new Set([...ex.querySelectorAll('[name^=q]')].map(e=>e.name).filter(n=>/^q\d+$/.test(n)))].sort((a,b)=>a.slice(1)-b.slice(1));
  col2=()=>{const o={};ex.querySelectorAll('[name^=q]').forEach(e=>{const n=e.name.slice(1);if(!/^\d+$/.test(n))return;
   if(e.type=='radio'){if(e.checked)o[n]=e.value}else if(e.type=='checkbox'){if(e.checked)o[n]=(o[n]?o[n]+',':'')+e.value}else if(e.value)o[n]=e.value});return o};
  const paint=()=>{const a=col2();nv.innerHTML=names.map(n=>`<a class="${a[n.slice(1)]?'d':''}" data-n="${n}">${n.slice(1)}</a>`).join('')};
  nv.onclick=e=>{const n=e.target.dataset?.n;if(n){const el=ex.querySelector(`[name=${n}]`);go(el);el?.scrollIntoView({block:'center'})}};ex.addEventListener('input',paint);paint()}
 const submit=async auto=>{if(done)return;if(!auto&&!confirm('Topshirishni tasdiqlaysizmi? Keyin o\'zgartirib bo\'lmaydi.'))return;
  done=true;clearInterval(tm);clearInterval(sv);aud?.pause();try{localStorage.removeItem('cur');localStorage.removeItem('ap_'+aid)}catch{}
  const finalAns=col2();
  try{
   await updateDoc(doc(db,'attempts',aid),{answers:finalAns,status:'submitted',submittedAt:serverTimestamp()});
   await autoSaveObjectiveResult(uid,sid,at.mockId||sid.split('_')[0],t,finalAns);
  }catch(e){alert('Saqlashda xato: '+e.message)}
  ex.remove();document.exitFullscreen?.().catch(()=>{});
  student("Bo'lim topshirildi. Admin natijani tasdiqlaganidan so'ng 'Natijalar' bo'limida ko'rinadi.",'r')};
 $('#sb').onclick=()=>submit(false);
 const tm=setInterval(()=>{const r=Math.max(0,end-Date.now());$('#tm').className=r<3e5?'low':'';$('#tm').textContent=String(Math.floor(r/6e4)).padStart(2,'0')+':'+String(Math.floor(r/1e3)%60).padStart(2,'0');if(r<=0)submit(true)},1000);
 const sv=setInterval(()=>{if(!done)updateDoc(doc(db,'attempts',aid),{answers:col2()}).then(()=>$('#sv').textContent='Saqlandi ✓').catch(()=>$('#sv').textContent='Saqlanmadi!')},10000)};

/* ---------- Admin paneli ---------- */
async function admin(tab){const tabs=[['stats','Dashboard','▦'],['st','Talabalar','👥'],['mk','Mocklar','📝'],['pm','Ruxsatlar','🔑'],['rs','Natijalar','📊']];
 shell(tabs,tab,'A.tab','Salom, Admin 👋','Administrator','Admin');await A['t_'+tab]()}
A.tab=admin;const pg=h=>$('#pg').innerHTML=h;
A.t_stats=async()=>{const [s,m,a,l]=await Promise.all([col('students'),col('mocks'),col('attempts'),col('log')]),N={};s.forEach(d=>N[d.id]=d.data().name);
 const at=a.docs.map(d=>d.data()),sub=at.filter(x=>x.status=='submitted'),ip=at.length-sub.length,pc=at.length?Math.round(sub.length*100/at.length):0,by=SEC.map(t=>at.filter(x=>x.type==t).length),mx=Math.max(1,...by),
 rec=[...at].sort((x,y)=>(y.startedAt?.toMillis?.()||0)-(x.startedAt?.toMillis?.()||0)).slice(0,8);
 pg(`<div class=g3><div class=st><small>Yakunlanish darajasi</small><h1>${sub.length}</h1><p class=mut>${at.length} ta urinishdan</p><div class=ring style="--p:${pc}"><b>${pc}%</b></div></div>
 <div class=st><small>Talabalar · Mocklar</small><h1>${s.size} · ${m.size}</h1><div class=bars>${by.map(x=>`<i style="height:${8+x*48/mx}px"></i>`).join('')}</div><p class=mut>Listening · Reading · Writing</p></div>
 <div class=st><small>Hozir imtihonda</small><h1>${ip}</h1><p class=mut>faol urinishlar</p></div></div>
 <div class=card><h3>Oxirgi urinishlar</h3><table><tr><th>Talaba</th><th>Bo'lim</th><th>Holat</th><th>Boshlangan</th></tr>${rec.map(x=>`<tr><td><div style="display:flex;gap:10px;align-items:center"><div class=av>${esc((N[x.uid]||'?')[0])}</div>${esc(N[x.uid]||'—')}</div></td><td>${x.type}</td><td><span class=tag>${x.status=='submitted'?'Topshirgan':'Jarayonda'}</span></td><td>${ts(x.startedAt)}</td></tr>`).join('')}</table></div>
 <div class=card><h3>Faollik jurnali</h3><table>${l.docs.map(d=>d.data()).sort((a,b)=>(b.t?.seconds||0)-(a.t?.seconds||0)).slice(0,15).map(x=>`<tr><td>${ts(x.t)}</td><td>${esc(x.a)}</td></tr>`).join('')}</table></div>`)};

/* ---------- Talabalar va Guruhlarni boshqarish ---------- */
let SD=[],GD=[],SG='';
const allGroupNames=()=>{const set=new Map();GD.forEach(g=>{if(g.name)set.set(norm(g.name),g.name)});SD.forEach(s=>{if(s.group)set.set(norm(s.group),s.group)});return [...set.values()].sort((a,b)=>a.localeCompare(b))};

A.t_st=async()=>{await A.loadPw();
 const [stSnap,grSnap]=await Promise.all([col('students'),col('groups').catch(()=>({docs:[]}))]);
 SD=stSnap.docs.map(d=>({id:d.id,...d.data()}));
 GD=grSnap.docs.map(d=>({id:d.id,...d.data()}));
 const groups=allGroupNames();
 if(SG&&!groups.some(g=>norm(g)===norm(SG)))SG='';

 pg(`<div class=grid style="align-items:start">
  <div class=card>
   <h3>Yangi guruh yaratish</h3>
   <div style="display:flex;gap:8px;align-items:center">
    <input id=gn placeholder="Masalan: IELTS Beginner, IELTS Intermediate">
    <button onclick="A.addGrp()">Yaratish</button>
   </div>
   <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px" id=gchips>
    <a class="tag" style="cursor:pointer;${!SG?'background:var(--b);color:#fff':''}" onclick="A.selGrp('')">Barchasi (${SD.length})</a>
    ${groups.map(g=>{
      const cnt=SD.filter(s=>norm(s.group)===norm(g)).length;
      const on=norm(SG)===norm(g);
      return `<span style="display:inline-flex;align-items:center;gap:4px;background:${on?'var(--b)':'var(--l)'};color:${on?'#fff':'#12804b'};padding:3px 10px;border-radius:99px;font-size:12px;font-weight:600">
        <a style="cursor:pointer" onclick="A.selGrp('${esc(g).replace(/'/g,"\\'")}')">${esc(g)} (${cnt})</a>
        <a style="cursor:pointer;opacity:.75;margin-left:2px" title="Guruhni o'chirish" onclick="A.delGrp('${esc(g).replace(/'/g,"\\'")}')">×</a>
      </span>`;
    }).join('')}
   </div>
   ${SG?`<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--ln)">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
     <select id=addToGrp style="flex:1;min-width:180px">
      <option value="">— ${esc(SG)} guruhiga o'quvchi qo'shish —</option>
      ${SD.filter(s=>norm(s.group)!==norm(SG)).map(s=>`<option value="${s.id}">${esc(s.name)} ${s.group?'('+esc(s.group)+')':'(guruhsiz)'}</option>`).join('')}
     </select>
     <button onclick="A.assignGrp()">Qo'shish</button>
    </div>
   </div>`:''}
  </div>

  <div class=card>
   <h3>Yangi talaba</h3>
   <div class=grid>
    <input id=n placeholder="To'liq ism">
    <input id=g list=glist value="${esc(SG)}" placeholder="Guruh (tanlang yoki yozing)">
    <datalist id=glist>${groups.map(g=>`<option value="${esc(g)}">`).join('')}</datalist>
    <input id=lg placeholder="Login kodi">
    <input id=ps placeholder="Parol (kamida 6)">
   </div>
   <button class=s onclick="A.gen()">Avto yaratish</button> <button onclick="A.addSt()">Qo'shish</button>
  </div>
 </div>

 <div class=card>
  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
   <h3 style="margin:0">${SG?`Guruh: ${esc(SG)}`:'Barcha talabalar'}</h3>
   <input id=q style="max-width:300px;margin:0" placeholder="Ism yoki guruh bo'yicha qidirish" oninput="A.rows()">
  </div>
  <table id=sr></table>
 </div>`);
 A.rows();
};

A.selGrp=g=>{SG=g;A.t_st()};
A.addGrp=async()=>{
 const name=$('#gn').value.trim();if(!name)return alert('Guruh nomini kiriting');
 const id=gslug(name);
 await setDoc(doc(db,'groups',id),{name,createdAt:serverTimestamp()},{merge:true});
 log("Guruh yaratildi: "+name);SG=name;A.t_st();
};
A.delGrp=async name=>{
 if(!confirm(`"${name}" guruhini o'chirasizmi? (Guruhdagi o'quvchilar guruhsiz holatga o'tadi)`))return;
 await deleteDoc(doc(db,'groups',gslug(name))).catch(()=>{});
 for(const g of GD.filter(x=>norm(x.name)===norm(name)))await deleteDoc(doc(db,'groups',g.id)).catch(()=>{});
 for(const s of SD.filter(x=>norm(x.group)===norm(name)))await updateDoc(doc(db,'students',s.id),{group:''}).catch(()=>{});
 if(norm(SG)===norm(name))SG='';
 log("Guruh o'chirildi: "+name);A.t_st();
};
A.assignGrp=async()=>{
 const uid=$('#addToGrp')?.value;if(!uid||!SG)return alert("O'quvchini tanlang");
 await A.setStGrp(uid,SG);
};
A.setStGrp=async(uid,newGrp)=>{
 const grp=String(newGrp||'').trim();
 await updateDoc(doc(db,'students',uid),{group:grp});
 if(grp){
  await setDoc(doc(db,'groups',gslug(grp)),{name:grp},{merge:true}).catch(()=>{});
  await syncStudentGroupPerms(uid,grp);
 }
 log(`Talaba guruhi o'zgartirildi: ${uid} -> ${grp||'guruhsiz'}`);
 A.t_st();
};
/* Talaba parollari: faqat admin ko'radi */
let STPW={},SHOWPW={};
A.loadPw=async()=>{try{const q=await col('creds');STPW={};q.docs.forEach(d=>STPW[d.id]=d.data().pass)}catch(e){console.error(e)}};
A.showPw=id=>{SHOWPW[id]=!SHOWPW[id];A.rows()};
A.newPw=async id=>{const s=SD.find(x=>x.id==id),p=prompt(s.name+' uchun yangi parol (kamida 6 belgi)',Math.random().toString(36).slice(2,10).padEnd(8,'7'));
 if(p==null)return;if(p.length<6)return alert('Parol kamida 6 belgi bo\'lishi kerak');
 try{await setDoc(doc(db,'creds',id),{pass:p});STPW[id]=p;SHOWPW[id]=true;log('Parol yangilandi: '+s.name);A.rows();alert(`Login: ${s.login}\nParol: ${p}`)}catch(e){alert('Parol saqlanmadi: '+e.message)}};
A.rows=()=>{
 const q=norm($('#q')?.value),groups=allGroupNames();
 const list=SD.filter(s=>(!SG||norm(s.group)===norm(SG))&&norm(s.name+' '+(s.group||'')).includes(q));
 $('#sr').innerHTML='<tr><th>Ism</th><th>Login</th><th>Parol</th><th>Guruh</th><th>Holat</th><th>Amallar</th></tr>'+(list.length?list.map(s=>`<tr>
  <td><b>${esc(s.name)}</b></td>
  <td>${esc(s.login)}</td>
  <td style="white-space:nowrap">${STPW[s.id]?`${SHOWPW[s.id]?esc(STPW[s.id]):'••••••'} <button class=s onclick="A.showPw('${s.id}')">${SHOWPW[s.id]?'Yashirish':"Ko'rish"}</button>`:'<small class=mut>saqlanmagan</small>'} <button class=s onclick="A.newPw('${s.id}')">Yangi parol</button></td>
  <td>
   <select style="width:auto;padding:5px 8px;margin:0" onchange="A.setStGrp('${s.id}',this.value)">
    <option value="">— Guruhsiz —</option>
    ${groups.map(g=>`<option value="${esc(g)}" ${norm(s.group)===norm(g)?'selected':''}>${esc(g)}</option>`).join('')}
   </select>
   ${s.group?`<button class=s style="padding:4px 8px;margin:0 0 0 4px" title="Guruhdan chiqarish" onclick="A.setStGrp('${s.id}','')">Chiqarish</button>`:''}
  </td>
  <td>${s.active?'<span class=ok>Faol</span>':'<span class=no>Nofaol</span>'}</td>
  <td>
   <button class=s onclick="A.tg('${s.id}',${!s.active})">${s.active?"O'chirish":'Yoqish'}</button>
   <button class=s onclick="A.ed('${s.id}')">Tahrir</button>
   <button class=s onclick="A.del('${s.id}')">×</button>
  </td>
 </tr>`).join(''):'<tr><td colspan=6 class=mut>Talabalar topilmadi</td></tr>');
};
A.gen=()=>{const r=n=>Math.random().toString(36).slice(2,2+n);$('#lg').value='s'+Math.floor(1000+Math.random()*9000);$('#ps').value=r(8)};
A.addSt=async()=>{const name=$('#n').value.trim(),login=$('#lg').value.trim().toLowerCase(),pass=$('#ps').value,grp=$('#g').value.trim();
 if(!name||!login||pass.length<6)return alert("Ism, login va parol (6+) kerak");
 try{const c=await createUserWithEmailAndPassword(sa,login+DOM,pass);await signOut(sa);
  await setDoc(doc(db,'students',c.user.uid),{name,login,group:grp,active:true,createdAt:serverTimestamp()});
  if(grp){
   await setDoc(doc(db,'groups',gslug(grp)),{name:grp},{merge:true}).catch(()=>{});
   await syncStudentGroupPerms(c.user.uid,grp);
  }
  await setDoc(doc(db,'creds',c.user.uid),{pass});
  log("Talaba qo'shildi: "+name);alert(`Login: ${login}\nParol: ${pass}`);A.t_st()}catch(e){alert(e.message)}};
A.tg=async(id,v)=>{await updateDoc(doc(db,'students',id),{active:v});log('Talaba holati: '+id);A.t_st()};
A.ed=async id=>{const s=SD.find(x=>x.id==id),n=prompt('Ism',s.name);if(n==null)return;const g=prompt('Guruh',s.group||'');if(g==null)return;
 await updateDoc(doc(db,'students',id),{name:n,group:g.trim()});
 if(g.trim()){await setDoc(doc(db,'groups',gslug(g.trim())),{name:g.trim()},{merge:true}).catch(()=>{});await syncStudentGroupPerms(id,g.trim())}
 A.t_st()};
A.del=async id=>{if(confirm("O'chirilsinmi?")){await deleteDoc(doc(db,'students',id));log("Talaba o'chirildi");A.t_st()}};

const keys=t=>{const m={};t.split('\n').forEach(l=>{const x=l.match(/^\s*(\d+)\s*[=:.)\-\s]\s*(.+)$/);if(x)m[x[1]]=x[2].split('/').map(norm).filter(Boolean)});return m};
A.loadJ=(el,id)=>el.files[0]?.text().then(t=>$('#'+id).value=t);
A.smp=async id=>{$('#'+id).value=await(await fetch('/samples/'+{lj:'listening',rj:'reading',wj:'writing'}[id]+'.json')).text()};
A.t_mk=async()=>{const ms=await col('mocks'),J=(id,l)=>`<h4>${l}</h4><textarea id=${id} rows=6 placeholder="JSON kodni shu yerga qo'ying" style="font-family:monospace"></textarea><input type=file accept=".json,application/json" onchange="A.loadJ(this,'${id}')"> <button class=s onclick="A.smp('${id}')">Namuna</button>`;
 pg(`<div class=card><h3>Yangi mock</h3><div class=grid><input id=mt placeholder="Sarlavha"><input id=mn placeholder="Raqam"><input id=md type=date><input id=mdesc placeholder="Tavsif"></div>
 ${J('lj','🎧 Listening (40 savol) — JSON')}<label>Audio fayl (mp3) — kompyuterdan tanlang<input type=file id=la accept="audio/*"></label>
 <h4>📄 Audio transcript (ixtiyoriy)</h4><textarea id=ltr rows=5 placeholder="Xohlasangiz transcript matnini qo'ying (test tugagach talaba ko'radi). Bo'sh qoldirsangiz ko'rsatilmaydi"></textarea><input type=file accept=".txt,.md,text/plain" onchange="A.loadJ(this,'ltr')">
 ${J('rj','📖 Reading — JSON')}${J('wj','✍️ Writing — JSON')}<label>Writing Task 1 rasmi<input type=file id=wi accept="image/*"></label>
 <p id=up></p><button onclick="A.saveMock()">Saqlash</button></div>
 <div class=card><table>${ms.docs.map(d=>`<tr><td>${esc(d.data().title)}</td><td>${esc(d.data().date||'')}</td><td><button class=s onclick="A.editMock('${d.id}')">✏️ Tahrirlash</button> <button class=s onclick="A.delMock('${d.id}')">O'chirish</button></td></tr>`).join('')}</table></div>`)};
const wnorm=txt=>{const j=JSON.parse(txt),T=Array.isArray(j.tasks)?j.tasks:[],g=x=>typeof x=='string'?x:Array.isArray(x)?x.map(g).filter(Boolean).join('\n'):x&&typeof x=='object'?Object.entries(x).filter(([k])=>!/^(n|id|type|kind|minutes|words|minWords|image|img)$/i.test(k)).map(([k,v])=>g(v)).filter(Boolean).join('\n'):x!=null?String(x):'';
 const w={kind:j.kind||'Academic',task1:g(j.task1||j.t1||T[0]),task2:g(j.task2||j.t2||T[1])};
 if(!String(w.task1).trim()||!String(w.task2).trim())throw Error('Writing JSON da "task1" va "task2" matni bo\'sh. Namuna tugmasidagi formatdan foydalaning.');return w};
A.saveMock=async()=>{const f=id=>$('#'+id).files[0],v=id=>$('#'+id).value,up=$('#up');if(!v('mt'))return alert('Sarlavha kerak');
 let L,R,W;try{L=build('listening',v('lj'));R=build('reading',v('rj'));W=wnorm(v('wj'))}catch(e){return alert('JSON xato: '+e.message)}
 if(!f('la'))return alert('Listening audio faylini tanlang');
 try{const aid=crypto.randomUUID(),F=f('la'),C=3<<20,n=Math.ceil(F.size/C),H={authorization:'Bearer '+getToken()};
  for(let i=0;i<n;i++){up.textContent=`Audio yuklanmoqda… ${i+1}/${n}`;const r=await fetch(`/media/${aid}?i=${i}`,{method:'POST',headers:H,body:F.slice(i*C,(i+1)*C)});if(!r.ok)throw Error('Audio yuklanmadi ('+r.status+')')}
  if(!(await fetch(`/media/${aid}?done=1&chunks=${n}&size=${F.size}&type=${encodeURIComponent(F.type||'audio/mpeg')}`,{method:'POST',headers:H})).ok)throw Error('Audio yakunlanmadi');
  const id=(await addDoc(collection(db,'mocks'),{title:v('mt'),number:v('mn'),date:v('md'),desc:v('mdesc'),createdAt:serverTimestamp()})).id,[Ls,Rs,Ws]=SEC.map(s=>id+'_'+s);
  L.sec.mockId=R.sec.mockId=id;L.sec.audio={id:aid,name:F.name,size:F.size};
  await setDoc(doc(db,'sections',Ls),L.sec);await setDoc(doc(db,'keys',Ls),{map:L.map,transcript:v('ltr').trim()});await setDoc(doc(db,'sections',Rs),R.sec);await setDoc(doc(db,'keys',Rs),{map:R.map});
  const img=f('wi')?await new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f('wi'))}):'';
  await setDoc(doc(db,'sections',Ws),{mockId:id,type:'writing',kind:W.kind||'Academic',t1:W.task1||W.t1||'',t2:W.task2||W.t2||'',img});
  log('Mock yaratildi: '+v('mt'));alert(`Saqlandi: Listening ${L.total} ta, Reading ${R.total} ta savol`);A.t_mk()}catch(e){up.textContent='';alert('Xato: '+e.message)}};
A.delMock=async id=>{if(!confirm("O'chirilsinmi?"))return;const ls=(await getDoc(doc(db,'sections',id+'_listening'))).data();if(ls?.audio?.id)fetch('/media/'+ls.audio.id,{method:'DELETE',headers:{authorization:'Bearer '+getToken()}});for(const s of SEC){await deleteDoc(doc(db,'sections',id+'_'+s));await deleteDoc(doc(db,'keys',id+'_'+s))}await deleteDoc(doc(db,'mocks',id));log("Mock o'chirildi");A.t_mk()};

/* ---------- Mockni tahrirlash (xato ketgan bo'lsa tuzatish) ---------- */
const upAudio=async(F,up)=>{const aid=crypto.randomUUID(),C=3<<20,n=Math.ceil(F.size/C),H={authorization:'Bearer '+getToken()};
 for(let i=0;i<n;i++){up.textContent=`Audio yuklanmoqda… ${i+1}/${n}`;const r=await fetch(`/media/${aid}?i=${i}`,{method:'POST',headers:H,body:F.slice(i*C,(i+1)*C)});if(!r.ok)throw Error('Audio yuklanmadi ('+r.status+')')}
 if(!(await fetch(`/media/${aid}?done=1&chunks=${n}&size=${F.size}&type=${encodeURIComponent(F.type||'audio/mpeg')}`,{method:'POST',headers:H})).ok)throw Error('Audio yakunlanmadi');
 return{id:aid,name:F.name,size:F.size}};
A.editMock=async id=>{
 const g=p=>getDoc(doc(db,p[0],p[1])).catch(()=>null);
 const [m,ls,lk,rs,rk,ws]=await Promise.all([g(['mocks',id]),g(['sections',id+'_listening']),g(['keys',id+'_listening']),g(['sections',id+'_reading']),g(['keys',id+'_reading']),g(['sections',id+'_writing'])]);
 if(!m?.exists())return alert('Mock topilmadi');
 const M=m.data(),LS_=ls?.exists()?ls.data():null,RS_=rs?.exists()?rs.data():null,WS=ws?.exists()?ws.data():null,KL=lk?.exists()?lk.data():{},KR=rk?.exists()?rk.data():{};
 const lj=unbuild(LS_,KL.map),rj=unbuild(RS_,KR.map),wj=WS?JSON.stringify({kind:WS.kind||'Academic',task1:WS.t1||'',task2:WS.t2||''},null,1):'';
 const J=(i,l,v,note)=>`<h4>${l}</h4><p class=mut>${note}</p><textarea id=${i} rows=10 style="font-family:monospace" placeholder="Bo'sh qoldirsangiz — eskisi o'zgarmaydi">${esc(v)}</textarea><input type=file accept=".json,application/json" onchange="A.loadJ(this,'${i}')">`;
 pg(`<div class=card><button class=s onclick="A.t_mk()">← Orqaga</button><h3 style="margin-top:10px">Mockni tahrirlash</h3>
 <p class=mut>JSON maydonlari hozirgi saqlangan testdan to'ldirilgan. Xatoni to'g'rilang va "O'zgarishlarni saqlash" ni bosing. Maydonni butunlay bo'sh qoldirsangiz, o'sha bo'lim o'zgarmaydi.</p>
 <div class=grid><input id=mt placeholder="Sarlavha" value="${esc(M.title||'')}"><input id=mn placeholder="Raqam" value="${esc(M.number||'')}"><input id=md type=date value="${esc(M.date||'')}"><input id=mdesc placeholder="Tavsif" value="${esc(M.desc||'')}"></div>
 ${J('lj','🎧 Listening — JSON',lj,LS_&&!LS_.parts?"Bu mock eski formatda saqlangan — tahrirlash uchun yangi JSON kiriting.":"Savollar, javoblar va matnlarni shu yerda o'zgartiring.")}
 <label>Audio faylni almashtirish (ixtiyoriy)${LS_?.audio?.name?' — hozirgi: '+esc(LS_.audio.name):''}<input type=file id=la accept="audio/*"></label>
 <h4>📄 Audio transcript (ixtiyoriy)</h4><textarea id=ltr rows=5 placeholder="Bo'sh qoldirsangiz transcript ko'rsatilmaydi">${esc(KL.transcript||'')}</textarea><input type=file accept=".txt,.md,text/plain" onchange="A.loadJ(this,'ltr')">
 ${J('rj','📖 Reading — JSON',rj,RS_&&!RS_.parts?"Bu mock eski formatda saqlangan — tahrirlash uchun yangi JSON kiriting.":"Passage matni, savollar va javoblarni shu yerda o'zgartiring.")}
 ${J('wj','✍️ Writing — JSON',wj,'task1 va task2 matnini shu yerda o\'zgartiring.')}
 <label>Writing Task 1 rasmini almashtirish (ixtiyoriy)<input type=file id=wi accept="image/*"></label>
 <p id=up></p><button onclick="A.updMock('${id}')">O'zgarishlarni saqlash</button> <button class=s onclick="A.t_mk()">Bekor qilish</button></div>`)};
A.updMock=async id=>{const f=i=>$('#'+i).files[0],v=i=>$('#'+i).value,up=$('#up');if(!v('mt').trim())return alert('Sarlavha kerak');
 let L=null,R=null,W=null;
 try{if(v('lj').trim())L=build('listening',v('lj'));if(v('rj').trim())R=build('reading',v('rj'));if(v('wj').trim())W=wnorm(v('wj'))}catch(e){return alert('JSON xato: '+e.message)}
 if(!confirm("O'zgarishlar saqlansinmi?\n\nEslatma: talabalar allaqachon topshirgan natijalar o'zgarmaydi. Javob kaliti o'zgargan bo'lsa, Natijalar bo'limida natijani qayta saqlang."))return;
 try{const old=(await getDoc(doc(db,'sections',id+'_listening')).catch(()=>null)),oldL=old?.exists()?old.data():{};
  const au=f('la')?await upAudio(f('la'),up):null;up.textContent='Saqlanmoqda…';
  await updateDoc(doc(db,'mocks',id),{title:v('mt').trim(),number:v('mn'),date:v('md'),desc:v('mdesc')});
  if(L){L.sec.mockId=id;L.sec.audio=au||oldL.audio;await setDoc(doc(db,'sections',id+'_listening'),L.sec);await setDoc(doc(db,'keys',id+'_listening'),{map:L.map,transcript:v('ltr').trim()})}
  else{if(au)await setDoc(doc(db,'sections',id+'_listening'),{...oldL,audio:au});await setDoc(doc(db,'keys',id+'_listening'),{transcript:v('ltr').trim()},{merge:true})}
  if(R){R.sec.mockId=id;await setDoc(doc(db,'sections',id+'_reading'),R.sec);await setDoc(doc(db,'keys',id+'_reading'),{map:R.map})}
  const img=f('wi')?await new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f('wi'))}):null;
  if(W||img){const p={mockId:id,type:'writing'};if(W){p.kind=W.kind||'Academic';p.t1=W.task1||'';p.t2=W.task2||''}if(img)p.img=img;await setDoc(doc(db,'sections',id+'_writing'),p,{merge:true})}
  if(au&&oldL.audio?.id)fetch('/media/'+oldL.audio.id,{method:'DELETE',headers:{authorization:'Bearer '+getToken()}}).catch(()=>{});
  log('Mock tahrirlandi: '+v('mt'));alert('Saqlandi'+(L?` · Listening ${L.total} ta`:'')+(R?` · Reading ${R.total} ta savol`:''));A.t_mk()}
 catch(e){up.textContent='';alert('Xato: '+e.message)}};

/* ---------- Ruxsatlar (Guruhlar + Individual talabalar) ---------- */
let SM='',PMG='';
A.t_pm=async()=>{
 const [ms,ss,gs,ps,gps,as]=await Promise.all([col('mocks'),col('students'),col('groups').catch(()=>({docs:[]})),col('permissions'),col('group_permissions').catch(()=>({docs:[]})),col('attempts')]);
 SM=SM||ms.docs[0]?.id||'';
 const P={},GP={},T={};
 ps.forEach(d=>P[d.id]=d.data().granted);
 gps.docs.forEach(d=>{const x=d.data();GP[norm(x.groupName)+'|'+x.sectionId]=x.granted});
 as.forEach(d=>T[d.id]=d.data().status);

 const stList=ss.docs.map(d=>({id:d.id,...d.data()}));
 const grpMap=new Map();
 gs.docs.forEach(d=>{const nm=d.data().name;if(nm)grpMap.set(norm(nm),nm)});
 stList.forEach(s=>{if(s.group)grpMap.set(norm(s.group),s.group)});
 const groups=[...grpMap.values()].sort((a,b)=>a.localeCompare(b));
 const filteredSt=PMG?stList.filter(s=>norm(s.group)===norm(PMG)):stList;

 pg(`<div class=card>
  <div class=grid>
   <label>Mock imtihonni tanlang
    <select onchange="SM=this.value;A.t_pm()">${ms.docs.map(d=>`<option value=${d.id} ${d.id==SM?'selected':''}>${esc(d.data().title)}</option>`).join('')}</select>
   </label>
   <label>Talabalar ro'yxatini guruh bo'yicha filtrlash
    <select onchange="A.pmGrp(this.value)">
     <option value="">Barcha guruhlar (${stList.length} talaba)</option>
     ${groups.map(g=>`<option value="${esc(g)}" ${norm(PMG)===norm(g)?'selected':''}>${esc(g)}</option>`).join('')}
    </select>
   </label>
  </div>
 </div>

 <div class=card>
  <h3>Guruhlar bo'yicha ruxsat berish (Group Access Control)</h3>
  <p class=mut style="margin-bottom:10px">Guruhga ruxsat berilganda yoki olinganda shu guruhdagi barcha o'quvchilarga hamda keyin qo'shiladigan yangi o'quvchilarga avtomatik qo'llanadi.</p>
  ${groups.length?`<table><tr><th>Guruh</th><th>O'quvchilar</th>${SEC.map(s=>`<th>${s}</th>`).join('')}</tr>
   ${groups.map(g=>{
    const cnt=stList.filter(s=>norm(s.group)===norm(g)).length;
    return `<tr>
     <td><b>${esc(g)}</b></td>
     <td><span class=tag>${cnt} talaba</span></td>
     ${SEC.map(t=>{
      const sid=SM+'_'+t,on=!!GP[norm(g)+'|'+sid];
      return `<td><button class="${on?'':'s'}" onclick="A.gperm('${esc(g).replace(/'/g,"\\'")}','${sid}',${!on})">${on?'Ruxsat ✓':'Ruxsat berish'}</button></td>`;
     }).join('')}
    </tr>`;
   }).join('')}
  </table>`:'<p class=mut>Hali guruhlar yaratilmagan. "Talabalar" bo\'limida guruh yarating.</p>'}
 </div>

 <div class=card>
  <h3>Individual talabalar ruxsatlari ${PMG?'('+esc(PMG)+')':''}</h3>
  <table><tr><th>Talaba</th><th>Guruh</th>${SEC.map(s=>`<th>${s}</th>`).join('')}</tr>${filteredSt.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.group||'—')}</td>${SEC.map(t=>{const sid=SM+'_'+t,k=s.id+'_'+sid,g=P[k]||GP[norm(s.group||'')+'|'+sid];
  return `<td>${T[k]=='submitted'?'<span class=ok>Topshirgan</span>':T[k]?'Jarayonda':''}<br><button class="${g?'':'s'}" onclick="A.perm('${s.id}','${sid}',${!g})">${g?'Ruxsat ✓':'Ruxsat berish'}</button></td>`}).join('')}</tr>`).join('')}</table>
 </div>`)};
window.SM=SM;Object.defineProperty(window,'SM',{get:()=>SM,set:v=>SM=v});
A.pmGrp=v=>{PMG=v;A.t_pm()};
A.perm=async(uid,sid,g)=>{await setDoc(doc(db,'permissions',uid+'_'+sid),{uid,sectionId:sid,mockId:sid.split('_')[0],granted:g},{merge:true});log(`Ruxsat ${g?'berildi':'olindi'}: ${sid}`);A.t_pm()};
/* Guruhga ruxsat: berilgan sana (grantedDate) ham saqlanadi */
A.gperm=async(groupName,sid,g)=>{
 const mid=sid.split('_')[0],p=n=>String(n).padStart(2,'0'),d0=new Date(),
  today=d0.getFullYear()+'-'+p(d0.getMonth()+1)+'-'+p(d0.getDate());
 await setDoc(doc(db,'group_permissions',gslug(groupName)+'_'+sid),{groupName,sectionId:sid,mockId:mid,granted:g,grantedDate:g?today:'',updatedAt:serverTimestamp()});
 const stSnap=await col('students');
 const members=stSnap.docs.filter(d=>norm(d.data().group)===norm(groupName));
 await Promise.all(members.map(d=>setDoc(doc(db,'permissions',d.id+'_'+sid),{uid:d.id,sectionId:sid,mockId:mid,granted:g,fromGroup:groupName,grantedDate:g?today:''},{merge:true})));
 log(`Guruh ruxsati (${groupName}) ${g?'berildi':'olindi'}: ${sid} (${members.length} talaba)`);
 A.t_pm();
};

/* ===== Natijalar (admin): mock → sana → talaba → 3 bo'lim → PDF, Bulk Tasdiqlash va ZIP Eksport ===== */
document.head.insertAdjacentHTML('beforeend','<style>'+
'.pn:not(.all) tr.okr{display:none}.pn.hid{display:none}.lk{cursor:pointer;color:var(--b);font-weight:700}'+
'#rep{display:none}'+
'@media print{body>*:not(#rep){display:none!important}#rep{display:block!important;color:#000;background:#fff;font:13px/1.5 Arial,sans-serif}@page{margin:14mm}}'+
'.rp h1{margin:0;font-size:22px}.rp h2{font-size:16px;margin:18px 0 6px;border-bottom:2px solid #888;padding-bottom:3px}.rp h3{font-size:14px;margin:12px 0 4px}'+
'.rp table{width:100%;border-collapse:collapse;margin:6px 0}.rp th,.rp td{border:1px solid #999;padding:4px 8px;text-align:left;background:#fff;color:#000}.rp th{background:#eee}.rp tr{page-break-inside:avoid}'+
'.rp .tx{white-space:pre-wrap;border:1px solid #bbb;padding:8px;margin:4px 0}.rp .hd{display:flex;align-items:center;gap:12px}.rp .hd img{width:54px;height:54px;border-radius:50%}'+
'</style>');
const dkey=t=>{if(!t?.toDate)return '';const d=t.toDate(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())},
 fd=s=>s?String(s).split('-').reverse().join('.'):'—',CR=['Task Achievement/Response','Coherence & Cohesion','Lexical Resource','Grammatical Range & Accuracy'];
let RS={v:'m',mock:'',date:'',grp:'',q:'',tab:'writing',sm:'',su:'',back:'m',cur:[],S:{}},RD={N:{},G:{},M:{},A:[]},RES={},RK={},ATT={};
async function rload(){
 const [a,s,ms,r]=await Promise.all([col('attempts'),col('students'),col('mocks'),col('results')]);
 RD={N:{},G:{},M:{},A:[]};s.forEach(d=>{RD.N[d.id]=d.data().name;RD.G[d.id]=d.data().group||''});ms.forEach(d=>RD.M[d.id]=d.data());
 RES={};r.forEach(d=>RES[d.id]=d.data());
 const dr=await col('aidrafts').catch(()=>({docs:[]}));AIDR={};dr.docs.forEach(d=>AIDR[d.id]=d.data().saved?2:1);
 ATT={};a.forEach(d=>{ATT[d.id]={id:d.id,...d.data()}});RD.A=Object.values(ATT);
 RK=await col('keys').then(k=>{const o={};k.forEach(d=>o[d.id]=d.data().map||{});return o}).catch(async()=>{const o={};for(const m of ms.docs)for(const t of ['listening','reading']){const d=await getDoc(doc(db,'keys',m.id+'_'+t)).catch(()=>null);if(d&&d.exists())o[d.id]=d.data().map||{}}return o})}
const grade=at=>{const k=RK[at.sectionId];if(!k)return null;const a=at.answers||{},nums=Object.keys(k).map(Number).sort((x,y)=>x-y);let c=0,w=0,b=0;
 const rows=nums.map(n=>{const g=norm(a[n]),ok=!!g&&k[n].includes(g);g?(ok?c++:w++):b++;return{n,given:a[n]||'',key:k[n].join(' / '),ok,blank:!g}});
 return{rows,c,w,b,tot:nums.length,bd:band(c,nums.length||40,at.type)}};
const sb=at=>{if(!at)return{st:'-'};if(at.status!=='submitted')return{st:'prog'};const r=RES[at.id];
 if(at.type=='writing')return r?.band!=null?{st:'ok',band:r.band}:{st:'wait'};
 const g=grade(at);if(r?.band!=null)return{st:'ok',band:r.band,g};return g?{st:'ok',band:g.bd,auto:1,g}:{st:'wait'}};
const ovl=g=>{const b=SEC.map(t=>sb(g.S[t]).band);return b.every(x=>x!=null)?Math.round(b.reduce((x,y)=>x+y)/3*2)/2:null};
const cell2=at=>{const s=sb(at);if(s.st=='-')return '<span class=mut>—</span>';if(s.st=='prog')return '<span class=tag>Jarayonda</span>';if(s.st=='wait')return '<span class=tag>Baholanmagan</span>';
 return `<b>${s.band}</b>${s.g?` <small>${s.g.c}/${s.g.tot}</small>`:''}${s.auto?' <small>*</small>':''}`};

function rrows(mock,date,q,grp=''){const G={};
 RD.A.forEach(a=>{
  if(mock&&a.mockId!=mock)return;
  if(date&&dkey(a.startedAt)!=date)return;
  if(grp&&norm(RD.G[a.uid]||'')!==norm(grp))return;
  const k=a.uid+'|'+a.mockId,g=G[k]=G[k]||{uid:a.uid,mockId:a.mockId,t:0,d:'',S:{}};
  g.S[a.type]=a;
  const t=a.startedAt?.toMillis?.()||0;
  if(t>=g.t){g.t=t;g.d=dkey(a.startedAt)}
 });
 return Object.values(G).filter(g=>norm((RD.N[g.uid]||'')+' '+(RD.G[g.uid]||'')).includes(norm(q))).sort((x,y)=>y.t-x.t||String(RD.N[x.uid]).localeCompare(String(RD.N[y.uid])))}

function rtbl(){const full=RS.v=='a',rows=rrows(full?'':RS.mock,full?'':RS.date,RS.q,RS.grp);RS.cur=rows;
 const grps=[...new Set(Object.values(RD.G).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 $('#rt').innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
  <b>${rows.length} ta talaba</b>
  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
   <button onclick="A.approveAll(this)">✅ Hammaga natijalarni tasdiqlash</button>
   <button onclick="A.aiAll()">🤖 Hamma writingni AI bilan tekshirish</button>
   <button class=s onclick="A.aiRules()">⚙️ AI ko'rsatmalari</button>
   <select id=exGrp style="width:auto;margin:0;padding:7px 10px" title="Eksport uchun guruh">
    <option value="">Barcha guruhlar</option>
    ${grps.map(g=>`<option value="${esc(g)}" ${norm(RS.grp)===norm(g)?'selected':''}>${esc(g)}</option>`).join('')}
   </select>
   <select id=exSec style="width:auto;margin:0;padding:7px 10px" title="Eksport uchun bo'lim">
    <option value="writing">✍️ Writing (ZIP)</option>
    <option value="reading">📖 Reading (ZIP)</option>
    <option value="listening">🎧 Listening (ZIP)</option>
   </select>
   <button class=s onclick="A.bulkZip(this)">📦 ZIP eksport</button>
   <button class=s onclick="A.csv()">CSV eksport</button>
   <button class=s onclick="A.grpPdf(this)">📄 Guruh PDF (barcha mocklar)</button>
   <button class=s onclick="A.bulkRetake()">🔁 Qayta ruxsat (tanlangan bo'lim)</button>
  </div>
 </div>`+
 (rows.length?`<table><tr><th>Talaba</th><th>Guruh</th>${full?'<th>Mock</th>':''}<th>Sana</th><th>🎧 Listening</th><th>📖 Reading</th><th>✍️ Writing</th><th>Umumiy</th></tr>${rows.map(g=>`<tr><td><a class=lk onclick="A.stu('${g.mockId}','${g.uid}')">${esc(RD.N[g.uid]||'—')}</a>${AIDR[g.uid+'_'+g.mockId+'_writing']==1?' <span class=tag style="margin-left:6px;background:#fef3c7;color:#92400e" title="AI qoralamasi tayyor, hali tasdiqlanmagan">🤖 AI: tasdiqlash kutilmoqda</span>':AIDR[g.uid+'_'+g.mockId+'_writing']==2?' <span class=tag style="margin-left:6px" title="AI yordamida tekshirilgan">🤖 AI</span>':''}</td><td>${esc(RD.G[g.uid]||'')}</td>${full?`<td>${esc(RD.M[g.mockId]?.title||'—')}</td>`:''}<td>${fd(g.d)}</td>${SEC.map(t=>`<td>${cell2(g.S[t])}</td>`).join('')}<td><b>${ovl(g)??'—'}</b></td></tr>`).join('')}</table>`:'<p class=mut>Bu yerda hali hech kim ishlamagan</p>')+
 `<p class=mut><small>* — avtomatik hisoblangan band, talabaga hali ko'rsatilmagan ("✅ Hammaga natijalarni tasdiqlash" tugmasini bossangiz, jadvaldagi barcha talabalarning Listening va Reading natijalari hamda 1–40 savollar tahlili birdaniga tasdiqlanadi).</small></p>`}

/* ---- Hammaga bir tugma bilan tasdiq berish (Listening + Reading, 1–40 to'liq tafsilotlar bilan) ---- */
A.approveAll=async btn=>{
 const rows=RS.cur||[];
 if(!rows.length)return alert('Tasdiqlash uchun talabalar topilmadi.');
 const targets=[];
 rows.forEach(g=>{
  ['listening','reading'].forEach(t=>{
   const at=g.S[t];
   if(!at||at.status!=='submitted')return;
   const gr=grade(at);
   if(!gr)return;
   const old=RES[at.id];
   /* Yangi shkala bo'yicha band o'zgargan (qo'lda o'zgartirilmagan) natijalar ham qayta hisoblanadi */
   if(!old||old.band==null||!Array.isArray(old.details)||!old.details.length||(!old.manual&&old.band!==gr.bd)){
    targets.push({at,gr,old});
   }
  });
 });
 if(!targets.length)return alert("Jadvaldagi barcha topshirilgan Listening va Reading natijalari allaqachon tasdiqlangan ✓");
 if(!confirm(`${targets.length} ta Listening/Reading natijasi va barcha 1–40 savol javoblari tasdiqlanib, o'quvchilarga ochiladi. Davom etasizmi?`))return;
 const t0=btn?.textContent;
 if(btn){btn.disabled=true;btn.textContent='Tasdiqlanmoqda…'}
 try{
  await Promise.all(targets.map(async({at,gr,old})=>{
   const keepManual=old?.manual&&old?.band!=null;
   const o={
    uid:at.uid,
    sectionId:at.sectionId,
    mockId:at.mockId,
    type:at.type,
    correct:gr.c,
    wrong:gr.w,
    blank:gr.b,
    total:gr.tot,
    raw:gr.c,
    band:keepManual?old.band:gr.bd,
    manual:!!keepManual,
    details:gr.rows,
    t:serverTimestamp()
   };
   await setDoc(doc(db,'results',at.id),o);
   RES[at.id]=o;
  }));
  log(`Ommaviy natija tasdiqlandi: ${targets.length} ta bo'lim`);
  rtbl();
  alert(`Tayyor! ${targets.length} ta bo'lim tasdiqlandi — endi barcha o'quvchilar o'z natijalari va 1–40 savollarini (ham to'g'ri, ham xatolarini) ko'ra oladi.`);
 }catch(e){
  alert('Xato: '+(e?.message||e));
 }finally{
  if(btn){btn.disabled=false;btn.textContent=t0}
 }
};

function rview(){const v=RS.v;
 const grps=[...new Set(Object.values(RD.G).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 if(v=='m'){const C={};RD.A.forEach(a=>{const c=C[a.mockId]=C[a.mockId]||{u:new Set(),n:0};c.u.add(a.uid);c.n++});
  const ms=Object.entries(RD.M).sort((x,y)=>String(y[1].date||'').localeCompare(String(x[1].date||'')));
  pg(`<div class=card style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div><h3 style="margin:0">Mockni tanlang</h3><p class=mut style="margin:2px 0 0">Mock ustiga bosing — qaysi sanada kimlar ishlaganini ko'rasiz</p></div><button class=s onclick="A.ra()">📋 Umumiy jadval va Bulk Eksport</button></div>
  <div class=g3>${ms.map(([id,m])=>`<div class=st style="cursor:pointer" onclick="A.rm('${id}')"><small>${m.date?fd(m.date):'—'}</small><h3 style="margin:6px 0">${esc(m.title)}</h3><p class=mut>${C[id]?.u.size||0} talaba · ${C[id]?.n||0} urinish</p></div>`).join('')||"<p class=mut>Hali mock yo'q</p>"}</div>`);return}
 if(v=='a'){pg(`<div class=card><button class=s onclick="A.rb()">← Mocklar</button><h3 style="margin-top:10px">Umumiy natijalar (barcha mocklar)</h3>
  <div class=grid>
   <label>Guruh bo'yicha filtr<select onchange="A.rg(this.value)"><option value="">Barcha guruhlar</option>${grps.map(g=>`<option value="${esc(g)}" ${norm(RS.grp)===norm(g)?'selected':''}>${esc(g)}</option>`).join('')}</select></label>
   <label>Qidirish<input id=rq value="${esc(RS.q)}" placeholder="Ism yoki guruh bo'yicha qidirish" oninput="A.rq(this.value)"></label>
  </div></div><div class=card id=rt></div>`);rtbl();return}
 if(v=='k'){const m=RD.M[RS.mock]||{},ds={};RD.A.filter(a=>a.mockId==RS.mock).forEach(a=>{const d=dkey(a.startedAt);(ds[d]=ds[d]||new Set()).add(a.uid)});
  pg(`<div class=card><button class=s onclick="A.rb()">← Mocklar</button><h3 style="margin-top:10px">${esc(m.title)}</h3><div class=grid>
   <label>Sana<select onchange="A.rd(this.value)"><option value="">Barcha sanalar</option>${Object.keys(ds).sort().reverse().map(d=>`<option value="${d}" ${d==RS.date?'selected':''}>${fd(d)} (${ds[d].size} talaba)</option>`).join('')}</select></label>
   <label>Guruh<select onchange="A.rg(this.value)"><option value="">Barcha guruhlar</option>${grps.map(g=>`<option value="${esc(g)}" ${norm(RS.grp)===norm(g)?'selected':''}>${esc(g)}</option>`).join('')}</select></label>
   <label>Qidirish<input id=rq value="${esc(RS.q)}" placeholder="Ism yoki guruh" oninput="A.rq(this.value)"></label>
  </div></div><div class=card id=rt></div>`);rtbl()}}
A.t_rs=async()=>{RS.v='m';RS.date='';RS.grp='';RS.q='';await rload();rview()};
A.rm=id=>{RS.mock=id;RS.v='k';RS.date='';RS.grp='';RS.q='';rview()};
A.ra=()=>{RS.v='a';RS.grp='';RS.q='';rview()};
A.rd=v=>{RS.date=v;rtbl()};A.rg=v=>{RS.grp=v;rtbl()};A.rq=v=>{RS.q=v;rtbl()};
A.rb=()=>{RS.v=RS.v=='s'?(RS.back||'m'):'m';rview()};
A.pt=t=>{RS.tab=t;document.querySelectorAll('.pn').forEach(e=>e.classList.toggle('hid',e.id!='pn_'+t));document.querySelectorAll('.tabs a').forEach((e,i)=>e.className=['writing','reading','listening'][i]==t?'d':'')};

/* ---- Bulk Export: Barcha yoki tanlangan guruh o'quvchilari javoblarini bitta ZIP faylda yuklab olish ---- */
const loadJSZip=()=>window.JSZip?Promise.resolve(window.JSZip):new Promise((ok,no)=>{
 const s=document.createElement('script');
 s.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
 s.onload=()=>ok(window.JSZip);s.onerror=no;document.head.append(s);
});
const safeFile=s=>String(s||'Student').trim().replace(/[\\/:*?"<>|]+/g,'').replace(/\s+/g,'_')||'Student';

A.bulkZip=async btn=>{
 const sec=$('#exSec')?.value||'writing';
 const grp=$('#exGrp')?.value??RS.grp??'';
 const mockFilter=RS.v=='k'?RS.mock:'';
 const dateFilter=RS.v=='k'?RS.date:'';
 const items=RD.A.filter(a=>{
  if(a.type!==sec)return false;
  if(mockFilter&&a.mockId!==mockFilter)return false;
  if(dateFilter&&dkey(a.startedAt)!==dateFilter)return false;
  if(grp&&norm(RD.G[a.uid]||'')!==norm(grp))return false;
  return true;
 });
 if(!items.length)return alert("Tanlangan filtr bo'yicha eksport qilish uchun javoblar topilmadi.");
 const orig=btn?.textContent;
 if(btn){btn.disabled=true;btn.textContent='ZIP tayyorlanmoqda…'}
 try{
  const JSZip=await loadJSZip();
  const zip=new JSZip();
  const usedNames=new Map();
  const secTitle=sec[0].toUpperCase()+sec.slice(1);

  if(sec==='writing'){
   const secCache={},fbCache={};
   for(const a of items){
    if(!secCache[a.mockId]){
     const d=await getDoc(doc(db,'sections',a.mockId+'_writing')).catch(()=>null);
     secCache[a.mockId]=d?.exists()?d.data():{};
    }
    const fbD=await getDoc(doc(db,'feedback',a.id)).catch(()=>null);
    fbCache[a.id]=fbD?.exists()?fbD.data():{};
   }
   for(const a of items){
    const stName=RD.N[a.uid]||a.uid;
    const stGrp=RD.G[a.uid]||'—';
    const mkTitle=RD.M[a.mockId]?.title||a.mockId;
    const S=secCache[a.mockId]||{};
    const F=fbCache[a.id]||{};
    const res=RES[a.id]||{};
    const wa=a.answers||{};
    const base=`${safeFile(stName)}_${secTitle}`;
    const cnt=(usedNames.get(base)||0)+1;usedNames.set(base,cnt);
    const fname=(cnt>1?`${base}_${cnt}`:base)+'.doc';

    const docHtml='\x3Chtml xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">'
     +'\x3Chead>\x3Cmeta charset="utf-8">\x3Ctitle>'+esc(stName)+' — Writing\x3C/title>'
     +'\x3Cstyle>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.5;color:#111}h1{font-size:16pt;margin-bottom:4px}h2{font-size:13pt;margin-top:16px;border-bottom:1px solid #999;padding-bottom:3px}.meta{color:#444;margin-bottom:12px}.box{background:#f5f7fa;border:1px solid #cbd5e1;padding:10px;margin:6px 0;white-space:pre-wrap}.ans{border-left:3px solid #1fa463;padding:8px 12px;margin:8px 0;white-space:pre-wrap}table{border-collapse:collapse;width:100%;margin-top:8px}th,td{border:1px solid #999;padding:5px 8px;text-align:left}\x3C/style>'
     +'\x3C/head>\x3Cbody>'
     +'\x3Ch1>TURKISTON LC — IELTS Writing Javoblari\x3C/h1>'
     +'\x3Cdiv class="meta">\x3Cb>Talaba:\x3C/b> '+esc(stName)+' | \x3Cb>Guruh:\x3C/b> '+esc(stGrp)+' | \x3Cb>Mock:\x3C/b> '+esc(mkTitle)+' | \x3Cb>Sana:\x3C/b> '+ts(a.submittedAt||a.startedAt)+' | \x3Cb>Band:\x3C/b> '+(res.band??'Baholanmagan')+'\x3C/div>'
     +'\x3Ch2>Task 1 ('+wc(wa.t1||'')+' so\'z)\x3C/h2>'
     +'\x3Cdiv class="box">\x3Cb>Savol:\x3C/b>\n'+esc(S.t1||'')+'\x3C/div>'
     +'\x3Cdiv class="ans">'+(wa.t1?esc(wa.t1):'\x3Ci>Javob yozilmagan\x3C/i>')+'\x3C/div>'
     +'\x3Ch2>Task 2 ('+wc(wa.t2||'')+' so\'z)\x3C/h2>'
     +'\x3Cdiv class="box">\x3Cb>Savol:\x3C/b>\n'+esc(S.t2||'')+'\x3C/div>'
     +'\x3Cdiv class="ans">'+(wa.t2?esc(wa.t2):'\x3Ci>Javob yozilmagan\x3C/i>')+'\x3C/div>'
     +(F.c?.some(x=>x!=null)?'\x3Ch2>Baholash mezonlari\x3C/h2>\x3Ctable>\x3Ctr>'+CR.map(x=>'\x3Cth>'+esc(x)+'\x3C/th>').join('')+'\x3C/tr>\x3Ctr>'+F.c.map(x=>'\x3Ctd>'+(x??'—')+'\x3C/td>').join('')+'\x3C/tr>\x3C/table>':'')
     +(F.comment?'\x3Ch2>O\'qituvchi izohi\x3C/h2>\x3Cdiv class="box" style="white-space:pre-wrap">'+esc(F.comment)+'\x3C/div>':'')
     +'\x3C/body>\x3C/html>';
    zip.file(fname,'\ufeff'+docHtml);
   }
  }else{
   for(const a of items){
    const stName=RD.N[a.uid]||a.uid;
    const stGrp=RD.G[a.uid]||'—';
    const mkTitle=RD.M[a.mockId]?.title||a.mockId;
    const g=grade(a);
    const res=RES[a.id];
    const finalBand=res?.band??g?.bd??'—';
    const base=`${safeFile(stName)}_${secTitle}`;
    const cnt=(usedNames.get(base)||0)+1;usedNames.set(base,cnt);
    const fname=(cnt>1?`${base}_${cnt}`:base)+'.csv';

    const lines=[
     `Talaba,"${stName.replace(/"/g,'""')}"`,
     `Guruh,"${stGrp.replace(/"/g,'""')}"`,
     `Mock,"${mkTitle.replace(/"/g,'""')}"`,
     `Bo'lim,${secTitle}`,
     `Natija,"${g?`${g.c}/${g.tot}`:'—'}"`,
     `Band,${finalBand}`,
     '',
     'Savol #,Talaba javobi,To\'g\'ri javob,Holat'
    ];
    if(g){
     g.rows.forEach(r=>{
      const status=r.blank?'Javobsiz':r.ok?"To'g'ri":"Noto'g'ri";
      lines.push([r.n,r.given||'—',r.key,status].map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(','));
     });
    }else{
     const ans=a.answers||{};
     Object.keys(ans).sort((x,y)=>+x-+y).forEach(n=>{
      lines.push([n,ans[n],'—','Kalit topilmadi'].map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(','));
     });
    }
    zip.file(fname,'\ufeff'+lines.join('\n'));
   }
  }

  const blob=await zip.generateAsync({type:'blob'});
  const zipName=`IELTS_${secTitle}${grp?'_'+safeFile(grp):'_Barchasi'}.zip`;
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=zipName;
  link.click();
  log(`Bulk ZIP eksport: ${zipName} (${items.length} ta fayl)`);
 }catch(e){
  alert('ZIP yaratishda xato: '+(e?.message||e));
 }finally{
  if(btn){btn.disabled=false;btn.textContent=orig}
 }
};

/* ---- bitta talaba: Writing / Reading / Listening ---- */
A.stu=async(mid,uid,tab)=>{if(RS.v!='s')RS.back=RS.v;RS.v='s';RS.sm=mid;RS.su=uid;if(tab)RS.tab=tab;
 const aid=t=>uid+'_'+mid+'_'+t,at=t=>ATT[aid(t)],M=RD.M[mid]||{},
  [ws,fb]=await Promise.all([getDoc(doc(db,'sections',mid+'_writing')).catch(()=>null),getDoc(doc(db,'feedback',aid('writing'))).catch(()=>null)]),
  S=ws&&ws.exists()?ws.data():{};RS.S=S;
 const dd=fb&&fb.exists()?null:await getDoc(doc(db,'aidrafts',aid('writing'))).catch(()=>null),draft=!!(dd&&dd.exists()),F=fb&&fb.exists()?fb.data():draft?dd.data():{};
 const wA=at('writing'),wa=wA?.answers||{},
 wp=!wA?"<p class=mut>Bu bo'lim ishlanmagan</p>":`<p class=mut>Holat: ${wA.status=='submitted'?'topshirilgan · '+ts(wA.submittedAt):'jarayonda (hali topshirmagan)'}</p>`+[1,2].map(i=>`<h4>Task ${i} · ${wc(wa['t'+i]||'')} so'z</h4><div class=box><b>Savol</b><div style="white-space:pre-wrap">${esc(S['t'+i])}</div>${i==1&&/^data:image\//.test(S.img||'')?`<img src="${esc(S.img)}" style="max-width:100%;margin-top:8px">`:''}</div><p style="white-space:pre-wrap;border-left:3px solid var(--b);padding-left:12px">${wa['t'+i]?esc(wa['t'+i]):'<i>Yozilmagan</i>'}</p>`).join('')+(wA.status=='submitted'?`<h4>Baholash</h4>${AIDR[wA.id]==2?'<p><span class=tag>🤖 AI yordamida tekshirilgan</span></p>':''}${draft?'<p class=no><b>🤖 AI qoralamasi — hali saqlanmagan. Tekshirib, Saqlash tugmasini bosing.</b></p>':''}<p><button class=s onclick="A.aiW('${wA.id}',this)">🤖 AI bilan tekshirish</button> <button class=s onclick="A.aiRules()">⚙️ AI ko'rsatmalari</button> <small class=mut id=aist>AI bahosi taxminiy. Ko'rib chiqing, keyin Saqlash tugmasini bosing.</small></p>${CR.map((x,i)=>`<label>${x}<input class=fc type=number step=.5 min=0 max=9 value="${F.c?.[i]??''}"></label>`).join('')}<textarea id=fcm rows=${draft?16:4} placeholder="Izoh">${esc(F.comment)}</textarea><button onclick="A.saveW('${wA.id}')">Saqlash</button>`:''),
 rp=t=>{const a=at(t);if(!a)return "<p class=mut>Bu bo'lim ishlanmagan</p>";if(a.status!=='submitted')return '<p class=mut>Hali topshirilmagan (jarayonda)</p>';const g=grade(a);if(!g)return '<p class=no>Javob kaliti topilmadi</p>';const r=RES[a.id];
  return `<p>Jami: ${g.tot} · To'g'ri: <b class=ok>${g.c}</b> · Noto'g'ri: <b class=no>${g.w}</b> · Javobsiz: ${g.b} · Band: <b>${r?.band??g.bd}</b>${r?.band==null?' (avtomatik)':''}</p>
  <div style="display:flex;gap:8px;align-items:end;flex-wrap:wrap"><label>Band'ni qo'lda o'zgartirish (ixtiyoriy)<input id=ov_${a.id} type=number step=.5 min=0 max=9 value="${r?.manual?r.band:''}"></label><button onclick="A.saveR('${a.id}')">Natijani saqlash va talabaga ko'rsatish</button><button class=s onclick="this.closest('.pn').classList.toggle('all')">To'g'rilarni ko'rsatish / yashirish</button></div>
  ${g.w+g.b==0?"<p class=ok><b>Xato yo'q 🎉</b></p>":''}<table><tr><th>#</th><th>Talaba javobi</th><th>To'g'ri javob</th><th></th></tr>${g.rows.map(x=>`<tr class="${x.ok?'okr':''}"><td>${x.n}</td><td>${esc(x.given||'—')}</td><td>${esc(x.key)}</td><td class="${x.ok?'ok':'no'}">${x.blank?'Javobsiz':x.ok?"To'g'ri":"Noto'g'ri"}</td></tr>`).join('')}</table>`},
 P={writing:wp,reading:rp('reading'),listening:rp('listening')},L={writing:'✍️ Writing',reading:'📖 Reading',listening:'🎧 Listening'},
 sm=SEC.map(t=>sb(at(t))),vals=sm.map(s=>s.band!=null?s.band+(s.auto?'*':''):s.st=='prog'?'Jarayonda':s.st=='wait'?'Baholanmagan':'—'),ob=ovl({S:{listening:at('listening'),reading:at('reading'),writing:at('writing')}});
 pg(`<div class=card><button class=s onclick="A.rb()">← Orqaga</button><h3 style="margin-top:10px">${esc(RD.N[uid]||'—')} · ${esc(M.title)}</h3><p class=mut>${esc(RD.G[uid]||'')}</p><div class=sg>${[['Listening',vals[0]],['Reading',vals[1]],['Writing',vals[2]],['Umumiy',ob??'—']].map(x=>`<div class=sc><small>${x[0]}</small><h2>${x[1]}</h2></div>`).join('')}</div><p style="margin-top:12px"><button onclick="A.pdf(this)">⬇ PDF yuklash (hammasi bitta faylda)</button></p>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${SEC.filter(t=>at(t)).map(t=>`<button class=s onclick="A.retake('${aid(t)}')">🔁 ${t} — qayta ishlashga ruxsat</button>`).join('')}${SEC.map(t=>`<button class=s onclick="A.extra('${uid}','${mid}_${t}')">⏱ ${t} +vaqt</button>`).join('')}</div><div id=hx style="margin-top:12px"></div></div>
 <div class=card><div class=tabs>${['writing','reading','listening'].map(t=>`<a class="${t==RS.tab?'d':''}" onclick="A.pt('${t}')">${L[t]}</a>`).join('')}</div>${['writing','reading','listening'].map(t=>`<div class="pn ${t==RS.tab?'':'hid'}" id=pn_${t}>${P[t]}</div>`).join('')}</div>`);
 A.hist(mid,uid)};

/* ---------- Qayta ishlash huquqi ---------- */
A.retake1=async aid=>{
 const at=ATT[aid];if(!at)return;
 const fb=at.type=='writing'?await getDoc(doc(db,'feedback',aid)).catch(()=>null):null;
 await addDoc(collection(db,'history'),{uid:at.uid,sectionId:at.sectionId,mockId:at.mockId,type:at.type,status:at.status,answers:at.answers||{},startedMs:at.startedAt?.toMillis?.()||null,submittedMs:at.submittedAt?.toMillis?.()||null,result:RES[aid]||null,feedback:fb?.exists()?fb.data():null,archivedAt:serverTimestamp()});
 await deleteDoc(doc(db,'attempts',aid));
 await deleteDoc(doc(db,'aidrafts',aid)).catch(()=>{});
 await deleteDoc(doc(db,'results',aid)).catch(()=>{});
 if(fb?.exists())await deleteDoc(doc(db,'feedback',aid)).catch(()=>{});
 await setDoc(doc(db,'permissions',at.uid+'_'+at.sectionId),{uid:at.uid,sectionId:at.sectionId,mockId:at.mockId,granted:true},{merge:true});
 log(`Qayta ishlashga ruxsat: ${RD.N[at.uid]||at.uid} · ${at.sectionId}`);
};
A.retake=async aid=>{
 if(!confirm("Eski urinish arxivga o'tadi va o'quvchi bu bo'limni qaytadan ishlay oladi. Davom etasizmi?"))return;
 try{await A.retake1(aid);await rload();alert("Ruxsat berildi. O'quvchida START tugmasi chiqdi.");A.stu(RS.sm,RS.su)}catch(e){alert('Xato: '+e.message)}
};
A.bulkRetake=async()=>{
 const sec=$('#exSec')?.value||'writing',grp=$('#exGrp')?.value??RS.grp??'';
 const items=RD.A.filter(a=>a.type===sec&&(RS.v!='k'||(a.mockId===RS.mock&&(!RS.date||dkey(a.startedAt)===RS.date)))&&(!grp||norm(RD.G[a.uid]||'')===norm(grp)));
 if(!items.length)return alert('Mos urinish topilmadi');
 if(!confirm(`${items.length} ta ${sec} urinishi arxivlanadi va o'quvchilar qayta ishlay oladi. Davom etasizmi?`))return;
 try{for(const a of items)await A.retake1(a.id);log(`Ommaviy qayta ruxsat: ${sec} (${items.length} ta)`);await rload();rview();alert('Tayyor')}catch(e){alert('Xato: '+e.message)}
};

/* ---------- Qo'shimcha vaqt (individual) ---------- */
A.extra=async(uid,sid)=>{
 const v=prompt("Qo'shimcha vaqt (daqiqa). 0 = olib tashlash:","10");if(v===null)return;
 await setDoc(doc(db,'permissions',uid+'_'+sid),{uid,sectionId:sid,mockId:sid.split('_')[0],granted:true,extra:Math.max(0,+v||0)},{merge:true});
 log(`Qo'shimcha vaqt: ${RD.N[uid]||uid} · ${sid} · ${+v||0} daq`);alert('Saqlandi');
};

/* ---------- Oldingi urinishlar tarixi ---------- */
A.hist=async(mid,uid)=>{const el=$('#hx');if(!el)return;
 const s=await getDocs(query(collection(db,'history'),where('uid','==',uid))).catch(()=>null);
 const h=(s?.docs||[]).map(d=>d.data()).filter(x=>x.mockId==mid).sort((a,b)=>(b.archivedAt?.seconds||0)-(a.archivedAt?.seconds||0));
 if(!h.length)return;
 el.innerHTML=`<h4>Oldingi urinishlar</h4><table><tr><th>Bo'lim</th><th>Boshlangan</th><th>Band</th><th>Javoblar soni</th><th>Arxivlangan</th></tr>${h.map(x=>`<tr><td>${esc(x.type)}</td><td>${x.startedMs?new Date(x.startedMs).toLocaleString('uz'):'—'}</td><td>${x.result?.band??'—'}</td><td>${Object.keys(x.answers||{}).length}</td><td>${ts(x.archivedAt)}</td></tr>`).join('')}</table>`};

/* ---------- Admin natijani saqlaganda barcha 1–40 savol tahlili (details) ham bazaga yoziladi ---------- */
A.saveR=async aid=>{const at=ATT[aid],g=grade(at),ov=$('#ov_'+aid).value;if(!g)return alert('Javob kaliti topilmadi');
 const o={uid:at.uid,sectionId:at.sectionId,mockId:at.mockId,type:at.type,correct:g.c,wrong:g.w,blank:g.b,total:g.tot,raw:g.c,band:ov!==''?+ov:g.bd,manual:ov!=='',details:g.rows,t:serverTimestamp()};
 await setDoc(doc(db,'results',aid),o);RES[aid]=o;log('Natija saqlandi: '+aid);alert("Saqlandi — natija va barcha 1–40 savollar talabaga ko'rinadi");A.stu(RS.sm,RS.su)};
/* Ikki task natijasini birlashtirish: Task 2 ikki barobar vaznga ega */
const aiMerge=res=>{const sum=res.reduce((a,x)=>a+x.task,0);
 return{c:[0,1,2,3].map(k=>Math.round(res.reduce((a,x)=>a+x.c[k]*x.task,0)/sum*2)/2),
  comment:res.map(x=>`TASK ${x.task}\n`+(x.errors.length?'Xatolar:\n'+x.errors.map((e,n)=>`${n+1}) ${e.original} → ${e.correction}\n   ${e.explanation}`).join('\n'):'Jiddiy xato topilmadi.')+'\nMaslahat: '+x.advice).join('\n\n')}};

/* ---------- Ommaviy AI tekshiruvi: navbat bilan, natija faqat admin ko'radigan qoralama bo'lib saqlanadi ---------- */
let AIRUN=false,AISTOP=false,AIDR={};
const aiWait=async sec=>{for(let i=0;i<sec&&!AISTOP;i++)await new Promise(r=>setTimeout(r,1000))};
const aiTask=async(aid,task)=>{let err;
 for(const delay of[0,20,45]){await aiWait(delay);if(AISTOP)throw Error("To'xtatildi");
  try{const r=await fetch('/aicheck',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({tok:getToken(),aid,task})}),j=await r.json().catch(()=>({}));
   if(r.ok&&j.c)return{task,...j};
   err=Error(j.error||'Server xatosi ('+r.status+')');if([400,403,404,500].includes(r.status))break}
  catch(e){err=e}}
 throw err};
A.aiAll=async()=>{
 if(AIRUN)return alert('AI tekshiruvi allaqachon ketyapti');
 const grp=$('#exGrp')?.value||'';
 const fbs=await col('feedback').catch(e=>null),drs=await col('aidrafts').catch(e=>null);
 if(!fbs||!drs)return alert("Ma'lumot o'qilmadi. api.mjs yangilanganini tekshiring");
 const done=new Set([...fbs.docs,...drs.docs].map(d=>d.id));
 const list=RS.cur.filter(g=>!grp||norm(RD.G[g.uid]||'')===norm(grp)).map(g=>ATT[g.uid+'_'+g.mockId+'_writing'])
  .filter(a=>a&&a.status==='submitted'&&!done.has(a.id)&&[1,2].some(i=>String(a.answers?.['t'+i]||'').trim()));
 if(!list.length)return alert("Tekshirilmagan writing topilmadi (baholangan yoki AI qoralamasi borlar o'tkazib yuboriladi)");
 if(!confirm(`${list.length} ta writing navbat bilan AI'ga yuboriladi. Tugaguncha sahifani yopmang va yangilamang. Davom etasizmi?`))return;
 AIRUN=true;AISTOP=false;let ok=0,bad=[],row=0;
 const box=document.createElement('div');box.style.cssText='position:fixed;right:16px;bottom:16px;z-index:9999;background:#111827;color:#fff;padding:14px 18px;border-radius:12px;max-width:340px;font-size:14px';
 const txt=document.createElement('div'),stop=document.createElement('button');stop.textContent="To'xtatish";stop.onclick=()=>{AISTOP=true;stop.disabled=true};box.append(txt,stop);document.body.append(box);
 const guard=e=>{e.preventDefault();e.returnValue=''};addEventListener('beforeunload',guard);
 try{for(let n=0;n<list.length&&!AISTOP;n++){const a=list[n],nm=RD.N[a.uid]||a.uid;
   txt.textContent=`🤖 AI tekshirmoqda: ${n+1}/${list.length} · ${nm} (tayyor: ${ok}, xato: ${bad.length})`;
   try{const res=[];for(const i of[1,2])if(String(a.answers?.['t'+i]||'').trim()){res.push(await aiTask(a.id,i));await aiWait(6)}
    const o=aiMerge(res);if(res.length<2)o.comment=`(Faqat Task ${res[0].task} yozilgan)\n`+o.comment;
    await setDoc(doc(db,'aidrafts',a.id),{uid:a.uid,c:o.c,comment:o.comment});AIDR[a.id]=1;ok++;row=0}
   catch(e){if(AISTOP)break;bad.push(nm+': '+e.message);if(++row>=3){AISTOP=true;bad.push("Ketma-ket 3 ta xato: tekshiruv to'xtatildi")}}}}
 finally{AIRUN=false;removeEventListener('beforeunload',guard);box.remove()}
 log(`Ommaviy AI tekshiruvi: ${ok}/${list.length}`);
 if($('#rt'))rtbl();
 alert(`Tayyor qoralama: ${ok}/${list.length}`+(bad.length?'\n\nXatolar:\n'+bad.slice(0,6).join('\n'):'')+"\n\nHar bir talabaning Writing'ini ochib, tekshiring va Saqlash tugmasini bosing. Qolganlarini tugmani qayta bosib davom ettirasiz.")};

/* AI qanday baholashi va feedback berishi: o'qituvchi shu oynada yozadi (faqat admin ko'radi) */
A.aiRules=async()=>{if($('#airm'))return;
 let cur='';try{const d=await getDoc(doc(db,'settings','ai'));if(d.exists())cur=d.data().rules||''}catch(e){return alert("Ko'rsatmalar o'qilmadi: "+e.message)}
 const w=document.createElement('div');w.id='airm';w.style.cssText='position:fixed;inset:0;z-index:9998;background:#0008;display:flex;align-items:center;justify-content:center;padding:16px';
 w.innerHTML=`<div class=card style="width:min(720px,100%);max-height:90vh;margin:0"><h3>⚙️ AI ko'rsatmalari</h3><p class=mut>AI qanday baholashi va feedback berishini yozing. Barcha keyingi tekshiruvlarga qo'llanadi. Bo'sh qoldirilsa, standart qoidalar ishlaydi. Talabalarning shaxsiy ma'lumotini yozmang.</p><textarea id=airt rows=14 maxlength=8000 placeholder="Masalan:&#10;1) IELTS rasmiy band descriptorlari bo'yicha qat'iy bahola.&#10;2) Har bir mezon uchun nega shu band qo'yilganini yoz.&#10;3) Feedback o'zbek tilida, sodda bo'lsin."></textarea><button id=airs>Saqlash</button> <button class=s id=airc>Bekor qilish</button></div>`;
 document.body.append(w);$('#airt').value=cur;$('#airc').onclick=()=>w.remove();
 $('#airs').onclick=async()=>{try{await setDoc(doc(db,'settings','ai'),{rules:$('#airt').value.trim()});w.remove();log("AI ko'rsatmalari yangilandi");alert('Saqlandi')}catch(e){alert('Saqlanmadi: '+e.message)}}};

/* AI tekshiruvi: maydonlarni to'ldiradi, lekin saqlamaydi */
A.aiW=async(aid,btn)=>{const ans=ATT[aid]?.answers||{},tasks=[1,2].filter(i=>String(ans['t'+i]||'').trim());
 if(!tasks.length)return alert('Yozilgan matn yo\'q');
 const box=$('#fcm'),fc=[...document.querySelectorAll('.fc')];
 if((box.value.trim()||fc.some(x=>x.value!==''))&&!confirm('Hozirgi baho va izoh AI natijasi bilan almashtiriladi. Davom etasizmi?'))return;
 const t0=btn.textContent;btn.disabled=true;btn.textContent='AI tekshirmoqda… (1 daqiqagacha)';
 try{const res=await Promise.all(tasks.map(async task=>{const r=await fetch('/aicheck',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({tok:getToken(),aid,task})}),j=await r.json().catch(()=>({}));
   if(!r.ok||!j.c)throw Error(j.error||'Server xatosi ('+r.status+')');return{task,...j}}));
  const o=aiMerge(res);fc.forEach((el,k)=>el.value=o.c[k]);box.value=o.comment;window.AIUSED=aid;
  box.rows=16;
  $('#aist').textContent=(tasks.length<2?'Diqqat: faqat Task '+tasks[0]+' yozilgan, band shu bo\'yicha hisoblandi. ':'')+'AI taklifi tayyor. Tekshiring, kerak bo\'lsa o\'zgartiring va Saqlash tugmasini bosing.'}
 catch(e){alert('AI tekshiruvi bajarilmadi: '+e.message)}
 finally{btn.disabled=false;btn.textContent=t0}};
A.saveW=async aid=>{const at=ATT[aid],c=[...document.querySelectorAll('.fc')].map(x=>x.value===''?null:+x.value),v=c.filter(x=>x!=null),avg=v.length==4?Math.round(v.reduce((x,y)=>x+y,0)/4*2)/2:null;
 await setDoc(doc(db,'feedback',aid),{uid:at.uid,c,comment:$('#fcm').value});
 if(AIDR[aid]||window.AIUSED==aid){await setDoc(doc(db,'aidrafts',aid),{uid:at.uid,saved:true,t:Date.now()});AIDR[aid]=2}
 if(avg!=null){const o={uid:at.uid,sectionId:at.sectionId,mockId:at.mockId,type:'writing',band:avg,manual:true};await setDoc(doc(db,'results',aid),o);RES[aid]=o}
 log('Writing baholandi: '+aid);alert('Saqlandi'+(avg!=null?' · Writing band: '+avg:" · (band hisoblanishi uchun 4 ta mezonni ham to'ldiring)"));A.stu(RS.sm,RS.su)};

/* ---------- Admin PDF yuklab olish: Listening va Reading bo'yicha BARCHA savollar (1–40) chiqadi ---------- */
A.pdf=async btn=>{const mid=RS.sm,uid=RS.su,M=RD.M[mid]||{},S=RS.S||{},nm=RD.N[uid]||'',at=t=>ATT[uid+'_'+mid+'_'+t];
 const fc=[...document.querySelectorAll('.fc')].map(x=>x.value),cm=$('#fcm')?.value||'',wl=fc.length==4&&fc.every(x=>x!=='')?Math.round(fc.reduce((x,y)=>x+ +y,0)/4*2)/2:null;
 const sl=sb(at('listening')),sr=sb(at('reading')),sw=sb(at('writing')),wb=wl??sw.band,bs=[sl.band,sr.band,wb],ob=bs.every(x=>x!=null)?Math.round(bs.reduce((x,y)=>x+y)/3*2)/2:null;
 const gt=t=>{const a=at(t);if(!a)return "<p>Bu bo'lim ishlanmagan.</p>";if(a.status!=='submitted')return '<p>Topshirilmagan.</p>';const g=grade(a);if(!g)return '';
  return `<p>Jami: ${g.tot} · To'g'ri: ${g.c} · Noto'g'ri: ${g.w} · Javobsiz: ${g.b}</p>`+`<table><tr><th>#</th><th>Sizning javobingiz</th><th>To'g'ri javob</th><th>Holat</th></tr>${g.rows.map(x=>`<tr style="${!x.ok?'background:#fee2e2':'background:#dcfce7'}"><td>${x.n}</td><td>${esc(x.given||'—')}</td><td>${esc(x.key)}</td><td>${x.blank?'Javobsiz':x.ok?"To'g'ri":"Noto'g'ri"}</td></tr>`).join('')}</table>`};
 const wA=at('writing'),wa=wA?.answers||{},
 wt=!wA?"<p>Bu bo'lim ishlanmagan.</p>":[1,2].map(i=>`<h3>Task ${i} (${wc(wa['t'+i]||'')} so'z)</h3><div class=tx><b>Savol:</b>\n${esc(S['t'+i])}${i==1&&/^data:image\//.test(S.img||'')?`<br><img src="${esc(S.img)}" style="max-width:100%;margin-top:6px">`:''}</div><div class=tx>${wa['t'+i]?esc(wa['t'+i]):'<i>Yozilmagan</i>'}</div>`).join('')+(fc.some(x=>x!=='')?`<table><tr>${CR.map(x=>`<th>${x}</th>`).join('')}</tr><tr>${fc.map(x=>`<td>${esc(x)||'—'}</td>`).join('')}</tr></table>`:'')+(cm?`<h3>O'qituvchi izohi</h3><div class=tx>${esc(cm)}</div>`:'');
 const H=`<div class=hd><img src="${LOGO}" alt=""><div><h1>TURKISTON LC</h1><div>IELTS Mock — Umumiy natijalar varaqasi</div></div></div><h2>${esc(nm)}</h2><p>Guruh: ${esc(RD.G[uid]||'—')} · Mock: ${esc(M.title||'')}${M.date?' · '+fd(M.date):''}</p><table><tr><th>Listening</th><th>Reading</th><th>Writing</th><th>Umumiy</th></tr><tr><td>${sl.band??'—'}</td><td>${sr.band??'—'}</td><td>${wb??'—'}</td><td><b>${ob??'—'}</b></td></tr></table><h2>Listening — umumiy natija (1–40)</h2>${gt('listening')}<h2>Reading — umumiy natija (1–40)</h2>${gt('reading')}<h2>Writing</h2>${wt}`;
 const fn=('Natija - '+nm+' - '+(M.title||'mock')).replace(/[\\/:*?"<>|]+/g,' ').trim()+'.pdf',
 pr=()=>{const d=document.createElement('div');d.id='rep';d.className='rp';d.innerHTML=H;document.body.append(d);const t0=document.title;document.title=fn.replace(/\.pdf$/,'');const fin=()=>{d.remove();document.title=t0;removeEventListener('afterprint',fin)};addEventListener('afterprint',fin);setTimeout(()=>window.print(),100)},
 lb=()=>window.html2pdf?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';s.onload=ok;s.onerror=no;document.head.append(s)}),
 t0=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='PDF tayyorlanmoqda…'}
 try{await lb();const el=document.createElement('div');el.className='rp';el.style.cssText='width:720px;background:#fff;color:#000;font:13px/1.5 Arial,sans-serif';el.innerHTML=H;
  await Promise.all([...el.querySelectorAll('img')].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
  await window.html2pdf().set({margin:[10,10,10,10],filename:fn,image:{type:'jpeg',quality:.95},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:['tr','h2','h3']}}).from(el).save()}
 catch(e){alert("PDF yaratib bo'lmadi ("+(e?.message||'internet yoki kutubxona xatosi')+"). Chop etish oynasi ochiladi — u yerda 'PDF sifatida saqlash' ni tanlang.");pr()}
 finally{if(btn){btn.disabled=false;btn.textContent=t0}}};

/* ---------- Guruh PDF: tanlangan guruh o'quvchilarining barcha mocklari (ruxsat sanasi bilan) bitta faylda ---------- */
A.grpPdf=async btn=>{
 const grp=$('#exGrp')?.value||'';
 if(!grp)return alert("Avval yuqoridagi ro'yxatdan guruhni tanlang");
 const rows=rrows('','','',grp);
 if(!rows.length)return alert("Bu guruhda hali topshirilgan mock yo'q");
 const t0=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='PDF tayyorlanmoqda…'}
 try{
  const gps=await col('group_permissions').catch(()=>({docs:[]})),PD={};
  gps.docs.forEach(d=>{const x=d.data();if(norm(x.groupName)==norm(grp)&&x.granted&&x.grantedDate&&(!PD[x.mockId]||x.grantedDate<PD[x.mockId]))PD[x.mockId]=x.grantedDate});
  const by={};rows.forEach(g=>(by[g.uid]=by[g.uid]||[]).push(g));
  const ids=Object.keys(by).sort((a,b)=>String(RD.N[a]).localeCompare(String(RD.N[b])));
  const v=at=>{const s=sb(at);return s.band!=null?s.band:s.st=='prog'?'Jarayonda':s.st=='wait'?'Baholanmagan':'—'};
  const avg=u=>{const o=by[u].map(ovl).filter(x=>x!=null);return o.length?(Math.round(o.reduce((x,y)=>x+y)/o.length*2)/2).toFixed(1):'—'};
  const H=`<div class=hd><img src="${LOGO}" alt=""><div><h1>TURKISTON LC</h1><div>Guruh natijalari: ${esc(grp)}</div></div></div>
  <p>Sana: ${fd(new Date().toISOString().slice(0,10))} · Talabalar: ${ids.length}</p>
  <h2>O'rtacha natijalar</h2>
  <table><tr><th>Talaba</th><th>Mocklar soni</th><th>O'rtacha umumiy band</th></tr>${ids.map(u=>`<tr><td>${esc(RD.N[u]||'—')}</td><td>${by[u].length}</td><td><b>${avg(u)}</b></td></tr>`).join('')}</table>
  <h2>Barcha mocklar bo'yicha batafsil</h2>
  <table><tr><th>Talaba</th><th>Mock</th><th>Ruxsat sanasi</th><th>Ishlagan sana</th><th>Listening</th><th>Reading</th><th>Writing</th><th>Umumiy</th></tr>
  ${ids.map(u=>by[u].sort((a,b)=>a.t-b.t).map(g=>`<tr><td>${esc(RD.N[u]||'—')}</td><td>${esc(RD.M[g.mockId]?.title||'—')}</td><td>${PD[g.mockId]?fd(PD[g.mockId]):'—'}</td><td>${fd(g.d)}</td>${SEC.map(t=>`<td>${v(g.S[t])}</td>`).join('')}<td><b>${ovl(g)??'—'}</b></td></tr>`).join('')).join('')}</table>`;
  if(!window.html2pdf)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const el=document.createElement('div');el.className='rp';el.style.cssText='width:720px;background:#fff;color:#000;font:12px/1.5 Arial,sans-serif';el.innerHTML=H;
  await Promise.all([...el.querySelectorAll('img')].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
  await window.html2pdf().set({margin:[10,10,10,10],filename:'Guruh - '+safeFile(grp)+'.pdf',image:{type:'jpeg',quality:.95},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:['tr','h2']}}).from(el).save();
  log('Guruh PDF: '+grp);
 }catch(e){alert("PDF yaratib bo'lmadi: "+(e?.message||e))}
 finally{if(btn){btn.disabled=false;btn.textContent=t0}}
};

A.csv=()=>{const r=RS.cur||[],val=at=>{const s=sb(at);return s.band!=null?s.band:s.st=='prog'?'Jarayonda':s.st=='wait'?'Baholanmagan':''};
 const l=['Talaba,Guruh,Mock,Sana,Listening,Reading,Writing,Umumiy',...r.map(g=>[RD.N[g.uid],RD.G[g.uid],RD.M[g.mockId]?.title,fd(g.d),...SEC.map(t=>val(g.S[t])),ovl(g)??''].map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(','))].join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+l],{type:'text/csv'}));a.download='natijalar.csv';a.click()};
