const API='/api';
const DN=['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const dk=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pd=k=>{const [y,m,d]=k.slice(0,10).split('-').map(Number);return new Date(y,m-1,d)};
const label=k=>{const d=pd(k);return 'יום '+DN[d.getDay()]+' '+d.getDate()+'/'+(d.getMonth()+1)};
const wa=p=>{p=String(p).replace(/\D/g,'');return p.startsWith('0')?'972'+p.slice(1):p};
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let S=store.get('noa_admin'),D=null,sel=null,tab='home';
/* רענון משאיר באותו מסך. פתיחה חדשה מתחילה מדף הבית */
const TABS=['home','day','list','forms','set','pics'];
try{const t=sessionStorage.getItem('noa_tab');if(TABS.includes(t))tab=t}catch(e){}
function go(t,hist){if(!D||!TABS.includes(t))return;const was=tab;tab=t;try{sessionStorage.setItem('noa_tab',t)}catch(e){}
  if(hist!==false&&t!==was)history[was==='home'?'pushState':'replaceState']({tab:t},'');render();scrollTo(0,0)}
addEventListener('popstate',e=>{if(!D)return;closeSheet();go(e.state&&e.state.tab||'home',false)});

async function call(body){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)});return r.json()}
async function adm(op,extra){const j=await call(Object.assign({action:'admin',s:S,op},extra||{}));if(j.reason==='auth'){store.del('noa_admin');S=null;loginView('הכניסה פגה. צריך להיכנס שוב.');throw new Error('auth')}return j}
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)}
function sheet(html){$('sheetIn').innerHTML=html;$('sheet').classList.add('on')}
function closeSheet(){$('sheet').classList.remove('on')}
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});

/* ---------- כניסה ---------- */
function loginView(msg){
  $('top').hidden=true;
  $('app').innerHTML='<div class="card login"><img src="logo-mark.svg" alt=""><h1>דף הניהול</h1><p id="lmsg">'+esc(msg||'כניסה עם המייל והסיסמה של המנהל.')+'</p>'
   +'<form id="lf" autocomplete="on"><label class="field"><span>מייל</span><input id="le" name="username" type="email" autocomplete="username" dir="ltr" required></label>'
   +'<label class="field"><span>סיסמה</span><input id="lp" name="password" type="password" autocomplete="current-password" dir="ltr" required></label>'
   +'<button class="btn" id="lb" type="submit" style="width:100%">כניסה</button></form>'
   +'<p class="muted" id="lerr" style="margin-top:12px;min-height:1.4em"></p>'
   +'<button class="btn ghost sm" id="send" type="button">שכחתי סיסמה</button><p class="muted" id="sent" style="margin-top:10px"></p></div>';
  $('lf').onsubmit=async e=>{e.preventDefault();$('lb').disabled=true;$('lerr').textContent='בודק…';
    try{const j=await call({action:'pwlogin',email:$('le').value,pw:$('lp').value});
      if(j.ok){S=j.s;store.set('noa_admin',S);$('lf').remove();$('top').hidden=false;await load();return}
      $('lerr').textContent=j.reason==='locked'?'יותר מדי ניסיונות. הכניסה נעולה ל-15 דקות.':j.reason==='nopw'?'המייל או הסיסמה לא נכונים.':'המייל או הסיסמה לא נכונים.'}
    catch(err){$('lerr').textContent='אין חיבור. נסה שוב.'}
    $('lb').disabled=false};
  $('send').onclick=async()=>{$('send').disabled=true;try{await call({action:'login'});$('sent').innerHTML='✉️ נשלח קישור כניסה למייל של המנהל.<br>הוא תקף ל-15 דקות, ואחרי הכניסה אפשר לבחור סיסמה.'}catch(e){$('sent').textContent='משהו השתבש. נסה שוב.';$('send').disabled=false}};
}
function pwSheet(first){
  sheet('<h3>'+(first?'🔐 בחירת סיסמה':'🔐 החלפת סיסמה')+'</h3><p>'+(first?'בחר סיסמה לכניסה הבאה. האייפון יציע לשמור אותה, ואז אפשר להיכנס עם Face ID.':'הסיסמה החדשה תחליף את הקודמת, וכל המכשירים האחרים ינותקו.')+'</p>'
   +'<form id="pf"><input type="email" name="username" autocomplete="username" value="'+esc(D.admin)+'" readonly hidden>'
   +'<label class="field"><span>סיסמה חדשה (לפחות 8 תווים)</span><input id="p1" type="password" autocomplete="new-password" dir="ltr" minlength="8" required></label>'
   +'<label class="field"><span>שוב, לאימות</span><input id="p2" type="password" autocomplete="new-password" dir="ltr" minlength="8" required></label>'
   +'<p class="muted" id="perr" style="min-height:1.4em"></p><div class="row"><button class="btn" type="submit" id="pok">שמירה</button><button class="btn ghost" type="button" id="no">'+(first?'אחר כך':'ביטול')+'</button></div></form>');
  $('no').onclick=closeSheet;
  $('pf').onsubmit=async e=>{e.preventDefault();const a=$('p1').value,b=$('p2').value;
    if(a.length<8)return $('perr').textContent='הסיסמה צריכה להיות לפחות 8 תווים';
    if(a!==b)return $('perr').textContent='שתי הסיסמאות לא זהות';
    $('pok').disabled=true;try{const j=await adm('setpw',{pw:a});if(j.ok){closeSheet();D.hasPw=true;toast('הסיסמה נשמרה ✅')}else{$('perr').textContent='לא הצלחנו לשמור. נסה שוב.';$('pok').disabled=false}}catch(err){$('pok').disabled=false}};
}
let wantForm=null;
function mailLink(){const x=location.hash.match(/^#f=([0-9a-f]{32})$/);if(x){wantForm=x[1];history.replaceState(null,'',location.pathname)}}
addEventListener('hashchange',()=>{mailLink();if(wantForm&&D)load()});
async function boot(){
  mailLink();
  const m=location.hash.match(/t=([0-9a-f]{64})/);
  if(m){history.replaceState(null,'',location.pathname);$('app').innerHTML='<p class="empty">נכנסת…</p>';
    try{const j=await call({action:'session',t:m[1]});if(j.ok){S=j.s;store.set('noa_admin',S)}else{return loginView('הקישור כבר נוצל או שפג תוקפו. שלחי קישור חדש.')}}catch(e){return loginView('משהו השתבש. נסי שוב.')}}
  if(!S)return loginView();
  $('top').hidden=false;await load();
  if(m&&D&&!D.hasPw)pwSheet(true);
}
$('logout').onclick=async()=>{if(!confirm('לצאת מדף הניהול במכשיר הזה?'))return;try{await adm('logout')}catch(e){}store.del('noa_admin');S=null;loginView('יצאת. אפשר להיכנס שוב מתי שתרצי.')};
$('refresh').onclick=()=>{$('refresh').classList.add('spin');location.reload()};
/* אפליקציה ששמורה במסך הבית: כשחוזרים אליה ויש גרסה חדשה של הדף, היא מתעדכנת לבד */
(()=>{let tag=null;const get=()=>fetch(location.pathname,{method:'HEAD',cache:'no-store'}).then(r=>r.headers.get('etag')).catch(()=>null);
get().then(t=>{tag=t});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;get().then(t=>{if(t&&tag&&t!==tag)location.reload();else if(t)tag=t})});})();
const menuOpen=o=>{$('menu').hidden=!o;$('menubtn').setAttribute('aria-expanded',o)};
$('menubtn').onclick=e=>{e.stopPropagation();menuOpen($('menu').hidden)};
$('menu').addEventListener('click',()=>menuOpen(false));
document.addEventListener('click',e=>{if(!e.target.closest('.mwrap'))menuOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menuOpen(false)});
$('menu').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$('pwbtn').onclick=()=>{if(D)pwSheet(!D.hasPw)};

