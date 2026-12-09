if('scrollRestoration' in history)history.scrollRestoration='manual';
if(!location.hash)window.scrollTo(0,0);
/* קישורים פנימיים (תפריט, כפתורים): גוללים בלי להוסיף #… לכתובת, כדי שרענון יחזיר לראש הדף */
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);
  const t=id?document.getElementById(id):null;if(!t&&id!=='top'&&id)return;e.preventDefault();
  (t||document.body).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)});
const IMG=["images/img01.jpg", "images/img02.jpg", "images/img03.jpg", "images/img04.jpg", "images/img05.jpg", "images/img06.jpg", "images/img07.jpg", "images/img08.jpg", "images/img09.jpg", "images/img10.jpg", "images/img11.jpg", "images/img12.jpg", "images/img13.jpg", "images/img14.jpg", "images/img15.jpg"];
const API='/api';
const SERVICES=[{k:'brows',n:'עיצוב גבות',p:60},{k:'lash',n:'הרמת ריסים',p:200},{k:'lift',n:'הרמת גבות',p:150},{k:'combo',n:'חבילה משולבת',p:320}];
const DN=['ראשון','שני','שלישי','רביעי','חמישי','שישי'];
let st={svc:null,date:null,time:null},taken=new Set(),closedDays=new Set(),db=null;
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const dk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
let CFG={},WA='972506473569';
function hoursFor(d){const w=d.getDay();if(w===5||w===6||closedDays.has(dk(d))||String(CFG.closed_weekdays||'6').split(/[,\s]+/).includes(String(w))||String(CFG.closed_dates||'').split(/[,\s]+/).includes(dk(d)))return[];const o=+(CFG.open||9),end=w===5?+(CFG.fri_close||13):+(CFG.close||18);const h=[];for(let x=o;x<end;x++)h.push(pad(x)+':00');return h}
const gi=u=>{const m=String(u).match(/[-\w]{25,}/);return /drive\.google|^[-\w]{25,}$/.test(u)&&m?'https://drive.google.com/thumbnail?id='+m[0]+'&sz=w1200':u};
const fixText = v => String(v ?? '').replace(/סגנוד/g,'סגנון');
async function loadContent(){try{const r=await fetch(API+'?action=content');const j=await r.json();CFG=j.content||{};
document.querySelectorAll('[data-c]').forEach(e=>{const v=CFG[e.dataset.c];if(v){e.textContent=fixText(v);e.style.whiteSpace='pre-line'}});
SERVICES.forEach((s,i)=>{const n=i+1;if(CFG['svc'+n+'_name'])s.n=fixText(CFG['svc'+n+'_name']);if(CFG['svc'+n+'_price'])s.p=CFG['svc'+n+'_price']});
if(CFG.whatsapp){WA=CFG.whatsapp;$('wal').href='https://wa.me/'+WA}if(CFG.phone)$('tel').href='tel:'+CFG.phone.replace(/[^\d+]/g,'');
document.querySelectorAll('[data-img]').forEach(e=>{const v=CFG[e.dataset.img];if(v)e.style.backgroundImage='url('+gi(v)+')'});
if(j.gallery&&j.gallery.length){$('gal').innerHTML='';j.gallery.forEach(id=>{const s='https://drive.google.com/thumbnail?id='+id+'&sz=w1000',im=document.createElement('img');im.src=s;im.loading='lazy';im.alt='עבודה של נעה';im.onclick=()=>{$('lb').firstChild.src=s;$('lb').classList.add('on')};$('gal').appendChild(im)})}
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
function upd(){$('go').disabled=!(st.svc&&st.date&&st.time&&$('nm').value.trim().length>1&&/^05\d{8}$/.test(phN()))}
function show(t,err){const m=$('msg');m.textContent=t;m.className='msg show'+(err?' err':'')}
['nm','ph'].forEach(i=>$(i).addEventListener('input',upd));
$('go').onclick=async()=>{
  const key=st.date+'_'+st.time,svc=SERVICES.find(s=>s.k===st.svc).n;
  $('go').disabled=true;
  try{
    if(API){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({key,name:$('nm').value.trim(),phone:phN(),service:svc,date:st.date,time:st.time,email:$('em').value.trim(),website:$('website').value})});const j=await r.json();if(!j.ok){if(j.reason==='invalid'){show('נראה שאחד הפרטים לא תקין. בדקי שהשם בעברית או באנגלית, הטלפון נייד ישראלי והאימייל נכון.',true);upd();return}if(j.reason==='limit'){show('כבר יש שני תורים עתידיים על המספר הזה. לתור נוסף פני אליי בוואטסאפ 💗',true);upd();return}if(j.reason==='busy'){show('יש עומס כרגע. נסי שוב בעוד כמה דקות או פני אליי בוואטסאפ.',true);upd();return}show('מצטערת, השעה הזו כבר נתפסה. בחרי שעה אחרת.',true);taken.add(key);st.time=null;renderSlots();upd();return}}else if(db){
      const t=db.collection('taken').doc(key);
      if((await t.get()).exists){show('מצטערת, השעה הזו כבר נתפסה. בחרי שעה אחרת.',true);taken.add(key);st.time=null;renderSlots();upd();return}
      await t.set({t:1});
      await db.collection('bookings').doc(key).set({name:$('nm').value.trim(),phone:$('ph').value.trim(),service:svc,date:st.date,time:st.time,created:Date.now()});
    }else{taken.add(key)}
    const d=dates.find(x=>dk(x)===st.date);
    const txt='היי נעה, קבעתי תור ל'+svc+' ביום '+DN[d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1)+' בשעה '+st.time+'. שם: '+$('nm').value.trim();
    show('התור נקבע! 🎉 נשמח לראות אותך ביום '+DN[d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1)+' בשעה '+st.time+'.');
    $('msg').insertAdjacentHTML('beforeend','<br><a href="https://wa.me/'+WA+'?text='+encodeURIComponent(txt)+'" style="color:var(--accent)">שליחת אישור בוואטסאפ</a>');
    st.time=null;renderSlots();
  }catch(e){show('לא הצלחנו לשמור את התור. נסי שוב או פני אלינו בוואטסאפ.',true);upd()}
};
renderSvc();renderDays();renderSlots();
const contentReady=API?loadContent():Promise.resolve();
if(API){const ld=async()=>{try{const r=await fetch(API+'?action=taken');const j=await r.json();taken=new Set(j.taken);closedDays=new Set(j.closed||[]);renderSlots()}catch(e){}};ld();setInterval(ld,30000)}
$('heroimg').style.backgroundImage='url('+IMG[2]+')';
document.querySelectorAll('.sc[data-i]').forEach(e=>e.style.backgroundImage='url('+IMG[e.dataset.i]+')');
document.querySelectorAll('.sc').forEach(c=>{c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-expanded','false');
const t=()=>{const o=c.classList.toggle('open');c.setAttribute('aria-expanded',o);if(o)document.querySelectorAll('.sc.open').forEach(x=>{if(x!==c){x.classList.remove('open');x.setAttribute('aria-expanded','false')}})};
c.addEventListener('click',t);c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t()}})});
document.querySelectorAll('[data-bg]').forEach(e=>e.style.backgroundImage='url('+IMG[e.dataset.bg]+')');
IMG.forEach((s,i)=>{const im=document.createElement('img');im.src=s;im.loading='lazy';im.alt='עבודה של נעה';im.onclick=()=>{$('lb').firstChild.src=s;$('lb').classList.add('on')};$('gal').appendChild(im)});
$('lb').onclick=()=>$('lb').classList.remove('on');
(()=>{const b=$('burger'),m=$('mnav'),links=m.querySelectorAll('a');
const set=o=>{m.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'סגירת תפריט':'פתיחת תפריט');links.forEach(a=>a.tabIndex=o?0:-1)};
set(false);b.onclick=()=>set(b.getAttribute('aria-expanded')!=='true');
links.forEach(a=>a.addEventListener('click',()=>set(false)));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.classList.contains('open')){set(false);b.focus()}});
document.addEventListener('click',e=>{if(m.classList.contains('open')&&!m.contains(e.target)&&!b.contains(e.target))set(false)});})();
(()=>{const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const els=[...document.querySelectorAll('.title,.split>div:first-child,.sc,.about .wrap>*,.book,.gal-wrap,.faq')];
if(!rm&&'IntersectionObserver' in window){els.forEach(e=>{e.classList.add('rv');e.style.transitionDelay=Math.min([...e.parentNode.children].indexOf(e),5)*.12+'s'});
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){const e=x.target;e.classList.add('in');io.unobserve(e);setTimeout(()=>{e.classList.remove('rv','in');e.style.transitionDelay=''},1600)}}),{threshold:.12});els.forEach(e=>io.observe(e))}
const g=$('gal');document.querySelector('.gb-l').onclick=()=>g.scrollBy({left:-g.clientWidth*.8});document.querySelector('.gb-r').onclick=()=>g.scrollBy({left:g.clientWidth*.8})})();
(async()=>{try{const c=window.claude&&await claude.use('db');if(c){db=c;c.collection('taken').onSnapshot(s=>{taken=new Set(s.docs.map(x=>x.id));renderSlots()},()=>{})}}catch(e){}})();

/* מילים שקופצות פנימה בכותרות החלקים כשמגיעים אליהן */
(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver' in window))return;
const split=el=>{if(el.classList.contains('pw'))return;let i=0;
  [...el.childNodes].forEach(n=>{if(n.nodeType!==3)return;const f=document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(/^\s+$/.test(t)){f.appendChild(document.createTextNode(t));return}
      const w=document.createElement('span');w.className='w';w.style.setProperty('--d',i++);w.textContent=t;f.appendChild(w)});
    n.replaceWith(f)});el.classList.add('pw')};
const go=()=>{
  const hs=[...document.querySelectorAll('section h2')];hs.forEach(split);
  const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('pop');io.unobserve(x.target)}}),{threshold:.3});
  hs.forEach(e=>io.observe(e));
  setTimeout(()=>document.querySelectorAll('.pw').forEach(e=>{if(!e.classList.contains('pop')&&e.getBoundingClientRect().top<innerHeight)e.classList.add('pop')}),2500)};
Promise.race([contentReady,new Promise(r=>setTimeout(r,1500))]).then(go,go)})();
