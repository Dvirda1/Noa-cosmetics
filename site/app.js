if('scrollRestoration' in history)history.scrollRestoration='manual';
if(!location.hash)window.scrollTo(0,0);
/* קישורים פנימיים (תפריט, כפתורים): גוללים בלי להוסיף #… לכתובת, כדי שרענון יחזיר לראש הדף */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);
  const t=id?document.getElementById(id):null;if(!t&&id!=='top'&&id)return;e.preventDefault();
  (t||document.body).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)});
/* פתיח: נגיעה, גלילה או מקש מדלגים ישר לפתיחת העין */
(()=>{const el=document.getElementById('intro');if(!el||!document.getAnimations)return;let done=false;
const skip=()=>{if(done)return;done=true;document.getAnimations().forEach(a=>{if(/^in-/.test(a.animationName||'')&&(a.currentTime||0)<1500)a.currentTime=1500})};
el.addEventListener('pointerdown',skip);addEventListener('wheel',skip,{once:true,passive:true});addEventListener('keydown',skip,{once:true});
setTimeout(()=>el.remove(),6000)})();
const IMG=["images/img01.jpg?v=6", "images/img02.jpg?v=6", "images/img03.jpg?v=6", "images/img04.jpg?v=6", "images/img05.jpg?v=6", "images/img06.jpg?v=6", "images/img07.jpg?v=6", "images/img08.jpg?v=6", "images/img09.jpg?v=6", "images/img10.jpg?v=6", "images/img11.jpg?v=6", "images/img12.jpg?v=6", "images/img13.jpg?v=6", "images/img14.jpg?v=6", "images/img15.jpg?v=6", "images/img16.jpg?v=2", "images/img17.jpg?v=4", "images/img18.jpg?v=1"];
const API='/api';
const SERVICES=[{k:'brows',n:'עיצוב גבות',p:60},{k:'lash',n:'הרמת ריסים',p:200},{k:'lift',n:'הרמת גבות',p:150},{k:'combo',n:'חבילה משולבת',p:320}];
const DN=['ראשון','שני','שלישי','רביעי','חמישי','שישי'];
let st={svc:null,date:null,time:null},taken=new Set(),closedDays=new Set();
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const dk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
let CFG={},WA='972506473569';
function hoursFor(d){const w=d.getDay();if(w===5||w===6||closedDays.has(dk(d))||String(CFG.closed_weekdays||'6').split(/[,\s]+/).includes(String(w))||String(CFG.closed_dates||'').split(/[,\s]+/).includes(dk(d)))return[];const o=+(CFG.open||9),end=w===5?+(CFG.fri_close||13):+(CFG.close||18);const h=[];for(let x=o;x<end;x++)h.push(pad(x)+':00');return h}
const gi=u=>{const m=String(u).match(/[-\w]{25,}/);return /drive\.google|^[-\w]{25,}$/.test(u)&&m?'https://drive.google.com/thumbnail?id='+m[0]+'&sz=w1200':u};
const fixText = v => String(v ?? '').replace(/סגנוד/g,'סגנון');
/* תמונות שנבחרו בדף הניהול. b7 = תמונה מקורית, u… = תמונה שהועלתה. נשמר בדפדפן כדי שבכניסה הבאה לא תהיה החלפה מול העיניים */
let GAL=[[13,10,11,12,7,1,8,2],[17,9,3,15,6,14,18],[16],[16,5,4]].map(a=>a.map(n=>'b'+n)),galDraw=null;const GAL0=GAL;
const photoSrc=id=>/^b\d+$/.test(id)?IMG[id.slice(1)-1]:/^u[0-9a-f]{32}$/.test(id)?API+'?action=photo&id='+id:'';
function setHero(h){const e=document.querySelector('.hero-photo');if(!e)return;const src=h&&photoSrc(h.id);
  if(!src){e.style.removeProperty('background-image');e.style.removeProperty('background-position');return}
  const im=new Image();im.onload=()=>{e.style.setProperty('background-image','url("'+src+'")','important');e.style.setProperty('background-position',+h.x+'% '+ +h.y+'%','important')};im.src=src}