/* ---------- נתונים ---------- */
async function load(){
  $('app').classList.add('loading');
  try{const j=await adm('list');if(!j.ok){toast('לא הצלחנו לטעון. נסי לרענן.');return}const KR=/^\d{4}-\d{2}-\d{2}_\d{2}:00$/,DR=/^\d{4}-\d{2}-\d{2}$/;j.bookings=j.bookings.filter(b=>KR.test(b.key));j.blocks.days=j.blocks.days.filter(k=>DR.test(k));j.blocks.hours=j.blocks.hours.filter(k=>KR.test(k));D=j;D.bk={};j.bookings.forEach(b=>D.bk[b.key]=b);D.bd=new Set(j.blocks.days);D.bh=new Set(j.blocks.hours);render();if(wantForm){const id=wantForm;wantForm=null;openForm(id)}}
  catch(e){if(e.message!=='auth')toast('אין חיבור. נסי שוב.')}
  finally{$('app').classList.remove('loading')}
}
function days(){const a=[],t=new Date();for(let i=0;i<45;i++)a.push(new Date(t.getFullYear(),t.getMonth(),t.getDate()+i));return a}
function weeklyClosed(d){const c=D.cfg;return d.getDay()>=5||String(c.closed_weekdays||'6').split(/[,\s]+/).includes(String(d.getDay()))||String(c.closed_dates||'').split(/[,\s]+/).includes(dk(d))}
function hours(d){const c=D.cfg,o=+(c.open||9),e=d.getDay()===5?+(c.fri_close||13):+(c.close||18),h=[];for(let x=o;x<e;x++)h.push(pad(x)+':00');
  Object.keys(D.bk).forEach(k=>{if(k.startsWith(dk(d))){const t=k.slice(11);if(!h.includes(t))h.push(t)}});return h.sort()}
function countFor(k){return Object.keys(D.bk).filter(x=>x.startsWith(k)).length}

/* ---------- תצוגה ---------- */
function render(){
  const ds=days();if(!sel)sel=dk(ds[0]);
  const head=t=>'<div class="sethead"><h2>'+t+'</h2><button class="btn ghost sm back" id="back">→ לדף הבית</button></div>',bind=()=>{$('back').onclick=()=>go('home')};
  if(tab==='home'){$('app').innerHTML=homeHtml();$('app').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(b.dataset.go==='day')sel=b.dataset.k||dk(new Date());go(b.dataset.go)});return}
  if(tab==='set'){$('app').innerHTML=head('עריכת האתר')+'<div id="setbox"><p class="empty">טוען…</p></div>';bind();return settings()}
  if(tab==='forms'){$('app').innerHTML=head('טפסים חתומים')+'<div id="formbox"><p class="empty">טוען…</p></div>';bind();return formsView()}
  if(tab==='pics'){$('app').innerHTML=head('תמונות באתר')+'<div id="picbox"><p class="empty">טוען…</p></div>';bind();return pics()}
  let h=head('תורים')+'<div class="tabs"><button data-t="day" class="'+(tab==='day'?'on':'')+'">לוח לפי ימים</button><button data-t="list" class="'+(tab==='list'?'on':'')+'">כל התורים ('+D.bookings.length+')</button></div>';
  if(tab==='list')h+=listHtml();else h+=dayHtml(ds);
  $('app').innerHTML=h;bind();
  $('app').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>go(b.dataset.t));
  $('app').querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{sel=b.dataset.day;render()});
  $('app').querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>act(b.dataset.act,b.dataset.k));
  const on=$('app').querySelector('.day.on');if(on)on.scrollIntoView({inline:'center',block:'nearest'});
}
/* דף הבית: מה קורה היום, ומשם לכל מסך */
function homeHtml(){
  const now=new Date(),today=dk(now),nowKey=today+'_'+pad(now.getHours())+':00',hr=now.getHours();
  const up=D.bookings.filter(b=>b.key>=nowKey).sort((a,b)=>a.key<b.key?-1:1),nx=up[0],n=countFor(today),wait=up.filter(b=>b.sign).length;
  const ic=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
  const tile=(g,d,t,x)=>'<button class="tile" data-go="'+g+'">'+ic(d)+'<b>'+t+'</b><small>'+x+'</small></button>';
  return '<div class="hello"><h1>'+(hr<5?'לילה טוב':hr<12?'בוקר טוב':hr<18?'צהריים טובים':'ערב טוב')+' 💗</h1><p>'+label(today)+' · '+(n?(n===1?'תור אחד היום':n+' תורים היום'):'אין תורים היום')+'</p></div>'
   +(nx?'<button class="today" data-go="day" data-k="'+nx.key.slice(0,10)+'"><small>התור הבא</small><b>'+esc(nx.name)+'</b><span>'+esc(nx.service)+' · '+(nx.key.slice(0,10)===today?'היום':label(nx.key))+' בשעה '+nx.key.slice(11)+'</span></button>':'')
   +'<div class="tiles">'
   +tile('day','<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>','לוח התורים','רישום, חסימת שעות וחופשה')
   +tile('list','<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>','כל התורים',D.bookings.length?(D.bookings.length===1?'תור אחד קרוב':D.bookings.length+' תורים קרובים'):'אין תורים קרובים')
   +tile('forms','<path d="M7 3.5h7l4.5 4.5v12.5H7z"/><path d="M10 16c1.5-3 2.5-3 2.5-1s1 1 3 0M10 11h5"/>','טפסים חתומים',wait?(wait===1?'לקוחה אחת עוד לא חתמה':wait+' לקוחות עוד לא חתמו'):'חיפוש, צפייה והורדה')
   +tile('set','<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"/>','עריכת האתר','טקסטים, מחירים, שעות וביקורות')
   +tile('pics','<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4"/>','תמונות באתר','הוספה, סידור והחלפה')
   +'<a class="tile" href="/" target="_blank" rel="noopener">'+ic('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5.5 5 11.5 0 17M12 3.5c-5 5.5-5 11.5 0 17"/>')+'<b>צפייה באתר</b><small>איך זה נראה ללקוחות</small></a></div>'}
