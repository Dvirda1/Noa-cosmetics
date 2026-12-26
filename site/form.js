/* טופס ההסכמה: מילוי וחתימה (באתר ובקישור מנעה), וציור הטופס החתום כדף וכקובץ PDF (בניהול) */
const NoaForm=(()=>{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const W=800,H=260;
function idOk(v){const s=String(v||'').replace(/\D/g,'').padStart(9,'0');if(s.length!==9||/^0+$/.test(s))return false;
  return [...s].reduce((a,c,i)=>{const n=+c*(i%2+1);return a+(n>9?n-9:n)},0)%10===0}

/* משטח חתימה: אצבע, עט או עכבר. מי שלא יכולה לצייר חותמת בהקלדת השם */
function pad(box,label){
  box.innerHTML='<div class="nf-pad"><canvas width="'+W+'" height="'+H+'" role="img" aria-label="'+esc(label)+'"></canvas><span class="nf-hint">חותמים כאן עם האצבע</span></div>'
   +'<div class="nf-padrow"><button type="button" class="nf-link" data-x="clear">ניקוי וחתימה מחדש</button><button type="button" class="nf-link" data-x="type">חתימה בהקלדה</button></div>'
   +'<label class="nf-f" data-x="tw" hidden><span>הקלידי שם מלא, והוא ישמש כחתימה</span><input type="text" autocomplete="off" maxlength="40"></label>';
  const cv=box.querySelector('canvas'),x=cv.getContext('2d'),hint=box.querySelector('.nf-hint'),tw=box.querySelector('[data-x=tw]'),inp=tw.querySelector('input'),tb=box.querySelector('[data-x=type]');
  let ink=0,on=null,last=null,mid=null,typed=false;
  const clear=()=>{x.clearRect(0,0,W,H);ink=0;hint.hidden=typed};
  const pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]};
  cv.addEventListener('pointerdown',e=>{if(typed||on!==null)return;e.preventDefault();on=e.pointerId;try{cv.setPointerCapture(on)}catch(_){}hint.hidden=true;last=mid=pos(e);x.fillStyle='#1c1330';x.beginPath();x.arc(last[0],last[1],2.4,0,7);x.fill()});
  cv.addEventListener('pointermove',e=>{if(e.pointerId!==on)return;e.preventDefault();const ev=e.getCoalescedEvents?e.getCoalescedEvents():[];
    (ev.length?ev:[e]).forEach(q=>{const p=pos(q),m=[(last[0]+p[0])/2,(last[1]+p[1])/2];x.strokeStyle='#1c1330';x.lineWidth=5;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(...mid);x.quadraticCurveTo(...last,...m);x.stroke();ink+=Math.hypot(p[0]-last[0],p[1]-last[1]);last=p;mid=m})});
  const up=e=>{if(e.pointerId===on)on=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  const draw=()=>{x.clearRect(0,0,W,H);const t=inp.value.trim();ink=t.length>1?999:0;if(!t)return;x.fillStyle='#1c1330';x.textAlign='center';x.textBaseline='middle';x.direction='rtl';let s=92;do{x.font='italic 500 '+s+'px Heebo,Arial,sans-serif';s-=6}while(x.measureText(t).width>W-80&&s>30);x.fillText(t,W/2,H/2)};
  inp.addEventListener('input',draw);
  box.querySelector('[data-x=clear]').onclick=()=>{inp.value='';clear()};
  tb.onclick=()=>{typed=!typed;tw.hidden=!typed;inp.value='';clear();tb.textContent=typed?'חתימה עם האצבע':'חתימה בהקלדה';if(typed)inp.focus()};
  return {get:()=>ink>120?cv.toDataURL('image/png'):null,typed:()=>typed,focus:()=>(typed?inp:tb).focus()}}

/* הטופס למילוי. get() מחזיר את התשובות, או null ומסמן מה חסר */
function mount(el,def,o){
  const T=a=>a.map(t=>'<p>'+esc(t)+'</p>').join('');
  el.innerHTML='<div class="nf"><div class="nf-s"><h3>הפרטים</h3><div class="nf-two"><label class="nf-f"><span>הסכם זה נחתם בין המטופלת</span><input data-k="name" autocomplete="name" maxlength="40" value="'+esc(o.name)+'"'+(o.lock?' readonly':'')+'></label>'
   +'<label class="nf-f"><span>ת.ז</span><input data-k="id" inputmode="numeric" autocomplete="off" maxlength="11" dir="ltr"></label></div><p class="nf-th">לבין המטפלת: <b>'+esc(def.therapist)+'</b></p></div>'
   +'<div class="nf-s nf-intro">'+T(def.intro)+'</div>'
   +'<div class="nf-s" data-s="health"><fieldset><legend>'+esc(def.healthTitle)+'</legend><div class="nf-checks">'+def.health.map((h,i)=>'<label class="nf-c"><input type="checkbox" data-h="'+i+'"><span>'+esc(h)+'</span></label>').join('')+'<label class="nf-c nf-none"><input type="checkbox" data-k="none"><span>'+esc(def.none)+'</span></label></div></fieldset><p class="nf-note">'+esc(def.note)+'</p></div>'
   +'<div class="nf-s"><label class="nf-f"><span>הערות המטופלת (לא חובה)</span><textarea data-k="cnotes" rows="3" maxlength="400" placeholder="משהו שחשוב שנעה תדע לפני הטיפול"></textarea></label></div>'
   +'<div class="nf-s nf-care"><h3>'+esc(def.careTitle)+'</h3><ul>'+def.care.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ul></div>'
   +'<div class="nf-s" data-s="photo"><fieldset><legend class="nf-long">'+esc(def.photo)+'</legend><div class="nf-yn"><label class="nf-c"><input type="radio" name="nfph" value="1"><span>כן</span></label><label class="nf-c"><input type="radio" name="nfph" value="0"><span>לא</span></label></div></fieldset></div>'
   +'<div class="nf-s" data-s="agree">'+T(def.declare)+'<label class="nf-c nf-agree"><input type="checkbox" data-k="agree"><span>קראתי ואני מאשרת</span></label></div>'
   +'<div class="nf-s" data-s="sig"><h3>חתימת המטופלת</h3><div data-k="sig"></div></div><p class="nf-err" role="alert"></p></div>';
  const q=s=>el.querySelector(s),none=q('[data-k=none]'),hs=[...el.querySelectorAll('[data-h]')],err=q('.nf-err'),sig=pad(q('[data-k=sig]'),'משטח לחתימת המטופלת');
  none.onchange=()=>{if(none.checked)hs.forEach(h=>h.checked=false)};
  hs.forEach(h=>h.onchange=()=>{if(h.checked)none.checked=false});
  el.addEventListener('input',()=>{err.textContent='';el.querySelectorAll('.nf-bad').forEach(b=>b.classList.remove('nf-bad'))});
  const bad=(t,box,f)=>{err.textContent=t;box.classList.add('nf-bad');box.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});(f.focus)({preventScroll:true});return null};
  return {error:t=>{err.textContent=t},name:()=>q('[data-k=name]').value.trim(),
    dirty:()=>!!(q('[data-k=cnotes]').value.trim()||q('[data-k=id]').value||none.checked||hs.some(h=>h.checked)),
    get(){const n=q('[data-k=name]'),id=q('[data-k=id]'),ph=q('[name=nfph]:checked'),ag=q('[data-k=agree]'),S=k=>q('[data-s='+k+']');
      if(n.value.trim().length<2)return bad('חסר שם מלא',n.parentNode,n);
      if(!idOk(id.value))return bad('מספר תעודת הזהות לא תקין. צריך 9 ספרות, כולל ספרת ביקורת.',id.parentNode,id);
      const health=hs.filter(h=>h.checked).map(h=>+h.dataset.h);
      if(!health.length&&!none.checked)return bad('בשאלות הבריאות צריך לסמן מה מתאים, או "'+def.none+'"',S('health'),hs[0]);
      if(!ph)return bad('צריך לבחור כן או לא לגבי צילום הטיפול',S('photo'),q('[name=nfph]'));
      if(!ag.checked)return bad('צריך לסמן "קראתי ואני מאשרת"',S('agree'),ag);
      const s=sig.get();if(!s)return bad('חסרה חתימה',S('sig'),sig);
      return {id:id.value.replace(/\D/g,''),health,none:none.checked,photo:ph.value==='1',agree:true,cnotes:q('[data-k=cnotes]').value.trim(),sig:s,typed:sig.typed()}}}}