function setPhotos(p){const g=p&&Array.isArray(p.g)&&p.g.length===4?p.g:GAL0,ch=JSON.stringify(g)!==JSON.stringify(GAL);GAL=g;setHero(p&&p.hero);if(ch&&galDraw)galDraw()}
try{const p=JSON.parse(localStorage.getItem('noa_photos'));if(p)setPhotos(p)}catch(e){}
async function loadContent(){try{const r=await fetch(API+'?action=content',{cache:'no-cache'});const j=await r.json();CFG=j.content||{};
if('photos' in j){setPhotos(j.photos);try{j.photos?localStorage.setItem('noa_photos',JSON.stringify(j.photos)):localStorage.removeItem('noa_photos')}catch(e){}}
document.querySelectorAll('[data-c]').forEach(e=>{const v=CFG[e.dataset.c];if(v){e.textContent=fixText(v);e.style.whiteSpace='pre-line'}});
SERVICES.forEach((s,i)=>{const n=i+1;if(CFG['svc'+n+'_name'])s.n=fixText(CFG['svc'+n+'_name']);if(CFG['svc'+n+'_price'])s.p=CFG['svc'+n+'_price']});
if(CFG.whatsapp){WA=CFG.whatsapp;$('wal').href='https://wa.me/'+WA;if($('wa2'))$('wa2').href='https://wa.me/'+WA}if(CFG.phone){$('tel').href='tel:'+CFG.phone.replace(/[^\d+]/g,'');}
document.querySelectorAll('[data-img]').forEach(e=>{const v=CFG[e.dataset.img];if(v)e.style.backgroundImage='url('+gi(v)+')'});
renderSvc();renderDays();renderSlots()}catch(e){}}
const dates=[];{const t=new Date();for(let i=0;dates.length<14&&i<30;i++){const d=new Date(t.getFullYear(),t.getMonth(),t.getDate()+i);if(d.getDay()<5)dates.push(d)}}
/* תיבות בחירה נפתחות: טיפול, יום, שעה */
const ddClose=except=>document.querySelectorAll('.dd.open').forEach(x=>{if(x!==except){x.classList.remove('open');x.querySelector('.dd-btn').setAttribute('aria-expanded','false')}});
const ddOpen=id=>{const x=$('dd-'+id);ddClose(x);x.classList.add('open');x.querySelector('.dd-btn').setAttribute('aria-expanded','true')};
function ddLabel(id,v){const x=$('dd-'+id),e=x.querySelector('.dd-val');e.textContent=v||e.dataset.ph;x.classList.toggle('set',!!v)}
document.querySelectorAll('.dd').forEach(x=>x.querySelector('.dd-btn').addEventListener('click',()=>x.classList.contains('open')?ddClose():ddOpen(x.id.slice(3))));
document.addEventListener('click',e=>{if(e.target.isConnected&&!e.target.closest('.dd'))ddClose()});
function renderSvc(){$('svc').innerHTML='';SERVICES.forEach(s=>{const b=document.createElement('button');b.className='chip'+(st.svc===s.k?' on':'');b.innerHTML='<span></span><span></span>';b.firstChild.textContent=s.n;b.lastChild.textContent=s.p+' ₪';b.onclick=()=>{st.svc=s.k;renderSvc();ddClose();upd()};$('svc').appendChild(b)});
  const s=SERVICES.find(x=>x.k===st.svc);ddLabel('svc',s&&s.n+' · '+s.p+' ₪')}
function renderDays(){$('days').innerHTML='';dates.forEach(d=>{const b=document.createElement('button');const k=dk(d);b.className='chip day'+(st.date===k?' on':'');b.innerHTML='<small>'+DN[d.getDay()]+'</small><b>'+d.getDate()+'</b><small>'+pad(d.getMonth()+1)+'</small>';b.onclick=()=>{st.date=k;st.time=null;renderDays();renderSlots();upd();ddOpen('time')};$('days').appendChild(b)});
  const d=dates.find(x=>dk(x)===st.date);ddLabel('day',d&&'יום '+DN[d.getDay()]+' · '+d.getDate()+'/'+(d.getMonth()+1))}