function dayHtml(ds){
  let h='<div class="days">'+ds.map(d=>{const k=dk(d),n=countFor(k),cl=D.bd.has(k)||weeklyClosed(d);return '<button class="day'+(k===sel?' on':'')+(cl?' closed':'')+'" data-day="'+k+'"><small>'+DN[d.getDay()]+'</small><b>'+d.getDate()+'</b><small>'+pad(d.getMonth()+1)+'</small>'+(n?'<span class="n">'+n+'</span>':'')+'</button>'}).join('')+'</div>';
  const d=pd(sel),vac=D.bd.has(sel),wk=weeklyClosed(d),now=new Date(),isToday=sel===dk(now);
  h+='<div class="dayhead"><h2>'+label(sel)+'</h2>'+(vac||wk?'':'<button class="btn ghost sm" data-act="vacday" data-k="'+sel+'">🌴 יום חופש</button>')+'</div>';
  if(vac)h+='<div class="banner vac"><span>🌴 סימנת את היום כיום חופש. באתר הוא מופיע סגור.</span><button class="btn sm" data-act="unvac" data-k="'+sel+'">פתיחת היום</button></div>';
  else if(wk)h+='<div class="banner"><span>היום הזה סגור קבוע (לפי שעות הפעילות בגיליון).</span></div>';
  const hs=(vac||wk)?Object.keys(D.bk).filter(k=>k.startsWith(sel)).map(k=>k.slice(11)).sort():hours(d);
  if(!hs.length&&(vac||wk))return h+'<p class="empty">אין תורים ביום הזה.</p>'+rangeBtn();
  h+=hs.map(t=>{const k=sel+'_'+t,b=D.bk[k],blk=D.bh.has(k),past=isToday&&parseInt(t)<=now.getHours();
    if(b)return '<div class="slot booked'+(past?' past':'')+'"><div class="h">'+t+'</div><div class="m"><b>'+esc(b.name)+'</b><small>'+esc(b.service)+(b.phone?' · <span dir="ltr">'+esc(b.phone)+'</span>':'')+'</small>'+formTag(b)+'</div><div class="a">'+formBtn(b)+(b.phone?thxBtn(b)+'<a class="btn ghost sm" href="https://wa.me/'+wa(b.phone)+'" target="_blank" rel="noopener">וואטסאפ</a>':'')+'<button class="btn ghost sm" data-act="cancel" data-k="'+k+'">ביטול</button></div></div>';
    if(blk)return '<div class="slot blocked'+(past?' past':'')+'"><div class="h">'+t+'</div><div class="m"><span class="tag blk">⛔ חסום</span></div><div class="a"><button class="btn ghost sm" data-act="unblock" data-k="'+k+'">פתיחה</button></div></div>';
    return '<div class="slot'+(past?' past':'')+'"><div class="h">'+t+'</div><div class="m"><span class="tag free">פנוי</span></div><div class="a">'+(past?'':'<button class="btn ghost sm" data-act="add" data-k="'+k+'">+ תור</button><button class="btn ghost sm" data-act="block" data-k="'+k+'">חסימה</button>')+'</div></div>';
  }).join('');
  return h+rangeBtn();
}
const rangeBtn=()=>'<div style="margin-top:18px;text-align:center"><button class="btn ghost" data-act="range" style="width:100%">🗓️ חופשה של כמה ימים</button></div>';
function listHtml(){
  if(!D.bookings.length)return '<p class="empty">אין תורים עתידיים כרגע.</p>';
  let h='<div class="list">',last='';
  D.bookings.forEach(b=>{const d=b.key.slice(0,10);if(d!==last){h+='<div class="date">'+label(d)+'</div>';last=d}
    h+='<div class="slot booked"><div class="h">'+b.key.slice(11)+'</div><div class="m"><b>'+esc(b.name)+'</b><small>'+esc(b.service)+(b.phone?' · <span dir="ltr">'+esc(b.phone)+'</span>':'')+'</small>'+formTag(b)+'</div><div class="a">'+formBtn(b)+(b.phone?thxBtn(b)+'<a class="btn ghost sm" href="https://wa.me/'+wa(b.phone)+'" target="_blank" rel="noopener">וואטסאפ</a>':'')+'<button class="btn ghost sm" data-act="cancel" data-k="'+b.key+'">ביטול</button></div></div>'});
  return h+'</div>';
}

