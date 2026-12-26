/* חתימה מקישור שנעה שלחה, לתור שכבר נקבע */
(async()=>{
const m=document.getElementById('main'),h=location.hash.match(/^#(\d{4})(\d\d)(\d\d)(\d\d)([0-9a-f]{40})$/);
const call=b=>fetch('/api',{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(b)}).then(r=>r.json());
const msg=(t,p,wa)=>{m.innerHTML='<div class="done" role="status"><h1></h1><p class="lead" style="margin:0"></p></div>';m.querySelector('h1').textContent=t;m.querySelector('p').textContent=p;
  if(wa){const a=document.createElement('a');a.href='https://wa.me/'+String(wa).replace(/\D/g,'');a.textContent='לכתוב לנעה בוואטסאפ';m.firstChild.append(a)}scrollTo(0,0)};
const thanks=()=>msg('הטופס נחתם, תודה! 💗','הכול מסודר. נתראה בתור.');
if(!h)return msg('הקישור לא שלם','כדאי לפתוח אותו שוב מההודעה.','972506473569');
const ref={key:h[1]+'-'+h[2]+'-'+h[3]+'_'+h[4]+':00',t:h[5]};let j;
try{j=await call({action:'signinfo',...ref})}catch(e){return msg('אין חיבור','כדאי לרענן את הדף ולנסות שוב.')}
if(!j.ok)return msg('הקישור כבר לא פעיל','ייתכן שהתור השתנה או בוטל.',j.whatsapp||'972506473569');
if(j.signed)return thanks();
m.innerHTML='<h1></h1><p class="lead"></p><div id="f"></div><button type="button" class="nf-go">חתימה ושליחה</button>';
m.querySelector('h1').textContent='טופס לפני '+j.service;m.querySelector('.lead').textContent='התור שלך: '+j.when+'. ממלאים, חותמים, וזהו.';
const f=NoaForm.mount(document.getElementById('f'),j.form,{name:j.name}),go=m.querySelector('.nf-go');
go.onclick=async()=>{const a=f.get();if(!a)return;go.disabled=true;go.textContent='שולחת…';
  try{const r=await call({action:'sign',...ref,name:f.name(),form:a});if(r.ok)return thanks();
    f.error(r.reason==='gone'?'התור הזה השתנה או בוטל. אפשר לכתוב לנעה בוואטסאפ.':r.reason==='busy'?'יש עומס כרגע. נסי שוב בעוד כמה דקות.':'אחד הפרטים לא תקין. בדקי שהשם בעברית או באנגלית ושהכול מסומן.')}
  catch(e){f.error('אין חיבור. נסי שוב, מה שמילאת נשאר כאן.')}
  go.disabled=false;go.textContent='חתימה ושליחה'};
})();