function renderSlots(){
  const d=dates.find(x=>dk(x)===st.date);$('slots').innerHTML='';const now=new Date();ddLabel('time',st.time);
  if(!d){$('slots').innerHTML='<div class="hint" style="margin:0">קודם בחרי יום 🙂</div>';return}
  if(!hoursFor(d).length){$('slots').innerHTML='<div class="hint" style="margin:0">ביום הזה אני לא עובדת 🌿 בחרי יום אחר.</div>';return}
  hoursFor(d).forEach(h=>{const b=document.createElement('button');b.className='chip'+(st.time===h?' on':'');b.textContent=h;
    const past=dk(now)===st.date&&parseInt(h)<=now.getHours();
    b.disabled=past||taken.has(st.date+'_'+h);
    b.onclick=()=>{st.time=h;renderSlots();upd();ddClose()};$('slots').appendChild(b)});
}
const phN=()=>$('ph').value.replace(/\D/g,'').replace(/^972/,'0');
const needForm=()=>SERVICES.findIndex(s=>s.k===st.svc)>0;   /* הכול חוץ מעיצוב גבות: קודם טופס וחתימה */
function upd(){$('go').textContent=needForm()?'המשך לטופס וחתימה':'אישור התור';$('go').disabled=!(st.svc&&st.date&&st.time&&$('nm').value.trim().length>1&&/^05\d{8}$/.test(phN()))}
function show(t,err){const m=$('msg');m.textContent=t;m.className='msg show'+(err?' err':'')}
['nm','ph'].forEach(i=>$(i).addEventListener('input',upd));
const post=b=>fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(b)}).then(r=>r.json());
const WHY={invalid:'נראה שאחד הפרטים לא תקין. בדקי שהשם בעברית או באנגלית, הטלפון נייד ישראלי והאימייל נכון.',limit:'כבר יש שני תורים עתידיים על המספר הזה. לתור נוסף פני אליי בוואטסאפ 💗',busy:'יש עומס כרגע. נסי שוב בעוד כמה דקות או פני אליי בוואטסאפ.',form:'לטיפול הזה צריך למלא טופס. רענני את הדף ונסי שוב.',error:'לא הצלחנו לשמור את התור. נסי שוב או פני אליי בוואטסאפ.'};
function refused(reason,key){if(WHY[reason])show(WHY[reason],true);else{show('מצטערת, השעה הזו כבר נתפסה. בחרי שעה אחרת.',true);taken.add(key);st.time=null;renderSlots()}upd()}
$('go').onclick=async()=>{
  const key=st.date+'_'+st.time,svc=SERVICES.find(s=>s.k===st.svc).n,d=dates.find(x=>dk(x)===st.date),when='ביום '+DN[d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1)+' בשעה '+st.time;
  const b={key,name:$('nm').value.trim(),phone:phN(),service:svc,email:$('em').value.trim(),website:$('website').value};
  const booked=()=>{
    show('התור נקבע! 🎉 נשמח לראות אותך '+when+'.');
    $('msg').insertAdjacentHTML('beforeend','<br><a href="https://wa.me/'+WA+'?text='+encodeURIComponent('היי נעה, קבעתי תור ל'+svc+' '+when+'. שם: '+b.name)+'" style="color:var(--accent)">שליחת אישור בוואטסאפ</a>');
    taken.add(key);st.time=null;renderSlots();upd()};
  $('go').disabled=true;
  try{
    if(needForm()){const h=await post({action:'hold',...b});if(!h.ok)return refused(h.reason,key);$('msg').className='msg';formDialog(b,h,when,booked);upd();return}
    const j=await post(b);j.ok?booked():refused(j.reason,key);
  }catch(e){show(WHY.error,true);upd()}
};
/* הטופס נפתח מעל האתר. השעה שמורה 10 דקות, והתור נקבע רק אחרי החתימה */
function formDialog(b,h,when,booked){
  const D=document.createElement('dialog');D.className='nfd';D.setAttribute('aria-labelledby','nfdt');
  D.innerHTML='<div class="nfd-top"><h2 id="nfdt" tabindex="-1"></h2><span class="nfd-time" role="timer" aria-label="הזמן שנשאר לשמירת השעה"></span><button type="button" class="nfd-x" aria-label="סגירה בלי לקבוע תור">✕</button></div>'
   +'<div class="nfd-body"><p class="nfd-lead">השעה שמורה לך ל-10 דקות. התור נקבע רק אחרי החתימה.</p><div class="nfd-form"></div></div><div class="nfd-foot"><p role="alert" hidden></p><button type="button" class="nf-go"></button></div>';
  const q=s=>D.querySelector(s),go=q('.nf-go'),tm=q('.nfd-time'),al=q('.nfd-foot p'),OK='חתימה וקביעת התור';
  q('h2').textContent='טופס לפני '+b.service;q('h2').insertAdjacentHTML('beforeend','<small></small>');q('small').textContent=when;
  const f=NoaForm.mount(q('.nfd-form'),h.form,{name:b.name,lock:true});let end=0,tok='',out=false,busy=false,warned=false;
  const say=t=>{al.textContent=t;al.hidden=!t};
  const arm=x=>{end=Date.now()+x.left*1000;tok=x.t;out=warned=false;say('');go.textContent=OK;tick()};
  const tick=()=>{const l=Math.max(0,Math.ceil((end-Date.now())/1000));tm.textContent=Math.floor(l/60)+':'+pad(l%60);tm.classList.toggle('low',l<=60);
    if(l<=60&&l>0&&!warned&&!busy){warned=true;say('נשארה דקה לסיום')}
    if(!l&&!out&&!busy){out=true;say('עברו 10 דקות והשעה השתחררה. מה שמילאת נשאר כאן.');go.textContent='לשמור לי שוב את השעה'}};
  const iv=setInterval(tick,500);
  const close=()=>{clearInterval(iv);document.documentElement.style.overflow='';D.close();D.remove();upd()};
  const leave=()=>{if(busy||(f.dirty()&&!confirm('לצאת מהטופס? התור לא ייקבע, ומה שמילאת יימחק.')))return;if(!out)post({action:'release',key:b.key,t:tok}).catch(()=>{});close();$('go').focus()};
  q('.nfd-x').onclick=leave;D.addEventListener('cancel',e=>{e.preventDefault();leave()});
  go.onclick=async()=>{
    if(busy)return;
    if(out){busy=go.disabled=true;try{const x=await post({action:'hold',...b});if(x.ok)arm(x);else if(x.reason==='taken'){close();refused('taken',b.key)}else say(WHY[x.reason]||WHY.error)}catch(e){say('אין חיבור. נסי שוב.')}busy=go.disabled=false;return}
    const a=f.get();if(!a)return;busy=go.disabled=true;go.textContent='קובעת את התור…';say('');
    try{const j=await post({...b,hold:tok,form:a});
      if(j.ok){close();booked();$('msg').scrollIntoView({block:'center'});return}
      if(j.reason==='expired')end=0;else if(j.reason==='formbad')say('אחד הפרטים בטופס לא תקין. בדקי ונסי שוב.');else if(j.reason==='taken'){close();refused('taken',b.key);return}else say(WHY[j.reason]||WHY.error)
    }catch(e){say('אין חיבור. נסי שוב, מה שמילאת נשאר כאן.')}
    busy=go.disabled=false;go.textContent=OK;tick()};
  document.body.append(D);document.documentElement.style.overflow='hidden';D.showModal();q('h2').focus();arm(h)}