/* ---------- הודעת תודה בוואטסאפ ---------- */
const THX_DEF='היי {name} 💗\nתודה רבה על קביעת התור!\nהתור שלך ל{service} נקבע ל{when}.\nמחכה לך ב-Noa Cosmetics ✨ נעה';
function thxMsg(b){return String(D.thanks||THX_DEF).replace(/\{name\}/g,b.name).replace(/\{service\}/g,b.service).replace(/\{when\}/g,label(b.key)+' בשעה '+b.key.slice(11)).replace(/\{address\}|\{map\}/g,'')}
function thxLink(b){return 'https://wa.me/'+wa(b.phone)+'?text='+encodeURIComponent(thxMsg(b))}
const thxSent=k=>!!store.get('noa_thx_'+k);
function thxBtn(b){const s=thxSent(b.key);return '<a class="btn thx sm'+(s?' done':'')+'" data-thx="'+b.key+'" href="'+esc(thxLink(b))+'" target="_blank" rel="noopener">'+(s?'✓ נשלחה תודה':'💗 תודה')+'</a>'}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-thx]');if(!a)return;store.set('noa_thx_'+a.dataset.thx,'1');setTimeout(()=>{a.classList.add('done');a.textContent='✓ נשלחה תודה'},300)});

/* ---------- טפסים חתומים ---------- */
const formMsg=b=>'היי '+b.name+' 💗\nלפני התור ל'+b.service+' ב'+label(b.key)+' בשעה '+b.key.slice(11)+' צריך למלא טופס קצר ולחתום. זה לוקח דקה:\n'+b.sign;
const formTag=b=>b.sign?'<span class="tag wait">✍️ ממתין לחתימה</span>':b.form?'<span class="tag free">✓ הטופס נחתם</span>':'';
const formBtn=b=>b.form?'<button class="btn ghost sm" data-form="'+esc(b.form)+'">טופס</button>':!b.sign?'':b.phone?'<a class="btn sm" href="https://wa.me/'+wa(b.phone)+'?text='+encodeURIComponent(formMsg(b))+'" target="_blank" rel="noopener">שליחת טופס</a>':'<button class="btn sm" data-copy="'+esc(b.key)+'">העתקת קישור לטופס</button>';
document.addEventListener('click',async e=>{const f=e.target.closest('[data-form]'),c=e.target.closest('[data-copy]');
  if(f)return openForm(f.dataset.form);
  if(c){const b=D.bk[c.dataset.copy];try{await navigator.clipboard.writeText(formMsg(b));toast('ההודעה עם הקישור הועתקה')}catch(x){sheet('<h3>קישור לטופס</h3><p style="direction:ltr;word-break:break-all;user-select:all;-webkit-user-select:all">'+esc(b.sign)+'</p><button class="btn ghost" id="no" style="width:100%">סגירה</button>');$('no').onclick=closeSheet}}});
/* חזרה מוואטסאפ או מהאתר: אם בינתיים מישהי חתמה, הסימון מתעדכן */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&D&&S&&['home','day','list'].includes(tab)&&!$('sheet').classList.contains('on'))load()});
const FERR={id:'מספר תעודת הזהות לא תקין',sig:'חסרה חתימה',nome:'קודם צריך לשמור את החתימה שלך',notfound:'הטופס לא נמצא. ייתכן שנמחק.'};
async function formsView(){
  $('formbox').innerHTML='<div id="mebox"></div><label class="field"><span>חיפוש לפי שם או טלפון</span><input id="fq" type="search" autocomplete="off"></label><div id="flist"><p class="empty">טוען…</p></div>';
  let n=0,tm;const get=async()=>{const me=++n;let j;try{j=await adm('forms',{q:$('fq').value})}catch(e){if(e.message!=='auth'&&$('flist'))$('flist').innerHTML='<p class="empty">אין חיבור. נסי שוב.</p>';return}
    if(me!==n||!$('flist'))return;if(!j.ok){$('flist').innerHTML='<p class="empty">לא הצלחנו לטעון.</p>';return}
    $('mebox').innerHTML=j.me?'<p class="muted" style="margin:0 0 12px">החתימה שלך שמורה ומתווספת לכל טופס חדש. <button class="lnk" id="mebtn">עדכון החתימה</button></p>':'<div class="banner"><span>כדי שהטפסים יהיו חתומים גם מהצד שלך, שומרים פעם אחת תעודת זהות וחתימה.</span><button class="btn sm" id="mebtn">הוספת החתימה שלי</button></div>';
    $('mebtn').onclick=()=>meSheet(()=>formsView());
    $('flist').innerHTML=j.forms.length?j.forms.map(f=>'<button class="slot frow" data-form="'+esc(f.id)+'"><span class="m"><b>'+esc(f.name)+'</b><small>'+esc(f.service)+' · '+label(f.key)+'/'+f.key.slice(2,4)+(f.cancelled?' · התור בוטל':'')+'</small></span>'+(f.flags?'<span class="tag wait">'+(f.flags===1?'סימון אחד':f.flags+' סימונים')+'</span>':'')+'</button>').join(''):'<p class="empty">'+($('fq').value.trim()?'לא נמצא טופס מתאים.':'עוד אין טפסים חתומים.')+'</p>'};
  $('fq').oninput=()=>{clearTimeout(tm);tm=setTimeout(get,300)};get()}