/* ---------- הטופס החתום כדף אחד ---------- */
const img=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
async function page(f){
  try{await Promise.all(['400 24px Heebo','600 24px Heebo'].map(x=>document.fonts.load(x,'אבג')))}catch(e){}
  const d=f.data,def=d.def,[s1,s2]=await Promise.all([img(d.sig),img(d.tsig)]);
  const PW=1240,M=90,R=PW-M,run=(x,real)=>{let y=70;
    const font=(s,w)=>{x.font=(w||400)+' '+s+'px Heebo,Arial,sans-serif'};
    const t=(s,px,py,al)=>{if(real){x.textAlign=al||'right';x.fillText(s,px,py)}};
    const wrap=(s,size,w,wd)=>{font(size,w);const out=[];String(s).split('\n').forEach(par=>{let l='';par.split(' ').forEach(k=>{const n=l?l+' '+k:k;if(x.measureText(n).width>(wd||R-M)&&l){out.push(l);l=k}else l=n});out.push(l)});return out};
    const para=(s,size,w,al)=>{wrap(s,size,w).forEach(l=>{t(l,al==='center'?PW/2:R,y,al);y+=size*1.45})};
    const line=(a,b,py)=>{if(real){x.lineWidth=1.5;x.beginPath();x.moveTo(a,py);x.lineTo(b,py);x.stroke()}};
    const field=(lab,val,r,l,py)=>{font(26);t(lab,r,py);const w=x.measureText(lab).width+14;line(l,r-w,py+8);font(26,600);t(val||'',r-w-10,py)};
    x.direction='rtl';x.textBaseline='alphabetic';x.fillStyle=x.strokeStyle='#1b1b1b';
    font(34,600);t('Noa Cosmetics · טופס הסכמה ל'+f.service,PW/2,y,'center');y+=36;font(21);
    t('מועד התור: '+f.key.slice(8,10)+'/'+f.key.slice(5,7)+'/'+f.key.slice(0,4)+' בשעה '+f.key.slice(11),PW/2,y,'center');y+=62;
    field('הסכם זה נחתם בין המטופלת:',d.name,R,M+400,y);field('ת.ז:',d.id,M+370,M,y);y+=56;
    field('לבין המטפלת:',def.therapist,R,M+400,y);field('ת.ז:',d.tid,M+370,M,y);y+=60;
    def.intro.forEach(p=>para(p,22,400,'center'));y+=20;
    font(26,600);t(def.healthTitle,R,y);y+=16;line(M,R,y);y+=38;
    const half=Math.ceil(def.health.length/2),y0=y;
    def.health.forEach((h,i)=>{const col=i<half?0:1,py=y0+(i-col*half)*39,px=R-20-col*540,on=d.health.includes(i);
      if(real){x.lineWidth=2;x.strokeRect(px-22,py-20,22,22);if(on){x.lineWidth=4;x.beginPath();x.moveTo(px-18,py-9);x.lineTo(px-12,py-3);x.lineTo(px-2,py-18);x.stroke()}}
      font(23,on?600:400);t(h,px-34,py)});
    y=y0+half*39;if(!d.health.length){font(23,600);t('✓ '+def.none,R-20,y);y+=36}
    line(M,R,y-12);y+=26;para(def.note,21);y+=8;
    const by=y;y+=42;font(25,600);t(def.careTitle,PW/2,y,'center');y+=42;font(23);def.care.forEach(c=>{t('- '+c,R-30,y);y+=36});if(real){x.lineWidth=2;x.strokeRect(M,by,R-M,y-by)}y+=42;
    def.declare.forEach(p=>para(p,22));y+=12;
    para(def.photo+' '+(d.photo?'כן':'לא'),21,600);y+=16;
    if(d.cnotes){font(26);t('הערות המטופלת:',R,y);y+=36;para(d.cnotes,23,600);y+=14}
    font(26);t('הערות המטפלת:',R,y);y+=38;if(d.notes)para(d.notes,23,600);else{line(M,R,y-6);y+=20}
    y+=22;const sg=(lab,im,r,l)=>{font(26);t(lab,r,y+80);const w=x.measureText(lab).width+14;line(l,r-w,y+90);if(real&&im){const bw=r-w-l,k=Math.min(bw/im.width,100/im.height);x.drawImage(im,l+(bw-im.width*k)/2,y-6,im.width*k,im.height*k)}};
    sg('חתימת המטופלת:',s1,R,PW/2+20);sg('חתימת המטפלת:',s2,PW/2-20,M);y+=140;
    font(18);if(real)x.fillStyle='#666';
    t('נחתם דיגיטלית'+(d.typed?' (בהקלדת שם)':'')+' ב-'+new Date(f.signed).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem',dateStyle:'short',timeStyle:'short'})+' · נוסח '+def.v+' · מספר טופס '+f.id.slice(0,12),PW/2,y,'center');return y+50};
  const c=document.createElement('canvas');c.width=PW;c.height=10;const h=Math.max(1754,Math.ceil(run(c.getContext('2d'),false)));
  c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,PW,h);run(x,true);return c}
/* PDF של דף אחד, בלי ספריות: הדף נשמר בתוכו כתמונה */
function pdf(c){
  const j=atob(c.toDataURL('image/jpeg',.9).split(',')[1]),w=595.28,h=+(w*c.height/c.width).toFixed(2),cs='q '+w+' 0 0 '+h+' 0 0 cm /I Do Q';let out='%PDF-1.4\n';const at=[];
  ['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>','<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+w+' '+h+']/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>',
   '<</Type/XObject/Subtype/Image/Width '+c.width+'/Height '+c.height+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+j.length+'>>\nstream\n'+j+'\nendstream','<</Length '+cs.length+'>>\nstream\n'+cs+'\nendstream']
   .forEach((o,i)=>{at.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});
  const xr=out.length;out+='xref\n0 6\n0000000000 65535 f \n'+at.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n'+xr+'\n%%EOF';
  const b=new Uint8Array(out.length);for(let i=0;i<out.length;i++)b[i]=out.charCodeAt(i);return new Blob([b],{type:'application/pdf'})}
return {mount,pad,page,pdf,idOk}})();