renderSvc();renderDays();renderSlots();
const contentReady=API?loadContent():Promise.resolve();
if(API){const ld=async()=>{try{const r=await fetch(API+'?action=taken');const j=await r.json();taken=new Set(j.taken);closedDays=new Set(j.closed||[]);renderSlots()}catch(e){}};ld();setInterval(ld,30000)}
if($('heroimg'))$('heroimg').style.backgroundImage='url('+IMG[2]+')';
/* טיפולים בקליניקה: לחיצה על ריבוע פותחת מתחת תיאור, מחיר וגלריה של אותו טיפול */
(()=>{/* הסדר על המסך (הרמת ריסים ראשונה) שונה מהסדר ב-SERVICES וב-GAL, לכן ממיינים לפי svc1..4 */
  const cards=[...document.querySelectorAll('.sc')].sort((a,b)=>a.dataset.img<b.dataset.img?-1:1),pan=$('svcpan');if(!pan)return;
  let tmr;const open=i=>{cards.forEach((x,j)=>{x.classList.toggle('open',j===i);x.setAttribute('aria-expanded',j===i)});clearTimeout(tmr);
    fill(i)};
  const gname=i=>(cards[i].querySelector('[data-c$="_name"]')||{}).textContent||'';
  let stop=()=>{};
  const gallery=i=>{stop();const gal=pan.querySelector('.sp-gal'),nav=pan.querySelector('.sp-nav');gal.replaceChildren();
    (GAL[i]||[]).forEach((id,q)=>{const src=photoSrc(id);if(!src)return;const d=document.createElement('div'),im=document.createElement('img');d.className='sp-card';im.style.setProperty('--k',Math.min(q,2));
      im.onerror=()=>{d.remove();stop();stop=deck(gal,nav)};im.src=src;im.loading='eager';im.draggable=false;im.alt=gname(i)+' – עבודה של נעה';d.append(im);gal.append(d)});
    gal.setAttribute('aria-label','תמונות מהקליניקה: '+gname(i));stop=deck(gal,nav)};
  /* חפיסה מעגלית: pos = הקלף שבאמצע (גם שבר, בזמן גרירה). בעברית הקלף הבא נמצא משמאל */
  const deck=(gal,nav)=>{const C=[...gal.children],n=C.length,loop=n>2,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    pan.querySelector('.sp-gal-title').hidden=gal.hidden=!n;nav.hidden=n<2;$('spAll').hidden=!GAL.flat().length;if(!n)return()=>{};
    const [prev,next]=nav.querySelectorAll('.ar'),dots=nav.querySelector('.dots');let pos=0,raf=0,goal=0;
    dots.replaceChildren(...C.map(()=>document.createElement('i')));
    const mod=x=>((x%n)+n)%n,step=()=>C[0].offsetWidth*.7;
    const paint=()=>{const w=step(),cur=mod(Math.round(pos));C.forEach((c,k)=>{let d=k-pos;if(loop)d=mod(d+n/2)-n/2;const a=Math.abs(d),t=Math.min(a,1);
        c.style.transform='translate3d('+(-d*w).toFixed(1)+'px,0,0) scale('+(1-Math.min(a,2)*.17).toFixed(3)+')';
        c.style.filter=t>.02?'blur('+(t*3.2).toFixed(2)+'px)':'none';c.style.opacity=(a<=1?1-a*.3:Math.max(0,.7-(a-1)*1.45)).toFixed(3);
        c.style.zIndex=100-Math.round(a*20);c.style.setProperty('--on',Math.max(0,1-a*2.5).toFixed(2));c.setAttribute('aria-hidden',k!==cur)});
      [...dots.children].forEach((e,k)=>e.classList.toggle('on',k===cur));if(!loop){prev.disabled=cur===0;next.disabled=cur===n-1}};
    const go=(to,ms=460)=>{cancelAnimationFrame(raf);goal=loop?to:Math.max(0,Math.min(n-1,to));if(calm){pos=goal;return paint()}
      const p0=pos;let t0=0;const f=t=>{t0=t0||t;const k=Math.min(1,(t-t0)/ms);pos=p0+(goal-p0)*(1-Math.pow(1-k,3));paint();if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
    prev.onclick=()=>go(Math.round(goal)-1);next.onclick=()=>go(Math.round(goal)+1);
    const big=()=>{$('lb').firstChild.src=C[mod(Math.round(pos))].firstChild.src;$('lb').classList.add('on')};
    let x0=null,p0=0,moved=false,lx=0,lt=0,v=0;
    gal.onpointerdown=e=>{if(e.button||x0!==null)return;cancelAnimationFrame(raf);x0=lx=e.clientX;lt=e.timeStamp;p0=pos;v=0;moved=false};
    gal.onpointermove=e=>{if(x0===null)return;const dx=e.clientX-x0;if(!moved){if(Math.abs(dx)<6||n<2)return;moved=true;gal.classList.add('drag');try{gal.setPointerCapture(e.pointerId)}catch(_){}}
      const dt=e.timeStamp-lt;if(dt>0){v=.6*(e.clientX-lx)/dt+.4*v;lx=e.clientX;lt=e.timeStamp}
      pos=p0+dx/step();if(!loop)pos=Math.max(-.3,Math.min(n-.7,pos));paint()};
    const end=e=>{if(x0===null)return;x0=null;gal.classList.remove('drag');const s=e.timeStamp-lt>90?0:v*150/step();go(moved?Math.max(Math.round(p0)-2,Math.min(Math.round(p0)+2,Math.round(pos+Math.max(-.7,Math.min(.7,s))))):Math.round(pos))};
    gal.onpointerup=gal.onpointercancel=end;gal.onpointerleave=e=>{if(!moved)end(e)};
    gal.onclick=e=>{if(moved){moved=false;return}const r=gal.getBoundingClientRect(),d=(e.clientX-r.left-r.width/2)/C[0].offsetWidth;if(Math.abs(d)<=.5)big();else go(Math.round(goal)+(d<0?1:-1))};
    gal.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(Math.round(goal)+(e.key==='ArrowLeft'?1:-1))}else if(e.key==='Enter'){e.preventDefault();big()}};
    const rs=()=>paint();addEventListener('resize',rs);paint();return()=>{cancelAnimationFrame(raf);removeEventListener('resize',rs)}};
  galDraw=()=>{const i=cards.findIndex(c=>c.classList.contains('open'));if(i>=0&&!pan.hidden)gallery(i);pre()};
  /* כל התמונות, לפי טיפול, בדף שנפתח מעל האתר. נסגר בכפתור החזרה, בלחיצה מחוץ לדף או ב-Esc */
  const all=()=>{const D=document.createElement('dialog'),lb=$('lb'),root=document.documentElement;D.className='ag';D.setAttribute('aria-labelledby','ag-t');
    D.innerHTML='<div class="ag-box"><div class="ag-top"><button type="button" class="ag-back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>חזרה לאתר</button><h2 id="ag-t" tabindex="-1">כל התמונות</h2></div><div class="ag-in"></div></div>';
    const box=D.querySelector('.ag-in');
    [...document.querySelectorAll('.sc')].forEach(c=>{const i=cards.indexOf(c),ids=(GAL[i]||[]).filter(photoSrc);if(!ids.length)return;
      const h=document.createElement('h3'),g=document.createElement('div');h.textContent=gname(i);g.className='ag-g';
      ids.forEach((id,q)=>{const b=document.createElement('button'),im=document.createElement('img');b.type='button';im.src=photoSrc(id);im.alt=gname(i)+' – תמונה '+(q+1);im.decoding='async';im.onerror=()=>b.remove();
        b.onclick=()=>{lb.firstChild.src=im.src;lb.classList.add('on')};b.append(im);g.append(b)});box.append(h,g)});
    let bye=false;const shut=()=>{if(bye)return;bye=true;D.classList.add('bye');setTimeout(()=>{lb.classList.remove('on');document.body.append(lb);root.style.overflow='';D.close();D.remove();const b=$('spAll');if(b)b.focus({preventScroll:true})},matchMedia('(prefers-reduced-motion:reduce)').matches?0:200)};
    D.querySelector('.ag-back').onclick=shut;D.onclick=e=>{if(e.target===D)shut()};
    D.addEventListener('cancel',e=>{e.preventDefault();if(lb.classList.contains('on'))lb.classList.remove('on');else shut()});
    document.body.append(D);D.append(lb);root.style.overflow='hidden';D.showModal();D.querySelector('h2').focus({preventScroll:true})};
  const fill=i=>{const c=cards[i],g=k=>(c.querySelector('[data-c$="_'+k+'"]')||{}).textContent||'';pan.classList.remove('out');
    pan.innerHTML='<div class="sp-gal-title">תמונות מהקליניקה</div><div class="sp-gal" role="group" aria-roledescription="גלריה" tabindex="0"></div><div class="rvnav sp-nav"><button class="ar" type="button" aria-label="התמונה הקודמת"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><div class="dots" aria-hidden="true"></div><button class="ar" type="button" aria-label="התמונה הבאה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button></div><div class="sp-info"><div class="sp-head"><div><h3></h3><p></p></div><div class="sp-price"></div></div></div>';
    pan.querySelector('h3').textContent=g('name');pan.querySelector('p').textContent=g('desc');pan.querySelector('.sp-price').textContent=g('price')+' ₪';
    pan.hidden=false;gallery(i);
    pan.classList.remove('show');void pan.offsetWidth;pan.classList.add('show')};
  const close=()=>{clearTimeout(tmr);pan.classList.remove('out');cards.forEach(x=>{x.classList.remove('open');x.setAttribute('aria-expanded','false')});pan.hidden=true};
  /* שני כפתורים קבועים מתחת לכרטיס; התור נקבע לטיפול שפתוח כרגע */
  $('spAll').onclick=all;
  $('spBook').onclick=()=>{const v=SERVICES[cards.findIndex(c=>c.classList.contains('open'))];if(v){st.svc=v.k;renderSvc();upd()}$('book').scrollIntoView({behavior:'smooth'})};
  const pre=()=>GAL.flat().forEach(id=>{const u=photoSrc(id);if(u)(new Image()).src=u});if(document.readyState==='complete')setTimeout(pre,300);else addEventListener('load',()=>setTimeout(pre,300));
  cards.forEach((c,i)=>{c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-expanded','false');c.setAttribute('aria-controls','svcpan');
    const t=()=>c.classList.contains('open')?close():open(i);
    c.addEventListener('click',t);c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t()}})});
  if(cards.length)open(cards[1]?1:0);
  /* הכניסה הראשונה בגלילה: הכרטיס כולו עולה ומופיע ברכות, ורק אחרי שהתמונות מוכנות לציור */
  if(cards.length&&'IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const btns=document.querySelector('.sp-btns'),both=[pan,btns];
    pan.classList.remove('show');both.forEach(e=>e.classList.add('soft','wait'));
    const ready=()=>Promise.race([Promise.all([...pan.querySelectorAll('.sp-card img')].map(m=>m.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,1500))]);ready();
    const io=new IntersectionObserver(es=>{if(!es.some(x=>x.isIntersecting))return;io.disconnect();ready().then(()=>requestAnimationFrame(()=>{both.forEach(e=>e.classList.remove('wait'));setTimeout(()=>both.forEach(e=>e.classList.remove('soft')),1500)}))},{rootMargin:'0px 0px -10% 0px'});io.observe(pan)}})();