function meSheet(then){
  sheet('<h3>החתימה שלי</h3><p>נשמר פעם אחת, נעול, ומופיע רק בטפסים החתומים. לא מוצג באתר.</p><label class="field"><span>תעודת זהות</span><input id="mid" inputmode="numeric" autocomplete="off" maxlength="11" dir="ltr" style="text-align:right"></label><div class="nf" id="mpad"></div><p class="muted" id="merr" role="alert" style="min-height:1.4em;color:var(--bad)"></p><div class="row"><button class="btn" id="ok">שמירה</button><button class="btn ghost" id="no">ביטול</button></div>');
  const p=NoaForm.pad($('mpad'),'משטח לחתימת המטפלת');$('no').onclick=closeSheet;
  $('ok').onclick=async()=>{if(!NoaForm.idOk($('mid').value))return $('merr').textContent=FERR.id;const sig=p.get();if(!sig)return $('merr').textContent=FERR.sig;
    $('ok').disabled=true;try{const j=await adm('formme',{id:$('mid').value,sig});if(j.ok){closeSheet();toast('החתימה נשמרה ✅');then()}else{$('merr').textContent=FERR[j.reason]||'לא הצלחנו לשמור';$('ok').disabled=false}}catch(e){if(e.message!=='auth'){$('merr').textContent='אין חיבור. נסי שוב.';$('ok').disabled=false}}}}
async function openForm(id){
  sheet('<p class="empty">טוען…</p>');let j;try{j=await adm('formget',{id})}catch(e){closeSheet();if(e.message!=='auth')toast('אין חיבור. נסי שוב.');return}
  if(!j.ok){closeSheet();return toast(FERR[j.reason]||'לא הצלחנו לפתוח')}
  drawForm(j.form,j.me)}
async function drawForm(f,me){
  const d=f.data,c=await NoaForm.page(f);if(!$('sheet').classList.contains('on'))return;
  sheet('<h3>'+esc(d.name)+' · '+esc(f.service)+'</h3><p style="margin-bottom:10px">'+label(f.key)+' בשעה '+f.key.slice(11)+(f.cancelled?' · התור בוטל':'')+'</p>'
   +(d.health.length?'<div class="banner vac" style="display:block"><b>סומן בשאלות הבריאות:</b><br>'+d.health.map(i=>esc(d.def.health[i])).join(' · ')+'</div>':'<div class="banner okb">לא סומן שום דבר בשאלות הבריאות</div>')
   +(d.cnotes?'<div class="banner" style="display:block"><b>הערות המטופלת:</b><br><span style="white-space:pre-line;overflow-wrap:anywhere">'+esc(d.cnotes)+'</span></div>':'')+'<p>צילום הטיפול לפרסום: <b style="color:var(--ink)">'+(d.photo?'מאשרת':'לא מאשרת')+'</b></p><img class="fpage" alt="הטופס החתום" src="'+c.toDataURL('image/jpeg',.85)+'">'
   +'<label class="field"><span>הערות המטפלת</span><textarea id="fn" rows="2" maxlength="600">'+esc(d.notes)+'</textarea></label>'
   +'<div class="pact"><button class="btn w" id="fpdf">הורדה או שיתוף (PDF)</button><button class="btn ghost'+(d.tsig?' w':'')+'" id="fsave">שמירת ההערה</button>'+(d.tsig?'':'<button class="btn ghost" id="fme">הוספת החתימה שלי</button>')+'<button class="btn ghost" id="fdel" style="color:var(--bad)">מחיקה</button><button class="btn ghost" id="no">סגירה</button></div>');
  $('no').onclick=closeSheet;
  const file=new File([NoaForm.pdf(c)],('טופס '+d.name+' '+f.key.slice(0,10)).replace(/[\\/:*?"<>|]/g,'')+'.pdf',{type:'application/pdf'});
  $('fpdf').onclick=async()=>{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]})}catch(e){}return}
    const a=document.createElement('a'),u=URL.createObjectURL(file);a.href=u;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)};
  const go=async(op,x,ok)=>{try{const j=await adm(op,{id:f.id,...x});if(j.ok){toast(ok+' ✅');return j}toast(FERR[j.reason]||'לא הצלחנו. נסי שוב.')}catch(e){if(e.message!=='auth')toast('אין חיבור. נסי שוב.')}};
  $('fsave').onclick=async()=>{const j=await go('formnote',{notes:$('fn').value},'ההערה נשמרה');if(j)drawForm(j.form,me)};
  if($('fme'))$('fme').onclick=()=>{const co=async()=>{const j=await go('formcosign',{},'החתימה נוספה');if(j){sheet('');drawForm(j.form,true)}};me?co():meSheet(co)};
  $('fdel').onclick=()=>{sheet('<h3>מחיקת הטופס</h3><p>הטופס של <b>'+esc(d.name)+'</b> יימחק לתמיד ואי אפשר יהיה לשחזר אותו. אם צריך עותק, כדאי להוריד קודם.</p><div class="row"><button class="btn danger" id="ok">כן, למחוק</button><button class="btn ghost" id="no">חזרה</button></div>');
    $('no').onclick=()=>drawForm(f,me);$('ok').onclick=async()=>{$('ok').disabled=true;const j=await go('formdel',{},'הטופס נמחק');closeSheet();if(j)load()}}}