document.querySelectorAll('[data-bg]').forEach(e=>e.style.backgroundImage='url('+IMG[e.dataset.bg]+')');
$('lb').onclick=()=>$('lb').classList.remove('on');
(()=>{const b=$('burger'),m=$('mnav'),links=m.querySelectorAll('a');
const set=o=>{m.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'סגירת תפריט':'פתיחת תפריט');links.forEach(a=>a.tabIndex=o?0:-1)};
set(false);b.onclick=()=>set(b.getAttribute('aria-expanded')!=='true');
links.forEach(a=>a.addEventListener('click',()=>set(false)));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.classList.contains('open')){set(false);b.focus()}});
document.addEventListener('click',e=>{if(m.classList.contains('open')&&!m.contains(e.target)&&!b.contains(e.target))set(false)});})();
(()=>{const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const els=[...document.querySelectorAll('.title,.split>div:first-child,.about .wrap>*,.book,.faq')];
if(!rm&&'IntersectionObserver' in window){els.forEach(e=>{e.classList.add('rv');e.style.transitionDelay=Math.min([...e.parentNode.children].indexOf(e),5)*.12+'s'});
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){const e=x.target;e.classList.add('in');io.unobserve(e);setTimeout(()=>{e.classList.remove('rv','in');e.style.transitionDelay=''},1600)}}),{threshold:.12});els.forEach(e=>io.observe(e))}
})();

/* מילים שקופצות פנימה בכותרות החלקים כשמגיעים אליהן */
(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver' in window))return;
const split=el=>{if(el.classList.contains('pw'))return;let i=0;
  [...el.childNodes].forEach(n=>{if(n.nodeType!==3)return;const f=document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(t));return}
      const w=document.createElement('span');w.className='w';w.style.setProperty('--d',i++);w.textContent=t;f.appendChild(w)});
    n.replaceWith(f)});const inn=document.createElement('span');inn.className='pw-in';while(el.firstChild)inn.appendChild(el.firstChild);el.appendChild(inn);el.classList.add('pw')};
const go=()=>{
  const hs=[...document.querySelectorAll('section h2')];hs.forEach(split);
  const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('pop');io.unobserve(x.target)}}),{threshold:.3});
  hs.forEach(e=>io.observe(e));
  setTimeout(()=>document.querySelectorAll('.pw').forEach(e=>{if(!e.classList.contains('pop')&&e.getBoundingClientRect().top<innerHeight)e.classList.add('pop')}),2500)};
Promise.race([contentReady,new Promise(r=>setTimeout(r,1500))]).then(go,go)})();

/* הפס העליון שקוף מעל התמונה הראשית, ונצבע ביין מרגע שמגיעים לטיפולים */
(()=>{const nav=document.querySelector('nav'),ph=document.querySelector('.hero-photo')||document.getElementById('services');if(!nav||!ph)return;
const upd=()=>{nav.classList.toggle('solid',ph.getBoundingClientRect().bottom<=nav.getBoundingClientRect().bottom+6)};
upd();addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);
nav.addEventListener('click',()=>setTimeout(upd,0))})();