/* ---------- הגדרות: טקסטים, מחירים, שעות ---------- */
async function settings(){
  let j;try{j=await adm('content')}catch(e){if(e.message!=='auth'&&$('setbox'))$('setbox').innerHTML='<p class="empty">אין חיבור. נסי שוב.</p>';return}
  if(!$('setbox'))return;
  if(!j.ok||!j.fields){$('setbox').innerHTML='<p class="empty">לא הצלחנו לטעון.</p>';return}
  const groups={};j.fields.forEach(f=>(groups[f.group]=groups[f.group]||[]).push(f));
  let h='<p class="muted" style="margin:0 0 12px">מה שמשנים כאן מתעדכן באתר תוך דקה.</p>';
  Object.keys(groups).forEach(g=>{h+='<div class="list"><div class="date">'+esc(g)+'</div>';
    groups[g].forEach(f=>{const long=f.value.length>50||/text|title/.test(f.key);
      h+='<label class="field"><span>'+esc(f.label)+'</span>'+(long?'<textarea data-f="'+esc(f.key)+'" rows="'+Math.min(6,Math.max(2,Math.ceil(f.value.length/40)))+'">'+esc(f.value)+'</textarea>':'<input data-f="'+esc(f.key)+'" value="'+esc(f.value)+'"'+(/price|open|close|whatsapp|weekdays|keep/.test(f.key)?' dir="ltr" style="text-align:right"':'')+'>')+'</label>'});h+='</div>'});
  h+='<div style="position:sticky;bottom:calc(10px + env(safe-area-inset-bottom));margin-top:16px"><button class="btn" id="saveset" style="width:100%">שמירה</button></div>';
  $('setbox').innerHTML=h;
  const orig={};j.fields.forEach(f=>orig[f.key]=f.value);
  $('saveset').onclick=async()=>{const v={};$('setbox').querySelectorAll('[data-f]').forEach(e=>{if(e.value!==orig[e.dataset.f])v[e.dataset.f]=e.value});
    if(!Object.keys(v).length)return toast('לא שונה כלום');
    $('saveset').disabled=true;try{const r=await adm('setcontent',{values:v});if(r.ok){Object.assign(orig,v);toast('נשמר ✅ האתר יתעדכן תוך דקה');load()}else toast('לא הצלחנו לשמור')}catch(e){if(e.message!=='auth')toast('אין חיבור. נסי שוב.')}
    $('saveset').disabled=false};
}

/* ---------- תמונות באתר ---------- */
let P=null,pbusy=false;
const purl=id=>/^b\d+$/.test(id)?'images/img'+pad(id.slice(1))+'.jpg?v=2':API+'?action=photo&id='+id;
const PERR={full:'יש כבר 24 תמונות בטיפול הזה. כדאי למחוק אחת קודם.',limit:'הועלו היום הרבה תמונות. אפשר להמשיך מחר.',file:'הקובץ הזה לא נפתח כתמונה.',changed:'הסדר השתנה ממכשיר אחר. נסי שוב.'};
async function pics(){
  try{const j=await adm('photos');if(!j.ok)throw new Error('bad');P=j.photos}catch(e){if(e.message!=='auth'&&$('picbox'))$('picbox').innerHTML='<p class="empty">לא הצלחנו לטעון. נסי לרענן.</p>';return}
  drawPics()}
function drawPics(){const box=$('picbox');if(!box)return;
  const up=(k,t,multi)=>'<label class="btn sm upbtn">'+t+'<input type="file" accept="image/*" data-up="'+k+'"'+(multi?' multiple':'')+'></label>';
  box.innerHTML='<p class="muted" style="margin:0 0 12px">לחיצה על תמונה פותחת אפשרויות: הזזה או מחיקה. שינוי מופיע באתר תוך דקה-שתיים.<br><b>חשוב:</b> מעלים רק תמונות שהלקוחה אישרה לפרסם.</p>'
   +'<div class="card pics"><h3><span>התמונה הראשית</span>'+up('hero','החלפה')+'</h3><img class="pbig" style="margin:0" alt="התמונה הראשית" src="'+esc(P.hero?purl(P.hero.id):'images/hero-phone.jpg?v=2')+'">'
   +(P.hero?'<div class="row" style="margin-top:10px"><button class="btn ghost sm" id="hpos">שינוי מיקום</button><button class="btn ghost sm" id="hreset">חזרה לתמונה המקורית</button></div>':'')+'</div>'
   +P.g.map((g,i)=>'<div class="card pics"><h3><span>'+esc(D.services[i])+' ('+g.length+')</span>'+up(i,'+ הוספה',true)+'</h3>'
     +(g.length?'<div class="pgrid">'+g.map((id,q)=>'<button data-pic="'+i+':'+esc(id)+'" aria-label="תמונה '+(q+1)+' של '+esc(D.services[i])+'"><img loading="lazy" alt="" src="'+esc(purl(id))+'">'+(q?'':'<span class="no1">ראשונה</span>')+'</button>').join('')+'</div>':'<p class="muted" style="margin:0">אין תמונות. באתר החלק הזה יופיע בלי תמונות.</p>')+'</div>').join('')
   +'<button class="btn ghost" id="prest" style="width:100%">החזרת תמונות מקוריות שנמחקו</button>';
  box.querySelectorAll('[data-up]').forEach(e=>e.onchange=()=>{const f=[...e.files],k=e.dataset.up;e.value='';if(!f.length||pbusy)return;k==='hero'?heroNew(f[0]):addPics(+k,f)});
  box.querySelectorAll('[data-pic]').forEach(b=>b.onclick=()=>{const [i,id]=b.dataset.pic.split(':');picSheet(+i,id)});
  $('prest').onclick=()=>psave('photorestore',{},'התמונות המקוריות חזרו');
  if(P.hero){$('hpos').onclick=()=>heroSheet(purl(P.hero.id),null,P.hero);$('hreset').onclick=()=>{sheet('<h3>חזרה לתמונה המקורית</h3><p>התמונה שהעלית תימחק, והתמונה הראשית הקודמת תחזור.</p><div class="row"><button class="btn" id="ok">כן, להחזיר</button><button class="btn ghost" id="no">ביטול</button></div>');$('no').onclick=closeSheet;$('ok').onclick=()=>{closeSheet();psave('photohero',{reset:true},'התמונה המקורית חזרה')}}}}
async function psave(op,extra,ok){if(pbusy)return false;pbusy=true;$('app').classList.add('loading');
  try{const j=await adm(op,extra);if(j.photos)P=j.photos;toast(j.ok?ok+' ✅':PERR[j.reason]||'לא הצלחנו. נסי שוב.');return j.ok}
  catch(e){if(e.message!=='auth')toast('אין חיבור. נסי שוב.');return false}
  finally{pbusy=false;$('app').classList.remove('loading');drawPics()}}