/* מה אומרים עליי: הביקורות מוזנות בדף הניהול. בתצוגה מקומית עם ‎?demo מוצגות דוגמאות מקובץ שלא עולה לאתר */
(()=>{const sec=$('reviews'),box=$('rvs');if(!sec||!box)return;
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l3 6.3 6.8.9-5 4.8 1.3 6.8L12 17.6 5.9 21l1.3-6.8-5-4.8 6.8-.9z"/></svg>';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
/* שורה אחת נגללת: הביקורת שבאמצע גדולה וברורה, והשכנות קטנות ודהויות */
const slide=()=>{const cards=[...box.children],nav=$('rvnav'),[prev,next]=nav.querySelectorAll('.ar'),dots=nav.querySelector('.dots');
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let cur=0,raf=0;
  nav.hidden=cards.length<2;nav.style.display=nav.hidden?'none':'';dots.replaceChildren(...cards.map(()=>el('i')));
  const mid=e=>{const r=e.getBoundingClientRect();return r.left+r.width/2};
  const go=(i,smooth=true)=>{const c=cards[Math.max(0,Math.min(cards.length-1,i))];box.scrollBy({left:mid(c)-mid(box),behavior:smooth&&!calm?'smooth':'instant'})};
  const paint=()=>{raf=0;const m=mid(box),w=cards[0].offsetWidth+18;let best=1e9;cards.forEach((c,i)=>{const d=Math.abs(mid(c)-m);if(d<best){best=d;cur=i}c.style.setProperty('--k',Math.max(0,1-d/w).toFixed(3))});
    [...dots.children].forEach((d,i)=>d.classList.toggle('on',i===cur));prev.disabled=cur===0;next.disabled=cur===cards.length-1};
  const ask=()=>{if(!raf)raf=requestAnimationFrame(paint)};
  box.addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
  prev.onclick=()=>go(cur-1);next.onclick=()=>go(cur+1);
  box.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();go(cur+1)}if(e.key==='ArrowRight'){e.preventDefault();go(cur-1)}});
  let x0=null,s0=0,i0=0;
  box.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;x0=e.clientX;s0=box.scrollLeft;i0=cur;box.classList.add('drag');box.setPointerCapture(e.pointerId)});
  box.addEventListener('pointermove',e=>{if(x0!==null)box.scrollLeft=s0-(e.clientX-x0)});
  const end=e=>{if(x0===null)return;const dx=e.clientX-x0;x0=null;paint();go(cur===i0&&Math.abs(dx)>50?i0+(dx>0?1:-1):cur);setTimeout(()=>box.classList.remove('drag'),calm?0:450)};
  box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);
  go(innerWidth>700&&cards.length>2?1:0,false);paint()};
/* עד שיש ביקורות אמיתיות: כרטיס שמזמין לכתוב ביקורת בוואטסאפ */
const invite=()=>{const f=el('div','rvc rv-inv'),st=el('div','stars'),a=el('a','btn','כתיבת ביקורת בוואטסאפ');st.setAttribute('aria-hidden','true');st.innerHTML=STAR.repeat(5);
  a.href='https://wa.me/'+WA+'?text='+encodeURIComponent('היי נעה 💗 הייתי אצלך ורציתי לכתוב לך ביקורת: ');a.target='_blank';a.rel='noopener';
  f.append(st,el('h3','','היית אצלי?'),el('p','','אשמח לשמוע איך היה. כמה מילים ממך יעזרו גם ללקוחות הבאות.'),a,el('small','','הביקורת תופיע כאן רק באישור שלך'));
  box.replaceWith(f);$('rvnav').remove();const e=sec.querySelector('.ey span');if(e)e.textContent='ספרי לי איך היה';
  sec.hidden=false;document.querySelectorAll('.rv-link').forEach(x=>{x.hidden=false})};
const draw=(list,demo)=>{if(!list.length)return;box.replaceChildren(...list.map(r=>{
  const [name,svc]=String(r.name).split(/\s*[|·]\s*/),f=el('figure','rvc');f.setAttribute('role','listitem');
  const st=el('div','stars');st.setAttribute('role','img');st.setAttribute('aria-label','5 מתוך 5 כוכבים');st.innerHTML=STAR.repeat(5);
  const cap=el('figcaption'),av=el('span','av',name.trim().charAt(0)),who=el('span');av.setAttribute('aria-hidden','true');
  who.append(el('b','',name));if(svc)who.append(el('small','',svc));cap.append(av,who);
  f.append(st,el('blockquote','',r.text),cap);if(demo)f.append(el('span','demo','דוגמה'));return f}));
  sec.hidden=false;document.querySelectorAll('.rv-link').forEach(a=>{a.hidden=false});slide()};
contentReady.then(async()=>{const list=[1,2,3,4,5,6].map(n=>({name:(CFG['review'+n+'_name']||'').trim(),text:(CFG['review'+n+'_text']||'').trim()})).filter(r=>r.name&&r.text);
  if(list.length)return draw(list);
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&/[?&]demo/.test(location.search))try{return draw(await(await fetch('reviews-demo.json')).json(),true)}catch(e){}
  invite()})})();

/* כותרות המשנה בזהב נפתחות מהאמצע כשמגיעים אליהן */
(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver' in window))return;
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){io.unobserve(x.target);setTimeout(()=>x.target.classList.remove('shut'),150)}}),{threshold:.6});
document.querySelectorAll('.ey').forEach(e=>{e.classList.add('shut');io.observe(e)})})();

/* שאלות נפוצות: אחרי 5 שאלות, השאר מאחורי כפתור */
(()=>{const f=document.querySelector('.faq');if(!f)return;const rest=[...f.querySelectorAll('details')].slice(5);if(rest.length<2)return;
const w=document.createElement('div'),inn=document.createElement('div'),b=document.createElement('button'),t=document.createElement('span');
w.className='faq-more';w.id='faq-more';w.append(inn);rest.forEach((d,i)=>{d.style.setProperty('--i',i);inn.append(d)});
b.type='button';b.className='faq-btn';b.setAttribute('aria-controls','faq-more');b.append(t);b.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>');
let tm;const set=o=>{clearTimeout(tm);b.setAttribute('aria-expanded',o);t.textContent=o?'פחות שאלות':'שאלות נוספות';
  if(o)tm=setTimeout(()=>w.classList.add('done'),650);else{w.classList.remove('done');tm=setTimeout(()=>rest.forEach(d=>{d.open=false}),650)}
  w.classList.toggle('open',o)};
/* סגירה: הדף גולש לכותרת השאלות, והכפתור וכל מה שמתחתיו מחליקים למעלה (transform בלבד, בלי חישוב מחדש של הדף בכל פריים, שמקרטע באייפון).
   רק כשהקיפול הסתיים הרשימה נסגרת באמת, ולא רואים שום שינוי */
const root=document.documentElement,last=w.previousElementSibling||f.querySelectorAll('details')[4],gap=()=>b.getBoundingClientRect().top-last.getBoundingClientRect().bottom;let g0=0;   // המרחק מהשאלה החמישית לכפתור כשהרשימה סגורה
const sec=f.closest('section'),MS=1050,ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;let run=0;
const shut=()=>{w.style.transition='none';set(false);clearTimeout(tm);rest.forEach(d=>{d.open=false});w.offsetHeight;requestAnimationFrame(()=>{w.style.transition='';if(!run)root.style.overflowAnchor=''})};
const stop=()=>{cancelAnimationFrame(run);run=0};['touchstart','wheel','keydown'].forEach(n=>addEventListener(n,stop,{passive:true}));
b.onclick=()=>{if(b.disabled)return;if(b.getAttribute('aria-expanded')!=='true'){g0=gap();return set(true)}
  const pad0=parseFloat(getComputedStyle(root).scrollPaddingTop)||0,y0=scrollY,dy=sec.getBoundingClientRect().top-pad0;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!b.animate){shut();scrollTo({top:y0+dy,behavior:'instant'});return}
  const H=gap()-g0;root.style.overflowAnchor='none';clearTimeout(tm);
  b.disabled=true;t.textContent='שאלות נוספות';b.setAttribute('aria-expanded',false);
  const below=[b];for(let n=sec;n&&n!==document.body;n=n.parentElement)for(let x=n.nextElementSibling;x;x=x.nextElementSibling)if(x.offsetHeight&&getComputedStyle(x).position!=='fixed')below.push(x);
  // הקיפול כלפי מעלה מוביל, והגלילה מצטרפת אליו: כל שאלה נכנסת מתחת לזו שמעליה, והכפתור עולה צמוד אליהן
  const o={duration:MS*.75,easing:'cubic-bezier(.65,0,.35,1)',fill:'forwards'},up=(x,d)=>x.animate({transform:['translateY(0)','translateY('+-d+'px)']},o),top0=last.getBoundingClientRect().top;
  f.classList.add('fold');const an=below.map(x=>up(x,H));
  rest.forEach(x=>{an.push(up(x,x.getBoundingClientRect().top-top0),x.animate({opacity:[1,1,0]},{duration:MS*.75,easing:'linear',fill:'forwards'}))});
  let s0=0;const step=n=>{s0=s0||n;const k=Math.min(1,(n-s0)/MS);scrollTo({top:y0+dy*ease(Math.max(0,(k-.1)/.9)),behavior:'instant'});run=k<1?requestAnimationFrame(step):(root.style.overflowAnchor='',0)};run=requestAnimationFrame(step);
  an[0].onfinish=()=>{shut();an.forEach(x=>x.cancel());f.classList.remove('fold');b.disabled=false}};
set(false);f.append(w,b)})();
// שאלות נפוצות: פתיחה וסגירה בתנועה חלקה
(()=>{const calm=matchMedia('(prefers-reduced-motion:reduce)');
document.querySelectorAll('.faq details').forEach(d=>{const s=d.querySelector('summary');let an=null,target=d.open;
s.addEventListener('click',e=>{if(calm.matches||!d.animate)return;e.preventDefault();
const from=d.offsetHeight;if(an)an.cancel();else target=d.open;target=!target;
d.classList.toggle('closing',!target);d.open=true;d.style.overflow='hidden';
const edge=d.offsetHeight-d.clientHeight,to=target?d.offsetHeight:s.offsetHeight+edge;
an=d.animate({height:[from+'px',to+'px']},{duration:target?380:300,easing:'cubic-bezier(.2,.7,.2,1)'});
an.onfinish=()=>{d.open=target;d.classList.remove('closing');d.style.overflow='';an=null}})})})();