/* הקטנה בטלפון לפני השליחה: מהיר יותר, וגם מוחק מהקובץ מיקום ופרטי מכשיר */
async function shrink(file,max){
  const src=await new Promise((r,x)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=x;f.readAsDataURL(file)});
  const im=await new Promise((r,x)=>{const i=new Image();i.onload=()=>r(i);i.onerror=x;i.src=src});
  const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',.84)}
const b64=u=>u.slice(u.indexOf(',')+1);
async function addPics(svc,files){
  pbusy=true;let done=0,err='';
  sheet('<h3>מעלה תמונות…</h3><p id="upst"></p>');
  for(let q=files.length-1;q>=0;q--){$('upst').textContent='תמונה '+(files.length-q)+' מתוך '+files.length+'. לא לסגור את הדף.';
    let u;try{u=await shrink(files[q],1400)}catch(e){err=PERR.file;continue}
    try{const j=await adm('photoadd',{svc,data:b64(u)});if(j.ok){P=j.photos;done++}else{err=PERR[j.reason]||'חלק מהתמונות לא עלו. נסי שוב.';if(j.reason==='full'||j.reason==='limit')break}}
    catch(e){if(e.message==='auth'){pbusy=false;closeSheet();return}err='החיבור נותק. נסי שוב.';break}}
  pbusy=false;closeSheet();drawPics();
  toast(err?(done?done+' עלו. ':'')+err:(done===1?'התמונה עלתה':done+' תמונות עלו')+' ✅')}
function picSheet(i,id){const g=P.g[i],q=g.indexOf(id);if(q<0)return;
  sheet('<h3>'+esc(D.services[i])+' · תמונה '+(q+1)+' מתוך '+g.length+'</h3><img class="pbig" alt="" src="'+esc(purl(id))+'"><div class="pact">'
   +(q?'<button class="btn w" id="p0">להציג ראשונה</button>':'')+'<button class="btn ghost" id="pb"'+(q?'':' disabled')+'>→ אחת קדימה</button><button class="btn ghost" id="pn"'+(q<g.length-1?'':' disabled')+'>אחת אחורה ←</button>'
   +'<button class="btn danger" id="pd">מחיקה</button><button class="btn ghost" id="no">סגירה</button></div>');
  $('no').onclick=closeSheet;
  const mv=async(to,close)=>{const ids=g.filter(x=>x!==id);ids.splice(to,0,id);const ok=await psave('photosort',{svc:i,ids},'הסדר נשמר');if(close||!ok)closeSheet();else picSheet(i,id)};
  if(q)$('p0').onclick=()=>mv(0,true);$('pb').onclick=()=>mv(q-1);$('pn').onclick=()=>mv(q+1);
  $('pd').onclick=()=>{const own=/^u/.test(id);
    sheet('<h3>למחוק את התמונה?</h3><img class="pbig" alt="" src="'+esc(purl(id))+'"><p>'+(own?'היא תרד מהאתר ותימחק לגמרי. אי אפשר לשחזר אותה מכאן.':'היא תרד מהטיפול הזה. זו תמונה מקורית, ואפשר להחזיר אותה בכפתור למטה.')+'</p><div class="row"><button class="btn danger" id="ok">כן, למחוק</button><button class="btn ghost" id="no">ביטול</button></div>');
    $('no').onclick=closeSheet;$('ok').onclick=()=>{closeSheet();psave('photodel',{svc:i,id},'התמונה נמחקה')}}}
async function heroNew(file){let u;try{u=await shrink(file,1900)}catch(e){return toast(PERR.file)}heroSheet(u,b64(u),{x:50,y:50})}
/* תצוגה מקדימה לתמונה הראשית: לוחצים על המקום החשוב, ורואים איך זה ייחתך בטלפון ובמחשב */
function heroSheet(src,data,pos){let x=pos.x,y=pos.y;
  sheet('<h3>איך זה ייראה באתר</h3><p>לחצי על המקום הכי חשוב בתמונה, למשל העין.</p><div class="focus" id="fc"><img alt="התמונה שנבחרה" src="'+esc(src)+'"><b></b></div><div class="hprev"><figure><i class="ph"></i>בטלפון</figure><figure><i class="pc"></i>במחשב</figure></div><div class="row"><button class="btn" id="ok">שמירה באתר</button><button class="btn ghost" id="no">ביטול</button></div>');
  const fc=$('fc'),im=fc.querySelector('img'),dot=fc.querySelector('b'),fr=[...$('sheetIn').querySelectorAll('.hprev i')];
  fr.forEach(e=>{e.style.backgroundImage='url("'+src+'")'});
  const show=()=>{dot.style.left=x+'%';dot.style.top=y+'%';fr.forEach(e=>{e.style.backgroundPosition=x+'% '+y+'%'})};show();
  fc.onclick=e=>{const r=im.getBoundingClientRect(),c=v=>Math.round(Math.min(100,Math.max(0,v*100)));x=c((e.clientX-r.left)/r.width);y=c((e.clientY-r.top)/r.height);show()};
  $('no').onclick=closeSheet;
  $('ok').onclick=async()=>{$('ok').disabled=true;$('ok').textContent='שומר…';const ok=await psave('photohero',Object.assign({x,y},data?{data}:{}),'התמונה הראשית עודכנה');if(ok)closeSheet();else{$('ok').disabled=false;$('ok').textContent='שמירה באתר'}}}

/* ---------- פעולות ---------- */
async function run(op,extra,ok){try{const j=await adm(op,extra);if(j.ok){toast(ok);await load()}else toast(j.reason==='taken'?'השעה הזו כבר תפוסה':'לא הצלחנו. נסי שוב.')}catch(e){if(e.message!=='auth')toast('אין חיבור. נסי שוב.')}}
function act(a,k){
  if(a==='block')return run('block',{keys:[k]},'השעה '+k.slice(11)+' נחסמה באתר');
  if(a==='unblock')return run('unblock',{keys:[k]},'השעה '+k.slice(11)+' פתוחה שוב באתר');
  if(a==='unvac')return run('unblock',{keys:[k]},'היום פתוח שוב באתר');
  if(a==='vacday'){const n=countFor(k);
    sheet('<h3>🌴 יום חופש: '+label(k)+'</h3><p>'+(n?'שימי לב: יש ביום הזה '+n+' תורים. הם לא יתבטלו לבד, כדאי לעדכן את הלקוחות ולבטל אותם.':'היום יופיע באתר סגור, ואי אפשר יהיה לקבוע בו תור.')+'</p><div class="row"><button class="btn" id="ok">סימון יום חופש</button><button class="btn ghost" id="no">ביטול</button></div>');
    $('no').onclick=closeSheet;$('ok').onclick=()=>{closeSheet();run('block',{keys:[k]},'סומן כיום חופש')};return}
  if(a==='range'){const t=dk(new Date());
    sheet('<h3>🗓️ חופשה של כמה ימים</h3><p>כל הימים בטווח יופיעו באתר סגורים.</p><label class="field"><span>מתאריך</span><input type="date" id="f" min="'+t+'" value="'+sel+'"></label><label class="field"><span>עד תאריך (כולל)</span><input type="date" id="to" min="'+t+'" value="'+sel+'"></label><p class="muted" id="rn"></p><div class="row"><button class="btn" id="ok">סימון חופשה</button><button class="btn ghost" id="no">ביטול</button></div>');
    const chk=()=>{const f=$('f').value,to=$('to').value;if(!f||!to||to<f){$('rn').textContent='';return[]}const ks=[];for(let d=pd(f);dk(d)<=to&&ks.length<60;d.setDate(d.getDate()+1))ks.push(dk(d));const n=Object.keys(D.bk).filter(x=>ks.includes(x.slice(0,10))).length;$('rn').textContent=ks.length+' ימים'+(n?' · שימי לב: יש בהם '+n+' תורים קיימים שלא יתבטלו לבד':'');return ks};
    $('f').oninput=()=>{if($('to').value<$('f').value)$('to').value=$('f').value;chk()};$('to').oninput=chk;chk();
    $('no').onclick=closeSheet;$('ok').onclick=()=>{const ks=chk();if(!ks.length)return toast('בחרי תאריכים');closeSheet();run('block',{keys:ks},'סומנה חופשה של '+ks.length+' ימים')};return}
  if(a==='cancel'){const b=D.bk[k];
    sheet('<h3>ביטול התור</h3><p><b>'+esc(b.name)+'</b> · '+esc(b.service)+'<br>'+label(k)+' בשעה '+k.slice(11)+'<br>אחרי הביטול השעה תחזור להיות פנויה באתר.</p><div class="row"><button class="btn danger" id="ok">כן, לבטל</button><button class="btn ghost" id="no">חזרה</button></div>');
    $('no').onclick=closeSheet;
    $('ok').onclick=async()=>{$('ok').disabled=true;try{const j=await adm('cancel',{key:k});if(!j.ok){closeSheet();toast('לא הצלחנו לבטל. נסי לרענן.');return}
      const msg='היי '+b.name+', התור שלך ל'+b.service+' ב'+label(k)+' בשעה '+k.slice(11)+' בוטל. אם תרצי לקבוע מועד אחר, אני כאן 💗 נעה';
      sheet('<h3>✅ התור בוטל</h3><p>השעה פנויה שוב באתר.'+(b.phone?' רוצה להודיע ל'+esc(b.name)+'?':'')+'</p>'+(b.phone?'<a class="btn" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px" target="_blank" rel="noopener" href="https://wa.me/'+wa(b.phone)+'?text='+encodeURIComponent(msg)+'">שליחת הודעה בוואטסאפ</a>':'')+'<button class="btn ghost" id="no" style="width:100%">סגירה</button>');
      $('no').onclick=closeSheet;await load()}catch(e){closeSheet();if(e.message!=='auth')toast('אין חיבור. נסי שוב.')}};return}
  if(a==='add'){
    sheet('<h3>רישום תור: '+label(k)+' · '+k.slice(11)+'</h3><p>למי שקבעה בטלפון או בוואטסאפ. השעה תיתפס באתר.</p><label class="field"><span>שם</span><input id="an" autocomplete="off"></label><label class="field"><span>טלפון (לא חובה)</span><input id="ap" type="tel" dir="ltr" style="text-align:right"></label><label class="field"><span>טיפול</span><select id="as">'+D.services.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select></label><div class="row"><button class="btn" id="ok">שמירת התור</button><button class="btn ghost" id="no">ביטול</button></div>');
    $('no').onclick=closeSheet;$('an').focus();
    $('ok').onclick=()=>{const n=$('an').value.trim();if(n.length<2)return toast('צריך לכתוב שם');const ph=$('ap').value,sv=$('as').value;closeSheet();run('add',{key:k,name:n,phone:ph,service:sv},'התור נרשם').then(()=>{const b=D&&D.bk[k];if(b&&b.phone)sheet('<h3>✅ התור נרשם</h3><p>רוצה לשלוח ל'+esc(b.name)+' הודעה בוואטסאפ?'+(b.sign?' לטיפול הזה צריך טופס חתום.':'')+'</p>'+(b.sign?formBtn(b).replace('btn sm','btn').replace('<a ','<a style="display:flex;margin-bottom:8px" ').replace('שליחת טופס','✍️ שליחת הטופס לחתימה'):'')+thxBtn(b).replace('btn thx sm','btn thx').replace('💗 תודה','💗 שליחת הודעת תודה').replace('<a ','<a id="tx" style="display:flex;margin-bottom:8px" ')+'<button class="btn ghost" id="no" style="width:100%">לא עכשיו</button>'),$('no')&&($('no').onclick=closeSheet),$('tx')&&$('tx').addEventListener('click',()=>setTimeout(closeSheet,400))})};return}
}
boot();
