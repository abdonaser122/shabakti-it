try{if(location.search.indexOf('code=')>-1||location.hash.indexOf('access_token')>-1||location.hash.indexOf('error')>-1)localStorage.setItem('shabakti_login',Date.now())}catch(e){}(()=>{
document.documentElement.lang='ar';
const $=id=>document.getElementById(id);
const items=new Map();
let profile={name:'',out:false},userEmail='',view='desk',cmdCat=null,cmdItem=null,detailId=null,loaded=false,filter='all',editing=null,col=null,downloads=null,ready=false,undoFn=null,toastT;
const KEY='mawa3idi';

const latin=s=>s.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace('٫','.');
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d))};
const today=()=>{const n=new Date();return new Date(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))};
const daysTo=s=>Math.round((parse(s)-today())/864e5);
const fmtDate=s=>new Intl.DateTimeFormat('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(parse(s));
const money=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n)+' ج.م';
const when=n=>n<0?'متأخر '+dayWord(-n):n===0?'النهارده':n===1?'بكرة':'بعد '+dayWord(n);
const dayWord=n=>n===1?'يوم':n===2?'يومين':n<=10?n+' أيام':n+' يوم';
function nextDue(it){
  const d=parse(it.due),n=Number(it.cycle.slice(1));
  if(it.cycle[0]==='d'){d.setUTCDate(d.getUTCDate()+n);return ymd(d)}
  const y=d.getUTCFullYear(),m=d.getUTCMonth()+n;
  const last=new Date(Date.UTC(y,m+1,0)).getUTCDate();
  return ymd(new Date(Date.UTC(y,m,Math.min(it.day,last))));
}
const monthly=it=>it.cycle==='once'?0:it.cycle[0]==='d'?it.amount*30/+it.cycle.slice(1):it.amount/+it.cycle.slice(1);
const valid=v=>v&&v.kind==='link'&&typeof v.name==='string'&&typeof v.url==='string'&&v.url.length<=2000||v&&v.kind==='place'&&typeof v.name==='string'&&v.name.length<=30||v&&v.kind==='cmd'&&typeof v.name==='string'&&typeof v.cmd==='string'&&v.cmd.length<=1000&&(v.cat===undefined||['cmd','ps','gpo'].includes(v.cat))||v&&v.kind==='cust'&&/^\d{4}-\d\d$/.test(v.month)&&isFinite(+v.amount)||v&&v.kind==='exp'&&typeof v.place==='string'&&isFinite(+v.amount)||v&&typeof v.name==='string'&&(v.kind==='stock'||v.kind==='desk'||v.kind==='branch'||v.kind==='dl'||v.kind==='exp')||v&&typeof v.name==='string'&&v.kind!=='desk'&&v.kind!=='branch'&&v.kind!=='dl'&&v.kind!=='exp'&&v.kind!=='cust'&&v&&typeof v.name==='string'&&/^\d{4}-\d\d-\d\d$/.test(v.due)&&/^(once|[dm]\d+)$/.test(v.cycle);

function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function btn(text,fn,cls){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}

const isDue=i=>daysTo(i.due)<=Math.max(i.before,0);
const stock=()=>[...items.values()].filter(i=>i.kind==='stock');
const sorted=()=>[...items.values()].filter(i=>i.kind!=='stock'&&i.kind!=='desk'&&i.kind!=='branch'&&i.kind!=='dl'&&i.kind!=='exp'&&i.kind!=='cust'&&i.kind!=='cmd'&&i.kind!=='place'&&i.kind!=='link').sort((a,b)=>a.due.localeCompare(b.due));
function lineBrand(it){
  if(!it||it.kind!=='line')return null;
  const nm=String(it.name||'');let id=null;
  const low0=nm.toLowerCase();for(const b of BRANDS){if(low0.includes(b.id.toLowerCase())||b.alias.some(a=>a&&low0.includes(a.toLowerCase()))){id=b.id;break}}
  if(!id){const low=nm.toLowerCase();for(const bx of boxes()){const bn=String(bx.name||'').toLowerCase();if(bn.length>=3&&(low.includes(bn)||bn.includes(low))){id=bx.brand||null;break}}}
  if(!id)return null;
  return BRANDS.find(b=>b.id===id)||null;
}
const groupOf=sel=>sel==='bakery'||sel==='dsl'?sel:'';
const selOf=i=>i.kind==='line'?(groupOf(i.group)||'line'):i.kind;
const inTab=(i,f)=>f==='all'||selOf(i)===f;
const groupName=g=>((uiCfg.tiles[g||'line']||{}).name)||'فرع 4G';
const meta=i=>(i.kind==='line'?i.operator+' · '+groupName(i.group):'اشتراك · '+money(i.amount));
function progress(it){
  if(it.cycle==='once')return null;
  const n=+it.cycle.slice(1),len=it.cycle[0]==='d'?n:n*30.4;
  return Math.round(Math.min(1,Math.max(0,1-daysTo(it.due)/len))*100);
}
const locked=i=>!!i.paid&&daysTo(i.due)>Math.max(i.before,3);
function showDetail(id){detailId=id;$('notif').hidden=true;render()}
function card(it,full){
  const n=daysTo(it.due),c=el('article','item glass'+(it.id===popId?' pop':'')),r=el('div','row'),txt=el('div','grow');
  const chk=btn('✓',()=>pay(it.id),locked(it)?'check done':'check');chk.setAttribute('aria-label',(locked(it)?'إلغاء الدفع: ':'تم الدفع: ')+it.name);
  const bd=lineBrand(it),h3=el('h3',null,it.name);
  if(bd){c.classList.add('branded');c.style.setProperty('--bc',bd.c);const ch=el('span','bchip',bd.id);ch.style.setProperty('--bt',bd.t);h3.append(ch)}
  txt.append(h3,el('p','muted',meta(it)),el('p','muted '+(n<0?'late':isDue(it)?'soon':''),when(n)+' · '+fmtDate(it.due)));
  r.append(chk,txt);c.append(r);
  if(!full){
    const more=btn('‹',()=>showDetail(it.id),'more');more.setAttribute('aria-label','تفاصيل '+it.name);r.append(more);
    c.classList.add('tap');c.onclick=e=>{if(!e.target.closest('button'))showDetail(it.id)};
    return c;
  }
  for(const[k,label]of[['number','رقم الخط'],['router','نوع الراوتر'],['ip','IP'],['login','يوزر الدخول'],['serial','سيريال الشريحة']]){
    if(it.kind!=='line'||!it[k])continue;
    const f=el('div','field'),box=el('div'),val=el('span',k==='router'?'':'num',it[k]);
    if(k==='router')val.dir='auto';
    box.append(el('small',null,label),val);
    f.append(box,btn('نسخ',()=>{
      const fail=()=>{getSelection().selectAllChildren(val);toast('حدد النص وانسخه')};
      navigator.clipboard?navigator.clipboard.writeText(it[k]).then(()=>toast('اتنسخ'),fail):fail();
    }));
    c.append(f);
  }
  const f=el('div','field');
  f.append(locked(it)?btn('إلغاء آخر دفعة',()=>unpay(it.id)):btn('تم الدفع',()=>pay(it.id),'primary'),btn('نقل',()=>openMove(it.id)),btn('تعديل',()=>openForm(it.id)));c.append(f);
  history(c,it);
  return c;
}
const empty=t=>el('p','item glass empty muted',t);
function stockCard(it){
  const c=el('article','item glass'),r=el('div','row'),txt=el('div','grow');
  txt.append(el('h3',null,it.name),el('p','muted',it.cat+' · الكمية: '+it.qty));
  if(it.note)txt.append(el('p','muted',it.note));
  const step=(label,d,aria)=>{const b=btn(label,()=>{const cur=items.get(it.id);put(it.id,{...cur,qty:Math.max(0,cur.qty+d)})},'round');b.setAttribute('aria-label',aria+' '+it.name);return b};
  r.append(txt,step('−',-1,'نقص كمية'),step('+',1,'زود كمية'));c.append(r);
  const f=el('div','field'),box=el('div');
  if(it.serial){box.append(el('small',null,'السيريال'),el('span','num',it.serial))}
  f.append(box,btn('نقل',()=>openMove(it.id)),btn('تعديل',()=>openForm(it.id)));c.append(f);
  history(c,it);
  return c;
}

/* الرجوع: كل تبويب بيتسجل في سجل المتصفح، فزرار الرجوع في الموبايل يرجّعك للصفحة اللي قبلها */
function syncHistory(){
  try{if(history.state&&history.state.v===view)return;if(history.state&&history.state.v)history.pushState({v:view},'');else history.replaceState({v:view},'')}catch(e){}
}
addEventListener('popstate',e=>{if(e.state&&e.state.v&&e.state.v!==view){view=e.state.v;render();scrollTo(0,0)}});
function render(){
  const all=sorted(),name=profile.name;
  $('login_screen').hidden=!(loaded&&(!name||profile.out));
  $('app').hidden=$('nav').hidden=!$('login_screen').hidden;
  const h=new Date().getHours();$('greet').textContent=h<12?'صباح الخير':'مساء الخير';
  $('hello').textContent=name?'أهلاً، '+name+' 👋':'Mader';
  for(const a of [$('avatar'),$('meAvatar'),$('acctMenuAvatar')]){
    if(profile.photo){const img=el('img');img.alt='';img.src=profile.photo;a.replaceChildren(img)}else a.textContent=name?[...name][0]:'م';
  }
  $('noPhoto').hidden=!profile.photo;

  $('meName').textContent=name;$('meStore').textContent=col?'البيانات أونلاين ومشتركة بينكم.':'بياناتك محفوظة على الجهاز ده بس.';
  $('meEmail').textContent=userEmail;$('meEmail').hidden=!userEmail;$('meStore').hidden=!!userEmail;
  $('acctMenuName').textContent=name||'حسابي';
  $('acctMenuEmail').textContent=userEmail;
  $('acctMenuEmail').hidden=!userEmail;
  if(document.activeElement!==$('newName'))$('newName').value=name;
  const od=$('overdue'),late=all.filter(i=>i.kind==='line'&&daysTo(i.due)<0);
  od.hidden=!late.length;od.replaceChildren();
  if(late.length){
    od.append(el('h3',null,'متأخر ومحتاج دفع · '+late.length));
    for(const it of late.slice(0,4)){
      const row=el('div','orow'),obd=lineBrand(it),tx=el('div','grow'),b=el('b',null,it.name),sp=el('span',null,when(daysTo(it.due))+' · '+fmtDate(it.due));
      if(obd){row.classList.add('branded');row.style.setProperty('--bc',obd.c)}tx.append(b,sp);const pb=btn('دفع',()=>pay(it.id));pb.setAttribute('aria-label','دفع '+it.name);row.append(tx,pb);od.append(row);
    }
    if(late.length>4)od.append(el('p','omore','و '+(late.length-4)+' كمان، شوفهم من «عرض الكل».'));
  }
  {const hb=$('homeBot'),dueN=all.filter(i=>i.kind==='line'&&isDue(i)).length,dp=dlPending().length,parts=[];
   hb.dataset.mood=late.length?'sad':dueN||dp?'idle':'happy';
   if(late.length)parts.push('في '+late.length+' متأخر');
   if(dueN)parts.push('في '+dueN+' قربوا يتجددوا');
   if(dp)parts.push('وفي '+dp+' فرع لسه محملش تحميلات');
   hb.dataset.msg=parts.length?parts.join('، ')+'.':'كله مدفوع ومحمّل. شغل نضيف!'}
  const hero=$('hero');hero.replaceChildren();
  hero.insertAdjacentHTML('beforeend','<svg class="mount" viewBox="0 0 100 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70L38 22l10 10L66 8l34 62z"/></svg>');
  const first=all[0];
  if(first){
    hero.append(el('p',null,'أقرب تجديد'),el('h2',null,when(daysTo(first.due))),el('p',null,first.name+' · '+fmtDate(first.due)));
    const p=progress(first);
    if(p!==null){const bar=el('div','bar'),track=el('div'),fill=el('em');fill.style.width=p+'%';track.append(fill);bar.append(track,el('span',null,p+'%'));bar.setAttribute('aria-label','عدّى من المدة '+p+'%');hero.append(bar)}
  }else hero.append(el('p',null,'ابدأ من هنا'),el('h2',null,ready?'ضيف أول خط':'لحظة…'),el('p',null,'دوس علامة + اللي تحت.'));

  const subs=all.filter(i=>i.kind==='sub');
  $('tLines').textContent=all.filter(i=>inTab(i,'line')).length;
  $('tDsl').textContent=all.filter(i=>inTab(i,'dsl')).length;
  $('tBakery').textContent=all.filter(i=>inTab(i,'bakery')).length;
 $('tStock').textContent=stock().reduce((n,i)=>n+i.qty,0);

  applyUi();
const list=$('list');list.replaceChildren();
  const shown=filter==='stock'?stock():all.filter(i=>inTab(i,filter));
  if(ready&&!shown.length)list.append(empty(filter==='stock'?'المخزن فاضي. ضيف راوتر أو شريحة من علامة +':'مفيش حاجة هنا لسه. ضيفها من علامة +'));
  list.append(...shown.map(i=>i.kind==='stock'?stockCard(i):card(i)));

  renderExp();

  renderDesks();renderDl();

  const due=all.filter(isDue);
  const dpn=dlPending(),bn=due.length+(dpn.length?1:0);
  $('dot').hidden=!bn;$('dot').textContent=bn;
  $('bell').setAttribute('aria-label','الإشعارات: '+bn);
  const nl=$('notifList');nl.replaceChildren(...due.map(i=>card(i)));
  if(dpn.length){
    const c=el('article','item glass tap dlnote'),tx=el('div','grow');
    tx.append(el('h3',null,'تحميلات لسه: '+dpn.length+' فرع'),el('p','muted',dpn.slice(0,6).join('، ')+(dpn.length>6?' و'+(dpn.length-6)+' كمان':'')));
    const r=el('div','row');r.append(tx);c.append(r);
    c.onclick=()=>{$('notif').hidden=true;view='dl';dlBranch=null;dlBrand=null;render();scrollTo(0,0);playEnter()};
    nl.prepend(c);
  }
  if(!bn)nl.append(empty('مفيش تنبيهات دلوقتي.'));

  const d=detailId&&items.get(detailId);
  $('detail').hidden=!d;$('detailBody').replaceChildren(...(d?[card(d,true)]:[]));
  syncNotifications();
  for(const v of ['home','exp','desk','dl','cmd','me','ui','bot'])$('v_'+v).hidden=v!==view;
  if($('add'))$('add').hidden=view==='bot';
  document.documentElement.classList.toggle('bot-open',view==='bot');
  syncHistory();
  if(view==='bot')botRender();
  for(const b of $('nav').querySelectorAll('[data-go]'))b.dataset.go===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
  moveInd();requestAnimationFrame(moveInd);
  syncHist();try{bubbleUi()}catch(e){}try{lockUi();maybeAttn()}catch(e){}
  if(view==='cmd')renderCmds();
  $('addLbl').textContent=view==='cmd'?(cmdCat==='links'?'لينك':'أمر'):view==='dl'?'تحميل':view==='desk'?(branch===null?'فرع':'جهاز'):view==='exp'?'مصروف':'خط';

}

let synced='',deskSynced='';
function syncNotifications(){
  if(!ready||!window.AndroidApp||!window.AndroidApp.sync)return;
  const arr=sorted().map(i=>({name:i.name,due:i.due,before:i.before||0}));
  /* تذكير التحميلات بيشتغل بس من نسخة الـAPK 16 */
  if((+window.AndroidApp.versionCode?.()||0)>=16){
    const ym=ymNow(),by={};
    for(const i of dls())(by[i.branch]??=[]).push(i);
    for(const n of Object.keys(by))arr.push({dl:1,name:n,ym,total:by[n].length,left:by[n].filter(i=>!dlDone(i)).length});
  }
  if((+window.AndroidApp.versionCode?.()||0)>=17&&window.AndroidApp.setDesks){
    const dk=JSON.stringify(desks().slice().sort((a,b)=>a.branch.localeCompare(b.branch,'ar')||devOrder(a,b)).map(d=>{const g=brandInfo(brandOf(d.branch)).g;return{b:d.branch,n:d.name,id:d.aid,c1:g[0],c2:g[1]}}));
    if(dk!==deskSynced){deskSynced=dk;window.AndroidApp.setDesks(dk)}
  }
  const data=JSON.stringify(arr);
  if(data!==synced){synced=data;window.AndroidApp.sync(data)}
}
let branch=null,deskId=null,brand=null;
/* ألوان وأيقونات علاماتك الأصلية: بتتطبق بس على الحسابات اللي فيها فروع بنفس الاسم. المستخدم الجديد بيضيف علاماته بألوان عامة */
const LEGACY_BRANDS=[
  {id:'KUFTA',c:'#dc2626',g:['#f26b6b','#c62828'],t:'#fff',ic:'flame',alias:[]},
  {id:'REEM',c:'#f5b800',g:['#fde047','#f59e0b'],t:'#3b2a00',ic:'crown',alias:[]},
  {id:'LIL',c:'#f97316',g:['#fb923c','#ea580c'],t:'#fff',ic:'hat',alias:[]},
  {id:'Farooja',c:'#f97316',g:['#f97316','#f97316'],t:'#c2410c',ring:true,ic:'leg',alias:[]}];
let BRANDS=[];
const ICONS={
  flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  crown:'<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7z"/><path d="M5 20h14"/>',
  hat:'<path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><path d="M6 17h12"/>',
  leg:'<path d="M15.4 15.63a7.875 6 135 1 1 6.23-6.23 4.5 3.43 135 0 0-6.23 6.23"/><path d="m8.29 12.71-2.6 2.6a2.5 2.5 0 1 0-1.65 4.65A2.5 2.5 0 1 0 8.7 18.3l2.59-2.59"/>',
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  truck:'<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-3 3-4-4-6.3 6.3a2 2 0 0 1-3-3L11 9a4 4 0 0 0 3.7-2.7z"/>',
  box:'<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  shop:'<path d="M3 9l1.5-5h15L21 9M3 9h18v12H3zM9 21v-6h6v6"/>',
  pot:'<path d="M2 12h20"/><path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="m4 8 16-4"/><path d="m8.86 6.78-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8"/>'};
const OTHER={id:'_',label:'أخرى',c:'#8a4b1f',g:['#b7712f','#6b3a12'],t:'#fff',ic:'pot'};
const brandOf=n=>{const r=boxes().find(b=>b.name===n);return r&&r.brand||'_'};
const brandInfo=id=>BRANDS.find(b=>b.id===id)||OTHER;
const brandByText=x=>{const v=String(x||'').trim().toLowerCase();return BRANDS.find(b=>b.id.toLowerCase()===v||b.alias.includes(v))};
const brandNames=id=>branchNames().filter(n=>brandOf(n)===id);
const brandStyle=id=>{const b=brandInfo(id);return '--bc:'+b.c+';--bt:'+b.t+';--c1:'+b.g[0]+';--c2:'+b.g[1]};
function rowCard(id,title,sub,num,label,fn){
  const B=brandInfo(id),b=btn('',fn,'rc'+(B.ring?' far':''));b.setAttribute('style',brandStyle(id));
  const ic=el('span','ic');ic.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[B.ic]+'</svg>';
  const tx=el('span','tx');tx.append(el('h3',null,title),el('span','sub',sub));
  const big=el('span','big');big.append(el('b',null,String(num)),el('small',null,label));
  b.append(ic,tx,big);return b;
}
const desks=()=>[...items.values()].filter(i=>i.kind==='desk');
const boxes=()=>[...items.values()].filter(i=>i.kind==='branch');
const branchNames=()=>[...new Set([...boxes().map(i=>i.name),...desks().map(d=>d.branch)])].sort((a,b)=>a.localeCompare(b,'ar'));
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const cleanAid=v=>{const x=latin(String(v||'')).trim();return /^[\d\s-]+$/.test(x)?x.replace(/[\s-]/g,''):x};
const okAid=a=>/^\d{9,10}$/.test(a)||/^[\w.-]+@[\w.-]+$/.test(a);
function connect(d){
  try{navigator.clipboard&&navigator.clipboard.writeText(d.aid).catch(()=>{})}catch(e){}
  if(window.AndroidApp&&AndroidApp.connect&&(+AndroidApp.versionCode?.()||0)>=17){AndroidApp.connect(d.aid);return}
  toast('الرقم اتنسخ. بنفتح AnyDesk…');
  location.href='anydesk:'+d.aid;
}
let calY=new Date().getFullYear(),calM=new Date().getMonth();
const DEVT=n=>{n=String(n).toUpperCase();return n.includes('SERVER')?'server':/^POS/.test(n)||n.includes('POS')?'pos':n.includes('KDS')?'kds':/MANAGER|MANGER/.test(n)?'mgr':'pc'};
const DEVRANK={server:0,pos:1,kds:2,mgr:3,pc:4};
const devOrder=(a,b)=>DEVRANK[DEVT(a.name)]-DEVRANK[DEVT(b.name)]||a.name.localeCompare(b.name,'en',{numeric:true});
const DEVICON={
  server:'<rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><path d="M6 6.5h.01M6 17.5h.01"/>',
  pos:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  kds:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  mgr:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  pc:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/>'};
const devIcon=n=>{const i=el('span','dev-ic');i.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+DEVICON[DEVT(n)]+'</svg>';return i};
const GCOL={'':'#3b82f6',dsl:'#8b5cf6',bakery:'#f97316'},GNAME={'':'فرع 4G',dsl:'فرع DSL',bakery:'مخبز'};
let calSel=null;
function renderCal(all){
  const g=$('calGrid');g.replaceChildren();
  $('calTitle').textContent=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(calY,calM,1)));
  for(const n of ['سبت','أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة'])g.append(el('div','dn',n));
  const first=new Date(Date.UTC(calY,calM,1)),lead=(first.getUTCDay()+1)%7,days=new Date(Date.UTC(calY,calM+1,0)).getUTCDate();
  const by={};for(const it of all)(by[it.due]=by[it.due]||[]).push(it);
  const now=new Date(),todayS=ymd(new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())));
  for(let i=0;i<lead;i++)g.append(el('div','day out'));
  for(let d=1;d<=days;d++){
    const key=ymd(new Date(Date.UTC(calY,calM,d))),list=by[key]||[];
    const c=btn('',()=>{calSel=calSel===key?null:key;renderCal(all)},'day'+(key===todayS?' today':'')+(key===calSel?' sel':''));
    c.setAttribute('aria-label',d+' — '+list.length+' تجديد');
    c.append(el('b',null,String(d)));
    if(list.length){
      const nm=el('span','cnames');
      for(const it of list.slice(0,2)){const i=el('span','cn',it.name),late=daysTo(key)<0&&!it.paid,col=(lineBrand(it)||{}).c||GCOL[it.group||'']||GCOL[''];i.style.cssText='--c:'+col;if(late)i.classList.add('late');nm.append(i)}
      if(list.length>2){const m=el('span','cmore','+'+(list.length-2));m.dir='ltr';nm.append(m)};
      c.append(nm);
    }
    g.append(c);
  }
  const box=$('calDay');box.replaceChildren();box.hidden=!calSel;
  if(calSel){
    const list=by[calSel]||[];
    box.append(el('h3',null,fmtDate(calSel)));
    if(!list.length)box.append(el('p','muted','مفيش تجديدات في اليوم ده.'));
    for(const it of list){
      const b=btn('',()=>showDetail(it.id),'calrow'),dot=el('i');dot.style.background=(lineBrand(it)||{}).c||GCOL[it.group||'']||GCOL[''];
      b.append(dot,el('span','calname',it.name),el('span','muted',GNAME[it.group||'']||''));box.append(b);
    }
  }
}
$('calPrev').onclick=()=>{calM--;if(calM<0){calM=11;calY--}render()};
$('calNext').onclick=()=>{calM++;if(calM>11){calM=0;calY++}render()};
const APP_V='5.33';
const NOTES=['أمان: زرار «خروج من كل الأجهزة» في حسابي، وتشفير أقوى للـPIN، وحماية CSP، ومنع أي اتصال غير HTTPS.','قفل التطبيق بـPIN (وبصمة بعد APK 21) بمهلة 60 دقيقة، وتصدير المصاريف والعهدة Excel/CSV، وشاشة بأهم 3 حاجات عند الفتح.','المصاريف بشكل محفظة وكارت فيزة.','الأيقونة العايمة بترجع لوحدها لما تدوس على أي جهاز AnyDesk (بعد APK 20).','AnyDesk: دايرة عايمة فوق أي تطبيق (بعد تثبيت APK 17 وتفعيلها من حسابي)، والضغط على جهاز بيفتح AnyDesk على طول من غير تابة.','المصاريف: العهدة − المصاريف = الباقي في الشهر، وشلنا «المخزن» من صف الأماكن.','إصلاح: المصاريف كانت بتختفي بعد ثواني، دلوقتي بتفضل.','صفحة «المصاريف» مكان التقويم: سجّل مصاريف كل فرع والمخزن وشوف إجمالي الشهر.','الروبوت والجرس بيفكروك بالتحميلات اللي لسه، وفي إشعار يومي 10 الصبح (بعد تثبيت نسخة الـAPK الجديدة).','تحميلات: الفرع اللي خلّص بيطلع فوق ودايرته خضرا.','تحميلات: كل الفروع في قايمة واحدة بألوان البراند، من غير ما تدخل ريم أو كوفتا.','تصفير التحميلات بقى يوم 2 من كل شهر.','في تحميلات: اللي خلص بينزل تحت واللي لسه فوق.','صفحة تحميلات بنفس شكل AnyDesk: براند ← فرع ← التحميلات، والرقم هو عدد التحميلات الباقية.','زرار الرجوع بتاع الموبايل بيرجع خطوة جوه التطبيق بدل ما يقفله.','الضغط على تحميلات أو AnyDesk بيرجّعك للصفحة الأساسية.','شلنا اقتراحات الأسماء من إضافة تحميل.','صفحة «تحميلات» جديدة: تحميلات كل فرع الشهرية وبتتصفّر أول الشهر.','حسابي بتفتح من صورتك فوق.','شلنا شريط الأقسام. دوس على مربع القسم فوق للفلترة، ودوس عليه تاني للكل.','لون البراند على كروت الخطوط والتقويم، وروبوت صغير في الرئيسية بيتفاعل مع المتأخر.','أزرار الأقسام بتثبت فوق وفيها «الكل».','قسم «متأخر ومحتاج دفع» في أول الرئيسية بزرار دفع سريع.','التقويم بيكتب اسم الفرع اللي هيتجدد في كل يوم.','علامة ✓ بتتشال لو دوست عليها تاني.','شاشة دخول جديدة: روبوت بيتابع الكتابة ويغطي عينه لما تكتب الباسورد.','فحص تلقائي للتحديثات: لو في نسخة جديدة يظهر شريط فيه زرار «حدّث».','رقم النسخة وزرار «تحديث التطبيق» في حسابي.','نسخة احتياطية تلقائية على الموبايل وزرار لاسترجاعها.','التطبيق يعرف لما في ملف تثبيت جديد وينبهك.'];
const APK_URL='https://github.com/abdonaser122/shabakti-it/releases/latest/download/shabakti.apk';
async function hardRefresh(){
  try{const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(e){}
  try{const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()))}catch(e){}
  location.reload();
}
let updShown='';
function showUpd(kind,msg,label,go){
  if(updShown===kind||!$('app')||$('app').hidden)return;
  try{if(kind==='apk'&&localStorage.getItem('shabakti_apk_skip')===String(go.code))return}catch(e){}
  updShown=kind;$('updMsg').textContent=msg;$('updGo').textContent=label;$('updBar').hidden=false;
  $('updGo').onclick=()=>{$('updBar').hidden=true;go.run()};
  $('updX').onclick=()=>{$('updBar').hidden=true;updShown='';if(kind==='apk'){try{localStorage.setItem('shabakti_apk_skip',String(go.code))}catch(e){}}};
}
async function checkUpdate(){
  try{
    const r=await fetch('version.json?'+Date.now(),{cache:'no-store'});if(!r.ok)return;const j=await r.json();
    if(j.v&&j.v!==APP_V){
      // تحديث إجباري: التطبيق بيحدّث نفسه، ومرة واحدة بس لكل نسخة عشان ما يحصلش لوب
      let done='';try{done=sessionStorage.getItem('forced_v')||''}catch(e){}
      if(done!==j.v){try{sessionStorage.setItem('forced_v',j.v)}catch(e){}hardRefresh();return}
      return showUpd('web','في تحديث جديد للتطبيق','حدّث',{run:hardRefresh});
    }
    const have=window.AndroidApp&&AndroidApp.versionCode?AndroidApp.versionCode():0;
    if(have&&j.apk&&j.apk.code>have)showUpd('apk','فيه نسخة جديدة من ملف التطبيق','نزّل',{code:j.apk.code,run:()=>{location.href=APK_URL}});
  }catch(e){}
}
setInterval(()=>{if(!document.hidden)checkUpdate()},90000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});
setTimeout(checkUpdate,1500);
function bubbleUi(){
  const ok=window.AndroidApp&&AndroidApp.bubbleState&&(+AndroidApp.versionCode?.()||0)>=17;
  $('bubbleBox').hidden=!ok;if(!ok)return;
  const st=AndroidApp.bubbleState();
  $('bubbleBtn').textContent=st===1?'إيقاف أيقونة AnyDesk العايمة':st===2?'فعّل إذن «العرض فوق التطبيقات»':'تشغيل أيقونة AnyDesk العايمة';
  $('bubbleNote').textContent=st===2?'اسمح لـMader بالعرض فوق التطبيقات من الإعدادات اللي هتفتح، وارجع دوس هنا تاني.':'دايرة عايمة بتظهر فوق أي تطبيق. دوس عليها واختار الفرع والجهاز وAnyDesk يفتح على طول.';
}
$('bubbleBtn').onclick=()=>{const st=AndroidApp.bubbleState();AndroidApp.setBubble(st===0||st===2);setTimeout(bubbleUi,400);if(st===0)toast('الأيقونة هتظهر لما تخرج من التطبيق')};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)bubbleUi()});
$('forceUpd').onclick=()=>{toast('بنحدّث…');hardRefresh()};
$('verLine').textContent='نسخة '+APP_V;
try{
  const seen=localStorage.getItem('shabakti_seen');
  if(seen&&seen!==APP_V){$('newV').textContent=APP_V;for(const n of NOTES)$('newList').append(el('li',null,n));setTimeout(()=>$('newSheet').hidden=false,1500)}
  localStorage.setItem('shabakti_seen',APP_V);
}catch(e){}
$('newOk').onclick=()=>$('newSheet').hidden=true;
const SNAP='shabakti_snap';
function maybeSnap(){
  try{
    if(!ready||!items.size)return;
    const old=JSON.parse(localStorage.getItem(SNAP)||'null'),day=Date.now()-864e5;
    if(old&&old.t>day&&old.v===APP_V)return;
    localStorage.setItem(SNAP,JSON.stringify({t:Date.now(),v:APP_V,items:[...items.values()].filter(v=>valid(v))}));
    showSnap();
  }catch(e){}
}
function showSnap(){try{const o=JSON.parse(localStorage.getItem(SNAP)||'null');if(o&&o.items&&o.items.length){$('restoreSnap').hidden=false;$('restoreSnap').textContent='استرجاع النسخة التلقائية ('+new Date(o.t).toLocaleString('ar-EG',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+')'}}catch(e){}}
$('restoreSnap').onclick=async()=>{
  if($('restoreSnap').dataset.sure!=='1'){$('restoreSnap').dataset.sure='1';const o=$('restoreSnap').textContent;$('restoreSnap').textContent='دوس تاني لتأكيد الاسترجاع';setTimeout(()=>{$('restoreSnap').dataset.sure='';$('restoreSnap').textContent=o},4000);return}
  $('restoreSnap').dataset.sure='';
  try{const o=JSON.parse(localStorage.getItem(SNAP));const list=o.items.filter(v=>valid(v)&&typeof v.id==='string'&&/^[a-z0-9_]{1,40}$/i.test(v.id));
    for(const v of list){items.set(v.id,{...v});persist(v.id);await queue.get(v.id)}render();toast('رجّعنا '+list.length+' من النسخة التلقائية')}catch(e){toast('تعذر الاسترجاع')}
  showSnap();
};
showSnap();
const t0=performance.now();
setTimeout(()=>{const sp=$('splash');if(sp&&!sp.hidden&&!sp.querySelector('p')){const p=document.createElement('p');p.textContent='الاتصال بطيء، بنحاول...';sp.append(p)}},7000);
function hideSplash(){const sp=$('splash');if(sp.hidden)return;setTimeout(()=>{sp.classList.add('out');setTimeout(()=>sp.hidden=true,450)},Math.max(0,1000-(performance.now()-t0)))}
let lastGo=null;
function moveInd(){
  const nav=$('nav'),cur=nav.querySelector('[aria-current]'),ind=$('ind');
  if(!cur){ind.hidden=true;nav.style.setProperty('--x','-100px');lastGo=null;return}
  if(nav.hidden||!cur.offsetWidth)return;
  const cx=cur.offsetLeft+cur.offsetWidth/2;
  nav.style.setProperty('--x',cx+'px');const r=nav.getBoundingClientRect();ind.hidden=false;ind.style.transform='translate('+(r.left+cx-27)+'px,'+(r.top-24)+'px)';
  if(lastGo!==cur.dataset.go){
    ind.replaceChildren();const i=document.createElement('i'),sv=cur.querySelector('svg,img').cloneNode(true);sv.removeAttribute('style');i.append(sv);ind.append(i);
    if(lastGo!==null){ind.classList.remove('hop');void ind.offsetWidth;ind.classList.add('hop')}
    else requestAnimationFrame(()=>requestAnimationFrame(()=>nav.classList.add('ready')));
    lastGo=cur.dataset.go;
  }
}
addEventListener('resize',moveInd);
function renderDesks(){
  const grid=$('deskGrid');grid.replaceChildren();grid.classList.remove('stack');grid.classList.toggle('devs',branch!==null);
  $('boxAdd').hidden=branch!==null;$('boxEdit').hidden=branch===null;$('deskAdd').hidden=branch===null;
  $('deskBack').hidden=branch===null&&brand===null;$('deskTitle').textContent=branch!==null?branch:brand!==null?brandInfo(brand).label||brandInfo(brand).id:'AnyDesk';
  const q=$('deskQ').value.trim().toLowerCase().replace(/\s+/g,' '),qd=q.replace(/\s/g,'');
  if(q){
    grid.classList.add('devs');$('boxAdd').hidden=$('boxEdit').hidden=$('deskAdd').hidden=$('deskBack').hidden=true;$('deskTitle').textContent='نتائج البحث';
    const hit=desks().sort(devOrder).filter(d=>[d.name,d.branch,d.ip||''].some(x=>x.toLowerCase().includes(q))||(qd&&d.aid.includes(qd)));
    for(const d of hit){
      const box=el('div','glass mini'),go=btn('',()=>connect(d),'dtile'),pen=btn('✎',()=>openDesk(d.id),'pen');
      go.append(devIcon(d.name),el('h3',null,d.name),el('span','num',d.aid));if(d.ip)go.append(el('span','num muted',d.ip));go.append(el('span','muted',d.branch));
      box.append(go,pen);grid.append(box);
    }
    if(!hit.length)grid.append(empty('مفيش نتيجة.'));
    return;
  }
  if(branch===null&&brand===null){
    const all=branchNames();
    if(!all.length){grid.append(empty('مفيش فروع لسه. دوس «إضافة فرع».'));return}
    grid.classList.add('stack');
    for(const B of [...BRANDS,OTHER]){
      const ns=brandNames(B.id),n=desks().filter(d=>ns.includes(d.branch)).length;
      grid.append(rowCard(B.id,B.label||B.id,ns.length+' فرع',n,'جهاز',()=>{brand=B.id;if(ns.length===1)branch=ns[0];render()}));
    }
    return;
  }
  if(branch===null){
    const names=brandNames(brand);grid.classList.add('stack');
    for(const n of names){
      const c=desks().filter(d=>d.branch===n).length;
      grid.append(rowCard(brand,n,brandInfo(brand).label||brandInfo(brand).id,c,'جهاز',()=>{branch=n;render()}));
    }
    if(!names.length)grid.append(empty('مفيش فروع في العلامة دي. دوس «إضافة فرع».'));
    return;
  }
  const list=desks().filter(d=>d.branch===branch).sort(devOrder);
  for(const d of list){
    const box=el('div','glass mini'),go=btn('',()=>connect(d),'dtile'),pen=btn('✎',()=>openDesk(d.id),'pen');box.setAttribute('style',brandStyle(brandOf(d.branch)));
    pen.setAttribute('aria-label','تعديل '+d.name);
    go.append(devIcon(d.name),el('h3',null,d.name),el('span','num',d.aid));
    if(d.ip)go.append(el('span','num muted',d.ip));
    box.append(go,pen);grid.append(box);
  }
  for(let n=list.length;n<5;n++){const b=btn('+ إضافة جهاز',()=>openDesk(null),'glass dtile muted');grid.append(b)}
}
$('deskQ').oninput=()=>renderDesks();
function openDesk(id){
  const d=id&&items.get(id);deskId=id;$('deskForm').reset();$('dErr').textContent='';
  $('deskFormTitle').textContent=d?'تعديل جهاز':'جهاز جديد';
  $('dBranch').value=d?d.branch:branch||'';$('dName').value=d?d.name:'';$('dAid').value=d?d.aid:'';$('dIp').value=d?d.ip||'':'';
  $('branches').replaceChildren(...branchNames().map(n=>new Option(n)));
  $('dDel').hidden=!d;$('dDel').textContent='مسح الجهاز';$('deskSheet').hidden=false;
}
$('deskBack').onclick=()=>{if(branch!==null){const one=brandNames(brand).length===1;branch=null;if(one)brand=null}else brand=null;render()};
document.querySelector('#nav [data-go=desk]').addEventListener('click',()=>{branch=null;brand=null;$('deskQ').value='';renderDesks()});
let renaming=null,dlNewPlace=false;
function openBox(name){
  renaming=name;$('boxForm').reset();$('boxBrand').replaceChildren(...BRANDS.map(b=>new Option(b.id,b.id)),new Option(OTHER.label,'_'));$('boxBrand').append(new Option('+ علامة جديدة','__new'));$('boxNewBrand').hidden=true;$('boxNewName').value='';$('boxBrand').value=name!==null?brandOf(name):(brand&&brand!=='_'?brand:(BRANDS[0]?BRANDS[0].id:'_'));$('boxErr').textContent='';$('boxTitle').textContent=name===null?'فرع جديد':'تغيير اسم الفرع';
  $('boxName').value=name||'';$('boxDel').hidden=name===null;$('boxDel').textContent='مسح الفرع كامل';$('boxErr').textContent='';$('boxSheet').hidden=false;
}
$('boxAdd').onclick=()=>{if(ready)openBox(null)};
$('boxEdit').onclick=()=>openBox(branch);
$('boxCancel').onclick=()=>$('boxSheet').hidden=true;
$('boxBrand').onchange=()=>{$('boxNewBrand').hidden=$('boxBrand').value!=='__new'};
$('boxForm').onsubmit=e=>{
  e.preventDefault();const name=$('boxName').value.trim(),old=renaming;
  if(!name){$('boxErr').textContent='اكتب اسم المربع.';return}
  if(name!==old&&branchNames().includes(name)){$('boxErr').textContent='في مربع بنفس الاسم.';return}
  $('boxSheet').hidden=true;
  let br=$('boxBrand').value==='_'?'':$('boxBrand').value;
  if(br==='__new'){
    const bn=$('boxNewName').value.trim().slice(0,20);
    if(!bn){$('boxErr').textContent='اكتب اسم العلامة الجديدة.';return}
    const low=bn.toLowerCase();
    const have=[...BRANDS,OTHER].find(b=>b.id.toLowerCase()===low);
    if(have){br=have.id}
    else{
      const c=$('boxNewColor').value;
      uiCfg={...uiCfg,brands:[...(uiCfg.brands||[]),{id:bn,c,g:[c,c],t:isLight(c)?'#1f2937':'#fff',ic:'shop',alias:[],ring:false}]};
      if(col)col.doc('_ui').set({...uiCfg}).catch(()=>toast('الحفظ ما تمّش. اتأكد من النت.'));
      else try{localStorage.setItem(KEY+'_ui',JSON.stringify(uiCfg))}catch(e){}
      applyUi();br=bn;
    }
  }
  if(old===null){const id=newId();put(id,{id,kind:'branch',name,brand:br});brand=br||'_';toast('الفرع اتضاف');return}
  branch=name;brand=br||'_';
  const rec=boxes().find(i=>i.name===old),id=rec?rec.id:newId();
  put(id,{id,kind:'branch',name,brand:br});
  if(name===old){toast('اتحفظ');return}
  for(const d of desks().filter(d=>d.branch===old))put(d.id,{...d,branch:name});
  for(const d of dls().filter(d=>d.branch===old))put(d.id,{...d,branch:name});
  for(const d of exps().filter(d=>d.place===old))put(d.id,{...d,place:name});
  toast('الاسم اتغير');
};
$('boxDel').onclick=()=>{
  const ds=desks().filter(d=>d.branch===renaming),recs=boxes().filter(i=>i.name===renaming);
  if($('boxDel').textContent!=='دوس تاني لتأكيد المسح'){$('boxDel').textContent='دوس تاني لتأكيد المسح';$('boxErr').textContent=ds.length?'هيتمسح الفرع و'+ds.length+' جهاز جواه.':'هيتمسح الفرع.';return}
  $('boxSheet').hidden=true;branch=null;
  const gone=[...recs,...ds,...dls().filter(d=>d.branch===renaming),...exps().filter(d=>d.place===renaming)];for(const i of gone)put(i.id,null);
  render();toast('الفرع اتمسح'+(ds.length?' و'+ds.length+' جهاز':''),()=>{for(const i of gone)put(i.id,i)});
};
$('deskAdd').onclick=()=>{if(ready)openDesk(null)};
$('dCancel').onclick=()=>$('deskSheet').hidden=true;
$('dDel').onclick=()=>{
  if($('dDel').textContent==='مسح الجهاز'){$('dDel').textContent='دوس تاني لتأكيد المسح';return}
  const old=items.get(deskId);$('deskSheet').hidden=true;if(old){put(old.id,null);toast('الجهاز اتمسح',()=>put(old.id,old))}
};
$('deskForm').onsubmit=e=>{
  e.preventDefault();
  const b=$('dBranch').value.trim(),name=$('dName').value.trim(),aid=cleanAid($('dAid').value);
  const err=!b?'اكتب اسم الفرع.':!name?'اكتب اسم الجهاز.':!okAid(aid)?'رقم AnyDesk لازم يكون 9 أو 10 أرقام.':'';
  if(err){$('dErr').textContent=err;return}
  const id=deskId||newId();$('deskSheet').hidden=true;branch=b;
  put(id,{...items.get(id),id,kind:'desk',branch:b,name,aid,ip:latin($('dIp').value.trim())});toast('اتحفظ');
};
{const di=$('deskImport');if(di)di.onclick=()=>{if(!ready)return;$('impForm').reset();$('impErr').textContent='';$('impSheet').hidden=false};}
$('impCancel').onclick=()=>$('impSheet').hidden=true;
$('impForm').onsubmit=async e=>{
  e.preventDefault();
  const rows=$('impText').value.split(/\r?\n/).filter(l=>l.trim()),good=[];
  for(const line of rows){
    let c=line.split(line.includes('\t')?'\t':/[,،;]/).map(x=>x.trim());
    const bd=c.length>=5&&brandByText(c[0]);if(bd)c=c.slice(1);
    const aid=cleanAid(c[2]);
    if(c[0]&&c[1]&&okAid(aid))good.push({kind:'desk',branch:c[0].slice(0,60),name:c[1].slice(0,60),aid,ip:latin(c[3]||'').slice(0,45),_b:bd?bd.id:''});
  }
  if(!good.length){$('impErr').textContent='ملقيتش صفوف صح. اتأكد من ترتيب الأعمدة.';return}
  $('impSheet').hidden=true;
  for(const g of good){
    if(g._b){const rec=boxes().find(r=>r.name===g.branch);if(!rec||rec.brand!==g._b){const rid=rec?rec.id:newId();items.set(rid,{...rec,id:rid,kind:'branch',name:g.branch,brand:g._b});persist(rid);await queue.get(rid)}}
    delete g._b;
    const old=desks().find(d=>d.aid===g.aid&&d.branch===g.branch),id=old?old.id:newId();
    items.set(id,{...old,...g,id});persist(id);await queue.get(id);
  }
  render();const skipped=rows.length-good.length;
  toast('اتضاف '+good.length+' جهاز'+(skipped?'، واتساب '+skipped+' صف':''));
};

function saveLocal(){try{localStorage.setItem(KEY,JSON.stringify([...items.values()]));localStorage.setItem(KEY+'_p',JSON.stringify(profile))}catch(e){toast('المتصفح ده مش بيحفظ البيانات')}}
const queue=new Map();
function persist(id){
  if(!col){saveLocal();return}
  const run=()=>{const it=items.get(id);return it?col.doc(id).set({...it}):col.doc(id).delete()};
  queue.set(id,(queue.get(id)||Promise.resolve()).then(run).catch(()=>toast('الحفظ ما تمّش. اتأكد من النت وعدّل تاني.')));
}
function put(id,v){v?items.set(id,v):items.delete(id);persist(id);render()}

function toast(msg,undo){
  clearTimeout(toastT);undoFn=undo||null;$('toastMsg').textContent=msg;$('undo').hidden=!undo;$('toast').hidden=false;
  toastT=setTimeout(()=>$('toast').hidden=true,undo?6000:3000);
}
$('undo').onclick=()=>{undoFn&&undoFn();$('toast').hidden=true};

function unpay(id){
  const it=items.get(id);if(!it||!it.paid)return;
  const prev=it;put(id,{...it,due:it.paid,paid:''});toast('رجّعنا الميعاد '+fmtDate(prev.paid),()=>put(id,prev));
}
let popId=null;
function pay(id){
  const old=items.get(id);if(!old)return;
  if(locked(old)){unpay(id);return}
  if(old.cycle==='once'){put(id,null);toast('اتدفع واتشال من القائمة',()=>put(id,old));return}
  const due=nextDue(old);popId=id;put(id,{...old,due,paid:old.due});setTimeout(()=>popId=null,900);
  toast('الميعاد الجاي '+fmtDate(due),()=>put(id,old));
}

/* شكل الرئيسية: أسماء المربعات واللوجو وترتيبها ومكان زرار +. بيتحفظ في سجل خاص بالمستخدم */
const UI_KEYS=['dsl','line','bakery','stock'];
const UI_ICONS={
  router:{c:'#2bb3a3',d:'M3 14h18v6H3zM7 17h.01M11 17h.01M12 10v4M8 7a6 6 0 0 1 8 0',t:'جهاز / راوتر'},
  signal:{c:'#a78bfa',d:'M7 3h7l4 4v14H7zM10 12h5v5h-5z',t:'شريحة / 4G'},
  bread:{c:'#ff9d8a',d:'M4 10c0-3 4-5 8-5s8 2 8 5c0 1-1 2-2 2v7H6v-7c-1 0-2-1-2-2z',t:'مخبز'},
  box:{c:'#6b8cff',d:'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',t:'مخزن'},
  shop:{c:'#f59e0b',d:'M4 9l2-5h12l2 5M4 9h16v11H4zM9 20v-6h6v6',t:'محل'},
  phone:{c:'#10b981',d:'M7 3h10v18H7zM11 18h2',t:'موبايل'},
  pc:{c:'#0ea5e9',d:'M3 4h18v12H3zM8 20h8M12 16v4',t:'كمبيوتر'},
  star:{c:'#e11d48',d:'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2-4.5-4.4 6.2-.9z',t:'نجمة'}
};
const UI_DEF={order:[...UI_KEYS],fabLeft:true,brands:null,otherLabel:null,tiles:{dsl:{name:'فروع DSL',logo:'router'},line:{name:'فروع 4G',logo:'signal'},bakery:{name:'مخابز',logo:'bread'},stock:{name:'مخزن IT',logo:'box'}}};
const uiCopy=o=>JSON.parse(JSON.stringify(o));
const HEX=/^#[0-9a-f]{6}$/i;
const sanitizeBrand=b=>{
  if(!b||typeof b!=='object')return null;
  const id=typeof b.id==='string'?b.id.trim().slice(0,20):'';
  if(!id||id==='_')return null;
  const c=HEX.test(b.c)?b.c:'#3b82f6';
  return{id,c,g:Array.isArray(b.g)&&b.g.length===2&&b.g.every(x=>HEX.test(x))?b.g:[c,c],t:HEX.test(b.t)?b.t:'#fff',ic:typeof b.ic==='string'&&ICONS[b.ic]?b.ic:'shop',alias:Array.isArray(b.alias)?b.alias.filter(x=>typeof x==='string').slice(0,5):[],ring:!!b.ring};
};
const readUi=d=>{
  const o=uiCopy(UI_DEF);if(!d||typeof d!=='object')return o;
  if(Array.isArray(d.brands))o.brands=d.brands.map(sanitizeBrand).filter(Boolean).slice(0,30);
  if(typeof d.otherLabel==='string'&&d.otherLabel.trim())o.otherLabel=d.otherLabel.trim().slice(0,20);
  if(Array.isArray(d.order)&&d.order.length===UI_KEYS.length&&UI_KEYS.every(k=>d.order.includes(k)))o.order=d.order;
  o.fabLeft=d.fabLeft!==false;
  for(const k of UI_KEYS){
    const t=d.tiles&&d.tiles[k];if(!t||typeof t!=='object')continue;
    if(typeof t.name==='string'&&t.name.trim())o.tiles[k].name=t.name.trim().slice(0,20);
    o.tiles[k].hidden=t.hidden===true;
    if(typeof t.img==='string'&&t.img.startsWith('data:image/jpeg')&&t.img.length<200000)o.tiles[k].img=t.img;
    if(t.logo==='img'&&o.tiles[k].img)o.tiles[k].logo='img';
    else if(typeof t.logo==='string'&&UI_ICONS[t.logo])o.tiles[k].logo=t.logo;
  }
  return o;
};
let uiCfg=uiCopy(UI_DEF),uiDraft=null,uiDirty=false,uiSig='';
const UI_COLORS=[['أحمر','#dc2626'],['برتقالي','#f97316'],['أصفر','#f5b800'],['أخضر','#16a34a'],['أزرق','#2563eb'],['بنفسجي','#7c3aed'],['بني','#8a4b1f'],['رمادي','#64748b']];
const isLight=hex=>{const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return(0.299*r+0.587*g+0.114*b)/255>0.6};
function tileIcon(k,t){
  const i=document.createElement('i');
  if(t.logo==='img'&&t.img){const im=el('img');im.alt='';im.src=t.img;i.append(im);return i}
  const ic=UI_ICONS[t.logo]||UI_ICONS[UI_DEF.tiles[k].logo];
  i.style.background=ic.c;
  const s=document.createElementNS(SVGNS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
  const p=document.createElementNS(SVGNS,'path');p.setAttribute('d',ic.d);s.append(p);i.append(s);return i;
}
/* حسابات قديمة: العلامات بتتقرا من الفروع اللي المستخدم سجّلها أصلًا، من غير أسماء ثابتة في الكود */
function brandsFromBranches(){
  const ids=[...new Set([...items.values()].filter(i=>i.kind==='branch'&&typeof i.brand==='string'&&i.brand&&i.brand!=='_').map(i=>i.brand))].slice(0,30);
  return ids.map((id,k)=>{
    const orig=LEGACY_BRANDS.find(b=>b.id===id);if(orig)return{...orig,g:[...orig.g],alias:[],ring:!!orig.ring};
    const c=UI_COLORS[k%UI_COLORS.length][1];return{id,c,g:[c,c],t:isLight(c)?'#1f2937':'#fff',ic:'shop',alias:[],ring:false};
  });
}
/* قوايم الأماكن في فورم الخط والنقل: بتعرض بس المربعات اللي المستخدم فعّلها بأسمائه */
function fillPlaceSelect(id){
  const s=$(id);if(!s)return;
  const cur=s.value,busy=id==='moveTo'?moving!=null:editing!=null;
  s.replaceChildren();
  for(const k of uiCfg.order){const t=uiCfg.tiles[k];if(t.hidden&&!(busy&&k===cur))continue;s.append(new Option(t.name,k))}
  if(busy&&cur&&![...s.options].some(o=>o.value===cur))s.append(new Option(cur,cur));
  if(cur&&[...s.options].some(o=>o.value===cur))s.value=cur;
}
function applyUi(){
  /* المستخدم القديم (عنده فروع) بياخد علاماته الأصلية. المستخدم الجديد بيبدأ بقايمة فاضية */
  if(uiCfg.brands===null&&ready){
    const legacy=items.size>0;
    uiCfg.brands=legacy?brandsFromBranches():[];
    uiCfg.otherLabel=uiCfg.otherLabel||(legacy?'BAKERY / PREP':'أخرى');
  }
  BRANDS=uiCfg.brands||[];
  OTHER.label=uiCfg.otherLabel||'أخرى';
  const grid=document.querySelector('#v_home .totals');
  if(grid){
    for(const k of uiCfg.order){const b=grid.querySelector('[data-t="'+k+'"]');if(b)grid.append(b)}
    for(const k of UI_KEYS){
      const b=grid.querySelector('[data-t="'+k+'"]');if(!b)continue;
      b.querySelector('i').replaceWith(tileIcon(k,uiCfg.tiles[k]));
      b.querySelector('span').textContent=uiCfg.tiles[k].name;
      b.hidden=!!uiCfg.tiles[k].hidden;
    }
  }
  const tabs=$('tabs');
  if(tabs)for(const k of uiCfg.order){const b=tabs.querySelector('[data-f="'+k+'"]');if(b){tabs.append(b);b.textContent=uiCfg.tiles[k].name;b.hidden=!!uiCfg.tiles[k].hidden}}
  if(uiCfg.tiles[filter]&&uiCfg.tiles[filter].hidden)filter='all';
  $('add').classList.toggle('fabL',uiCfg.fabLeft);
  fillPlaceSelect('kind');fillPlaceSelect('moveTo');
  const sig=JSON.stringify(uiCfg);
  if(!uiDirty&&sig!==uiSig){uiSig=sig;uiDraft=uiCopy(uiCfg);buildUiEditor()}
}
function uiTouch(){uiDirty=true}
function squareImg(file,size,cb){
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
    const c=el('canvas');c.width=c.height=size;
    const side=Math.min(img.width,img.height);
    c.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,size,size);
    URL.revokeObjectURL(url);cb(c.toDataURL('image/jpeg',.85));
  };
  img.onerror=()=>{URL.revokeObjectURL(url);cb('')};
  img.src=url;
}
function swapUi(a,b){const o=uiDraft.order;if(b<0||b>=o.length)return;[o[a],o[b]]=[o[b],o[a]];uiTouch();buildUiEditor()}
function buildUiEditor(){
  const box=$('uiTiles');if(!box||!uiDraft)return;
  box.replaceChildren();
  uiDraft.order.forEach((k,idx)=>{
    const t=uiDraft.tiles[k];
    const row=el('div','uirow'),head=el('div','uihead'),logoRow=el('div','uilogo');
    const name=document.createElement('input');
    name.className='uiname';name.maxLength=20;name.value=t.name;name.setAttribute('aria-label','اسم المربع '+(idx+1));
    name.oninput=()=>{t.name=name.value;uiTouch()};
    const up=btn('▲',()=>swapUi(idx,idx-1),'uiup'),down=btn('▼',()=>swapUi(idx,idx+1),'uidown');
    up.disabled=idx===0;down.disabled=idx===uiDraft.order.length-1;
    up.setAttribute('aria-label','حرّك لفوق');down.setAttribute('aria-label','حرّك لتحت');
    head.append(el('b',null,String(idx+1)),name,up,down);
    const sel=document.createElement('select');sel.setAttribute('aria-label','اللوجو');
    for(const [v,ic] of Object.entries(UI_ICONS))sel.append(new Option(ic.t,v));
    if(t.img)sel.append(new Option('صورة مرفوعة','img'));
    sel.value=t.logo;
    const show=document.createElement('input');show.type='checkbox';show.checked=!t.hidden;
    const showLbl=el('label','uishow');showLbl.append(show,' يظهر في الرئيسية');
    show.onchange=()=>{t.hidden=!show.checked;uiTouch()};
    sel.onchange=()=>{t.logo=sel.value;uiTouch();buildUiEditor()};
    const pick=btn('ارفع صورة',()=>file.click(),'link uipick');
    const file=document.createElement('input');file.type='file';file.accept='image/*';file.hidden=true;
    file.onchange=()=>{
      const f=file.files[0];file.value='';if(!f)return;
      squareImg(f,128,d=>{
        if(!d){toast('مقدرناش نفتح الصورة. جرّب صورة تانية.');return}
        t.img=d;t.logo='img';uiTouch();buildUiEditor();
      });
    };
    logoRow.append(sel,pick,file,showLbl);
    row.append(head,logoRow);box.append(row);
  });
  $('fabLeft').checked=uiDraft.fabLeft;
  const bb=$('uiBrands');if(bb){
    bb.replaceChildren();
    (uiDraft.brands||[]).forEach((b,idx)=>{
      const row=el('div','uibrand');
      const dot=el('i','uidot');dot.style.background=b.c;
      const sel=document.createElement('select');sel.setAttribute('aria-label','لون '+b.id);
      for(const[n,hex]of UI_COLORS)sel.append(new Option(n,hex));
      if(!UI_COLORS.some(x=>x[1]===b.c))sel.append(new Option(b.id,b.c));
      sel.value=b.c;
      sel.onchange=()=>{b.c=sel.value;b.g=[b.c,b.c];b.t=isLight(b.c)?'#1f2937':'#fff';uiTouch();buildUiEditor()};
      const del=btn('احذف',()=>{uiDraft.brands.splice(idx,1);uiTouch();buildUiEditor()},'link uidel');
      row.append(dot,el('span','uibname',b.id),sel,del);bb.append(row);
    });
    $('uiOther').value=uiDraft.otherLabel||'';
  }
}
$('fabLeft').onchange=()=>{uiDraft.fabLeft=$('fabLeft').checked;uiTouch()};
for(const[n,hex]of UI_COLORS)$('uiBrandColor').append(new Option(n,hex));
for(const[n,hex]of UI_COLORS)$('boxNewColor').append(new Option(n,hex));
$('uiOther').oninput=()=>{uiDraft.otherLabel=$('uiOther').value;uiTouch()};
$('uiBrandAdd').onclick=()=>{
  const name=$('uiBrandName').value.trim().slice(0,20);
  if(!name){toast('اكتب اسم العلامة الأول');return}
  const low=name.toLowerCase();
  if(name==='_'||(uiDraft.brands||[]).some(b=>b.id.toLowerCase()===low)){toast('العلامة دي موجودة بالفعل');return}
  const c=$('uiBrandColor').value;
  uiDraft.brands=[...(uiDraft.brands||[]),{id:name,c,g:[c,c],t:isLight(c)?'#1f2937':'#fff',ic:'shop',alias:[],ring:false}];
  $('uiBrandName').value='';uiTouch();buildUiEditor();
};
$('uiSave').onclick=()=>{
  const before=(uiCfg.brands||[]).map(b=>b.id);
  const next=readUi(uiDraft);
  const keep=new Set((next.brands||[]).map(b=>b.id));
  const gone=before.filter(id=>!keep.has(id));
  uiCfg=next;uiDirty=false;
  for(const it of [...items.values()])if(it.kind==='branch'&&gone.includes(it.brand))put(it.id,{...it,brand:''});
  if(col)col.doc('_ui').set({...uiCfg}).catch(()=>toast('الحفظ ما تمّش. اتأكد من النت.'));
  else try{localStorage.setItem(KEY+'_ui',JSON.stringify(uiCfg))}catch(e){}
  applyUi();toast('شكل الرئيسية اتحفظ');
};
$('uiReset').onclick=()=>{uiDraft={...uiCopy(UI_DEF),brands:uiDraft.brands,otherLabel:uiDraft.otherLabel};uiTouch();buildUiEditor();toast('رجّعته للأصل. دوس حفظ عشان يتثبّت')};

function setProfile(p){
  profile=p;
  if(col)col.doc('_profile').set({...p}).catch(()=>toast('الحفظ ما تمّش. اتأكد من النت.'));else saveLocal();
  render();
}
const readProfile=p=>({name:p.name,out:!!p.out,bg:['blue','pink','green'].includes(p.bg)?p.bg:'',photo:typeof p.photo==='string'&&p.photo.startsWith('data:image/jpeg')?p.photo:''});
$('saveName').onclick=()=>{
  $('edit').open=false;
  const n=$('newName').value.trim();
  if(!n){toast('اكتب الاسم الأول');return}
  setProfile({...profile,name:n});toast('الاسم اتغير');
};
$('pickPhoto').onclick=()=>$('photo').click();
/* المصاريف */
const STORE='المخزن',BOXIC='<path d="M21 8 12 3 3 8v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8"/>';
let expPlace=null,expMonth=ymd(today()).slice(0,7);
const exps=()=>[...items.values()].filter(i=>i.kind==='exp');
/* أماكن المصاريف اللي المستخدم سجّلها بنفسه */
const userPlaces=()=>[...items.values()].filter(i=>i.kind==='place').sort((a,b)=>a.name.localeCompare(b.name,'ar'));
const allPlaceNames=()=>[...new Set([STORE,...branchNames(),...userPlaces().map(p=>p.name)])];
const fmtMoney=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
const expMonthLabel=()=>{const[y,m]=expMonth.split('-').map(Number);return new Intl.DateTimeFormat('ar-EG-u-nu-latn',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,1)))};
const PLACE_ICON_LABELS={flame:'نار',crown:'تاج',hat:'قبعة',leg:'فرخة',shop:'محل',pot:'قدر',home:'بيت',truck:'عربية',wrench:'ورشة',box:'مخزن'};
const placeLook=n=>{
  if(n===STORE)return{style:'--c1:#64748b;--c2:#334155;--bt:#fff;--tc:#fff',ic:BOXIC};
  const up=userPlaces().find(p=>p.name===n);
  if(up&&HEX.test(up.c||'')&&ICONS[up.ic])return{style:`--c1:${up.c};--c2:${up.c};--bt:#fff;--tc:${isLight(up.c)?'#1f2937':'#fff'}`,ic:ICONS[up.ic]};
  const bid=brandOf(n),B=brandInfo(bid);
  return{style:brandStyle(bid)+';--tc:'+B.t,ic:ICONS[B.ic]};
};
const expIn=(list,m)=>list.filter(i=>String(i.date||'').startsWith(m));
function renderExp(){
  if(view!=='exp')return;
  const all=exps(),cur=ymd(today()).slice(0,7),inM=expIn(all,expMonth);
  if(expPlace!==null&&!allPlaceNames().includes(expPlace)&&!all.some(i=>i.place===expPlace))expPlace=null;
  $('expMonthLbl').textContent=expMonthLabel();$('expNext').disabled=expMonth>=cur;
  $('expBack').hidden=expPlace===null;
  $('placeEdit').hidden=!(expPlace!==null&&userPlaces().some(p=>p.name===expPlace));
  $('expTitle').textContent=expPlace===null?'المصاريف':expPlace;
  const scope=expPlace===null?inM:inM.filter(i=>i.place===expPlace);
  const tot=scope.reduce((a,i)=>a+(+i.amount||0),0);
  $('expTotal').replaceChildren(document.createTextNode(fmtMoney(tot)),el('span',null,'ج.م'));
  $('expTotLbl').textContent=expPlace===null?'إجمالي المصاريف':'مصاريف الفرع';
  $('expCust').hidden=expPlace!==null;
  if(expPlace===null){
    const c=custOf(expMonth);
    $('custAmt').textContent=c===null?'حدّد':fmtMoney(c);
    $('custSpent').textContent=fmtMoney(tot);
    const lf=$('custLeft');lf.className=c===null?'':c-tot>=0?'ok':'neg';lf.textContent=c===null?'—':fmtMoney(c-tot);
  }
  $('expWhere').hidden=expPlace!==null;$('expGrid').hidden=expPlace!==null;$('expListTitle').hidden=false;
  const rows=$('expRows'),grid=$('expGrid');rows.replaceChildren();grid.replaceChildren();
  if(expPlace===null){
    $('expListTitle').textContent='كل المصاريف';
    /* روحت فين: آخر أماكن استخدمتها */
    const strip=$('expStrip');strip.replaceChildren();
    const add=btn('',()=>openPlace(),'pl add');add.append(el('span','c','+'),el('span','n','مكان جديد'));add.setAttribute('aria-label','إضافة مكان جديد');strip.append(add);
    const recent=[],seen=new Set();
    for(const i of [...all].sort((a,b)=>String(b.date).localeCompare(String(a.date)))){if(!seen.has(i.place)){seen.add(i.place);recent.push(i.place)}}
    for(const n of recent.slice(0,7)){
      const l=placeLook(n),b=btn('',()=>openExp(n),'pl');b.setAttribute('style',l.style);
      const c=el('span','c');c.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+l.ic+'</svg>';b.append(c,el('span','n',n));strip.append(b);
    }
    /* مربعات الفروع */
    const places=allPlaceNames().map(n=>{const t=inM.filter(i=>i.place===n);return{n,t,sum:t.reduce((a,i)=>a+(+i.amount||0),0),last:t.reduce((m,i)=>String(i.date)>m?String(i.date):m,'')}});
    places.sort((a,b)=>(b.t.length>0)-(a.t.length>0)||b.last.localeCompare(a.last)||(a.n===STORE?-1:b.n===STORE?1:0)||brandRank(a.n)-brandRank(b.n)||a.n.localeCompare(b.n,'ar'));
    for(const r of places){
      const l=placeLook(r.n),b=btn('',()=>{expPlace=r.n;render();scrollTo(0,0)},'sq'+(r.t.length?'':' zero'));b.setAttribute('style',l.style);
      const ic=el('span','ic');ic.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+l.ic+'</svg>';
      const am=el('span','am');if(r.t.length){am.append(document.createTextNode(fmtMoney(r.sum)),el('small',null,'ج.م'))}else am.textContent='—';
      b.append(ic,el('h4',null,r.n),el('span','dt',r.last?fmtDate(r.last):'مفيش مصاريف'),am);grid.append(b);
    }
  }else{
    $('expListTitle').textContent='مصاريف '+expMonthLabel();
    const list=scope.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
    if(!list.length)rows.append(empty('مفيش مصاريف للفرع ده في الشهر ده. دوس «+ مصروف».'));
    for(const i of list){
      const a=el('article','item glass exr'),row=el('div','row'),tx=el('div','grow');
      tx.append(el('h3',null,i.note||'مصروف'),el('p','muted',fmtDate(i.date)));
      const x=btn('×',()=>{put(i.id,null);toast('اتمسح',()=>put(i.id,i))},'dlx');x.setAttribute('aria-label','مسح المصروف');
      const ed=btn('✎',()=>openExp(i.place,i.id),'pen');ed.setAttribute('aria-label','تعديل المصروف');
      row.append(tx,el('span','amt',fmtMoney(i.amount)+' ج.م'),ed,x);a.append(row);rows.append(a);
    }
  }
}
const custId=m=>'cust'+m.replace('-','');
const custRec=m=>{const r=items.get(custId(m));return r&&r.kind==='cust'?r:null};
/* العهدة الفعلية = المبلغ اللي استلمته + الباقي المرحّل من الشهر اللي قبله (مرة واحدة) */
const custOf=m=>{const r=custRec(m);if(!r)return null;const base=isFinite(+r.amount)?+r.amount:0;return base+(+r.carry||0)};
const prevM=m=>{const[y,mo]=m.split('-').map(Number);const d=new Date(y,mo-2,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const monthLeft=m=>{const c=custOf(m);if(c===null)return null;return c-exps().filter(i=>String(i.date||'').startsWith(m)).reduce((a,i)=>a+(+i.amount||0),0)};
let expEditId=null,placeEditId=null,dlEditId=null;
function openExp(pre,editId){
  expEditId=editId||null;const cur=editId?items.get(editId):null;
  $('expSheet').querySelector('h2').textContent=cur?'تعديل مصروف':'إضافة مصروف';
  const sel=$('expPlaceSel');sel.replaceChildren(new Option(STORE,STORE));
  for(const B of [...BRANDS,OTHER]){const ns=brandNames(B.id);if(!ns.length)continue;const g=document.createElement('optgroup');g.label=B.id==='_'?OTHER.label:B.id;for(const n of ns)g.append(new Option(n,n));sel.append(g)}
  const mine=userPlaces().map(p=>p.name).filter(n=>!sel.querySelector('option[value="'+CSS.escape(n)+'"]'));
  if(mine.length){const g=document.createElement('optgroup');g.label='أماكني';for(const n of mine)g.append(new Option(n,n));sel.append(g)}
  if(cur&&cur.place&&![...sel.options].some(o=>o.value===cur.place))sel.append(new Option(cur.place,cur.place));
  sel.value=cur?cur.place:(pre||STORE);
  $('expAmt').value=cur?cur.amount:'';$('expNote').value=cur?(cur.note||''):'';$('expErr').textContent='';
  $('expDate').value=cur?cur.date:(expMonth===ymd(today()).slice(0,7)?ymd(today()):expMonth+'-01');
  $('expSheet').hidden=false;setTimeout(()=>$('expAmt').focus(),80);
}
$('expAddW').onclick=()=>{if(ready)openExp(expPlace)};
function openPlace(editId){
  placeEditId=editId||null;const cur=editId?items.get(editId):null;
  $('placeSheet').querySelector('h2').textContent=cur?'تعديل المكان':'مكان جديد';
  const grid=$('placeIconGrid');grid.replaceChildren();
  const pickIcon=k=>{$('placeIcon').value=k;for(const x of grid.children){const on=x.dataset.k===k;x.setAttribute('aria-checked',String(on));x.classList.toggle('on',on)}};
  for(const k of Object.keys(ICONS)){
    const bt=document.createElement('button');bt.type='button';bt.className='ipick';bt.dataset.k=k;bt.setAttribute('role','radio');bt.setAttribute('aria-label',PLACE_ICON_LABELS[k]||k);bt.title=PLACE_ICON_LABELS[k]||k;
    bt.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[k]+'</svg>';
    bt.onclick=()=>pickIcon(k);grid.append(bt);
  }
  pickIcon(cur&&ICONS[cur.ic]?cur.ic:'shop');
  $('placeColor').replaceChildren(...UI_COLORS.map(([n,hex])=>new Option(n,hex)));
  $('placeColor').value=cur&&HEX.test(cur.c||'')?cur.c:UI_COLORS[0][1];
  $('placeInp').value=cur?cur.name:'';$('placeErr').textContent='';$('placeSheet').hidden=false;setTimeout(()=>$('placeInp').focus(),80);
}
$('placeCancel').onclick=()=>{$('placeSheet').hidden=true;dlNewPlace=false};
$('placeEdit').onclick=()=>{const p=userPlaces().find(x=>x.name===expPlace);if(p)openPlace(p.id)};
$('placeForm').onsubmit=e=>{
  e.preventDefault();
  const name=$('placeInp').value.trim().slice(0,30);
  if(!name){$('placeErr').textContent='اكتب اسم المكان.';return}
  const low=name.toLowerCase();
  const others=allPlaceNames().filter(n=>!(placeEditId&&items.get(placeEditId)&&n===items.get(placeEditId).name));
  if(others.some(n=>n.toLowerCase()===low)){$('placeErr').textContent='المكان ده موجود بالفعل.';return}
  const ic=$('placeIcon').value,c=$('placeColor').value;
  if(placeEditId){
    const old=items.get(placeEditId);placeEditId=null;
    if(old&&old.name===name){put(old.id,{...old,ic,c});$('placeSheet').hidden=true;toast('اتحفظ المكان');return}
    if(old&&old.name!==name){
      /* نحدّث المكان وكل مصاريفه في خطوة واحدة عشان الشاشة ما تفقدش المكان وإحنا بنحفظ */
      const affected=exps().filter(x=>x.place===old.name);
      if(expPlace===old.name)expPlace=name;
      items.set(old.id,{...old,name,ic,c});persist(old.id);
      for(const x of affected){items.set(x.id,{...x,place:name});persist(x.id)}
      render();
    }
    $('placeSheet').hidden=true;toast('اتعدّل اسم المكان');return;
  }
  const id=newId();put(id,{id,kind:'place',name,ic,c});$('placeSheet').hidden=true;
  if(dlNewPlace){dlNewPlace=false;dlBranch=name;dlBrand=null;render();scrollTo(0,0);toast('اتضاف المكان: '+name+'. دوس «إضافة تحميل» عشان تضيف التحميلات');return}
  toast('اتضاف المكان: '+name+'. تقدر تسجل فيه مصروف دلوقتي');
};
$('custEdit').onclick=()=>{if(!ready)return;const r=custRec(expMonth);$('custH').textContent='عهدة '+expMonthLabel();$('custInp').value=r&&isFinite(+r.amount)?+r.amount:'';$('custErr').textContent='';
  const pl=monthLeft(prevM(expMonth)),carried=r&&r.carry!==undefined;
  $('custCarry').hidden=!(pl!==null&&pl>0&&!carried);
  $('custCarry').dataset.amt=pl>0?String(pl):'';
  $('custCarryTxt').textContent=carried?'اترحّل على الشهر ده: '+fmtMoney(+r.carry)+' ج.م من الشهر اللي فات':'';
  $('custSheet').hidden=false;setTimeout(()=>$('custInp').focus(),80)};
$('custCarry').onclick=()=>{const amt=+$('custCarry').dataset.amt||0,id=custId(expMonth),r=custRec(expMonth);if(!amt)return;put(id,{...(r||{}),id,kind:'cust',month:expMonth,amount:r&&isFinite(+r.amount)?+r.amount:0,carry:amt});$('custSheet').hidden=true;render();toast('اترحّل '+fmtMoney(amt)+' ج.م من الشهر اللي فات')};
$('custCancel').onclick=()=>$('custSheet').hidden=true;
$('custForm').onsubmit=e=>{
  e.preventDefault();const raw=String($('custInp').value).trim().replace(',','.'),id=custId(expMonth);
  if(raw===''){const r=custRec(expMonth);if(r&&r.carry){put(id,{...r,amount:0})}else if(items.has(id))put(id,null);$('custSheet').hidden=true;render();return}
  const a=parseFloat(raw);if(!(a>=0)){$('custErr').textContent='اكتب مبلغ صح.';return}
  const r=custRec(expMonth);put(id,{...(r||{}),id,kind:'cust',month:expMonth,amount:a});$('custSheet').hidden=true;render();toast('اتحفظت العهدة '+fmtMoney(a)+' ج.م');
};
$('expCancel').onclick=()=>$('expSheet').hidden=true;
$('expBack').onclick=()=>{expPlace=null;render();scrollTo(0,0)};
$('expPrev').onclick=()=>{const[y,m]=expMonth.split('-').map(Number);const d=new Date(Date.UTC(y,m-2,1));expMonth=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1);render()};
$('expNext').onclick=()=>{const[y,m]=expMonth.split('-').map(Number);const d=new Date(Date.UTC(y,m,1));const k=d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1);if(k<=ymd(today()).slice(0,7)){expMonth=k;render()}};
$('expChips').onclick=e=>{const b=e.target.closest('button');if(b)$('expNote').value=b.textContent};
$('expForm').onsubmit=e=>{
  e.preventDefault();
  const amount=parseFloat(String($('expAmt').value).replace(',','.')),place=$('expPlaceSel').value,date=$('expDate').value;
  if(!(amount>0)){$('expErr').textContent='اكتب المبلغ.';return}
  if(!date){$('expErr').textContent='اختار التاريخ.';return}
  if(expEditId){
    const old=items.get(expEditId);expEditId=null;
    if(old){put(old.id,{...old,place,amount,note:$('expNote').value.trim(),date});$('expSheet').hidden=true;expMonth=date.slice(0,7);render();toast('اتعدّل المصروف',()=>put(old.id,old));return}
  }
  const id=newId(),rec={id,kind:'exp',place,amount,note:$('expNote').value.trim(),date};
  items.set(id,rec);persist(id);$('expSheet').hidden=true;
  expMonth=date.slice(0,7);render();toast('اتسجّل '+fmtMoney(amount)+' ج.م · '+place,()=>put(id,null));
};
$('expCopy').onclick=async()=>{
  const inM=expIn(exps(),expMonth),scope=expPlace===null?inM:inM.filter(i=>i.place===expPlace);
  if(!scope.length){toast('مفيش مصاريف تتنسخ');return}
  const tot=scope.reduce((a,i)=>a+(+i.amount||0),0);let t='';
  if(expPlace===null){
    const by={};for(const i of scope)by[i.place]=(by[i.place]||0)+(+i.amount||0);
    const cu=custOf(expMonth);t='مصاريف '+expMonthLabel()+'\nالإجمالي: '+fmtMoney(tot)+' ج.م'+(cu===null?'':'\nالعهدة: '+fmtMoney(cu)+' ج.م\nالباقي: '+fmtMoney(cu-tot)+' ج.م')+'\n\n'+Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([n,v])=>'- '+n+': '+fmtMoney(v)).join('\n');
  }else{
    t='مصاريف '+expPlace+' · '+expMonthLabel()+'\nالإجمالي: '+fmtMoney(tot)+' ج.م\n\n'+scope.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(i=>'- '+fmtDate(i.date)+' · '+(i.note||'مصروف')+': '+fmtMoney(i.amount)).join('\n');
  }
  try{await navigator.clipboard.writeText(t);toast('اتنسخ التقرير ✓')}catch(e){toast('مقدرتش أنسخ. جرّب تاني.')}
};
/* زرار الرجوع بتاع الموبايل: يرجع خطوة جوه التطبيق بدل ما يقفله */
let lastK=null,popping=false;
const navSnap=()=>({view,brand,branch,dlBranch,dlBrand,expPlace,cmdCat,cmdItem});
function syncHist(){
  const sn=navSnap(),k=JSON.stringify(sn);
  if(lastK===null){window.history.replaceState(sn,'');lastK=k;return}
  if(k!==lastK&&!popping)window.history.pushState(sn,'');
  lastK=k;
}
addEventListener('popstate',e=>{
  const open=[...document.querySelectorAll('.sheet')].filter(x=>!x.hidden);
  if(open.length){for(const x of open)x.hidden=true;detailId=null;window.history.pushState(navSnap(),'');return}
  const st=e.state;if(!st)return;
  popping=true;view=st.view||'home';brand=st.brand??null;branch=st.branch??null;dlBranch=st.dlBranch??null;dlBrand=st.dlBrand??null;expPlace=st.expPlace??null;cmdCat=st.cmdCat??null;cmdItem=st.cmdItem??null;lastK=JSON.stringify(navSnap());
  render();scrollTo(0,0);popping=false;
});
/* الأوامر: 3 أقسام (CMD / PowerShell / Group Policy) */
let cmdEdit=null;
const SVGNS='http://www.w3.org/2000/svg';
function cmdIcon(k,cls){const s=document.createElementNS(SVGNS,'svg');s.setAttribute('viewBox','0 0 24 24');if(cls)s.setAttribute('class',cls);const p=document.createElementNS(SVGNS,'path');p.setAttribute('d',CMD_IC[k]||CMD_IC.term);s.append(p);return s}
const cmdClean=v=>String(v||'').replace(/[&|;<>^"`%\r\n]/g,'').trim();
const cmdBuild=(it,v)=>it.p?it.c.replace('{}',cmdClean(v)||it.p.def):it.c;
async function copyCmd(t){try{await navigator.clipboard.writeText(t);toast('اتنسخ ✓ ألصقه في الجهاز')}catch(e){toast('مقدرتش أنسخ. جرّب تاني.')}}
const cmdGo=(c,i)=>{cmdCat=c;cmdItem=i;render();scrollTo(0,0)};
function renderCmds(){
  const cat=CMD_CATS.find(x=>x.id===cmdCat),it=cmdItem&&CMDS.find(x=>x.id===cmdItem);
  $('cmdHome').hidden=!!cat;$('cmdCat').hidden=!cat||!!it;$('cmdDet').hidden=!it;
  if(!cat){
    $('cmdCats').replaceChildren(...CMD_CATS.map(c=>{
      const n=c.id==='links'?linkItems().length:CMDS.filter(x=>x.cat===c.id).length+[...items.values()].filter(x=>x.kind==='cmd'&&(x.cat||'cmd')===c.id).length;
      const b=el('button','ccard');b.type='button';b.style.background=c.g;b.onclick=()=>{$('cmdQ').value='';cmdGo(c.id,null)};
      const ic=el('span','cic');ic.append(cmdIcon(c.ic));const tx=el('span','ctx');tx.append(el('strong','',c.t),el('small','',c.s));
      b.append(ic,tx,el('span','cnum',n+(c.id==='links'?' لينك':' أمر')));return b}));
    return;
  }
  if(it){renderCmdDet(cat,it);return}
  if(cat.id==='links'){renderLinks(cat);return}
  const CG=$('cmdGrid');if(CG.dataset.cls===undefined)CG.dataset.cls=CG.className;CG.className=CG.dataset.cls;
  $('cmdCatT').textContent=cat.t;$('cmdCatS').textContent=cat.s;
  const q=$('cmdQ').value.trim().toLowerCase(),ok=(n,t)=>!q||n.toLowerCase().includes(q)||t.toLowerCase().includes(q);
  const mine=[...items.values()].filter(i=>i.kind==='cmd'&&(i.cat||'cmd')===cat.id&&ok(i.name,i.cmd)).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  $('cmdMineBox').hidden=!mine.length;
  $('cmdMine').replaceChildren(...mine.map(i=>{const c=el('div','item glass');c.append(el('strong','',i.name),el('div','cmdcode',i.cmd));const r=el('div','cmdrow');r.append(btn('نسخ',()=>copyCmd(i.cmd),'primary'),btn('تعديل',()=>openCmd(i.id)));c.append(r);return c}));
  const std=CMDS.filter(x=>x.cat===cat.id&&ok(x.t,x.c+' '+(x.d||''))),nodes=[];let lastG=null;
  for(const x of std){
    if(x.g!==lastG){nodes.push(el('h3','cgh',x.g));lastG=x.g}
    const c=el('button','cc');c.type='button';c.onclick=()=>cmdGo(cat.id,x.id);
    const ic=el('span','cci');ic.append(cmdIcon(x.ic));c.append(ic,el('strong','',x.t),el('code','',x.c.replace(/ ?\{\}/,'').split(' ')[0]),el('span','ccb','فتح'));nodes.push(c);
  }
  $('cmdGrid').replaceChildren(...(nodes.length?nodes:[empty('مفيش أوامر بالاسم ده.')]));
}
const linkItems=()=>[...items.values()].filter(i=>i.kind==='link').sort((a,b)=>a.name.localeCompare(b.name,'ar'));
function renderLinks(cat){
  $('cmdCatT').textContent=cat.t;$('cmdCatS').textContent=cat.s;
  $('cmdMineBox').hidden=true;
  const q=$('cmdQ').value.trim().toLowerCase();
  const list=linkItems().filter(i=>!q||i.name.toLowerCase().includes(q)||i.url.toLowerCase().includes(q));
  const CG=$('cmdGrid');CG.className='list';
  if(!list.length){CG.replaceChildren(empty(q?'مفيش لينكات بالاسم ده.':'مفيش لينكات لسه. دوس «+ لينك» وضيف اللينكات بتاعتك.'));return}
  CG.replaceChildren(...list.map(i=>{
    const c=el('div','item glass');c.append(el('strong','',i.name),el('div','cmdcode',i.url));
    const r=el('div','cmdrow');const go=el('a','btn primary');go.href=i.url;go.target='_blank';go.rel='noopener noreferrer';go.textContent='فتح';
    r.append(go,btn('نسخ',()=>copyCmd(i.url)),btn('تعديل',()=>openLink(i.id)));c.append(r);return c;
  }));
}
let linkEdit=null;
function openLink(id){
  linkEdit=id||null;const it=id&&items.get(id);
  $('linkTitle').textContent=it?'تعديل لينك':'لينك جديد';$('linkName').value=it?it.name:'';$('linkUrl').value=it?it.url:'';
  $('linkErr').textContent='';$('linkDel').hidden=!it;$('linkSheet').hidden=false;
}
$('linkCancel').onclick=()=>$('linkSheet').hidden=true;
$('linkDel').onclick=()=>{const it=items.get(linkEdit);if(it){put(it.id,null);$('linkSheet').hidden=true;linkEdit=null;toast('اتمسح اللينك',()=>put(it.id,it))}};
$('linkForm').onsubmit=e=>{
  e.preventDefault();
  const name=$('linkName').value.trim().slice(0,40);let url=$('linkUrl').value.trim();
  if(!name){$('linkErr').textContent='اكتب اسم اللينك.';return}
  if(!/^https?:\/\//i.test(url))url='https://'+url;
  let u=null;try{u=new URL(url)}catch(_){u=null}
  if(!u||!/^https?:$/.test(u.protocol)){$('linkErr').textContent='اكتب لينك صحيح.';return}
  const id=linkEdit||newId();linkEdit=null;
  put(id,{id,kind:'link',name,url:u.href});$('linkSheet').hidden=true;toast('اتحفظ اللينك');
};
function renderCmdDet(cat,it){
  const box=$('cmdDet'),head=el('div','chead'),bk=el('button','cback');bk.type='button';bk.setAttribute('aria-label','رجوع');bk.append(cmdIcon('back'));bk.onclick=()=>cmdGo(cat.id,null);
  const tt=el('div','grow');tt.append(el('h2','',it.t),el('p','muted cen',it.c.replace(/ ?\{\}/,'').split(' ')[0]));head.append(tt,bk);
  const card=el('div','item glass cpar');card.append(el('p','muted',it.d));
  let inp=null;
  if(it.p){card.append(el('label','',it.p.l));inp=el('input');inp.dir='ltr';inp.value=it.p.def;inp.autocomplete='off';inp.setAttribute('aria-label',it.p.l);card.lastChild.append(inp)}
  const cp=btn('نسخ الأمر',()=>copyCmd(cur()),'primary cbig');card.append(cp);
  const cur=()=>cmdBuild(it,inp&&inp.value);
  const term=el('div','term'),bar=el('div','tbar');bar.append(el('span','',cat.bar));
  const body=el('div','tbody'),line=el('div','tline'),pr=el('span','tpr',cat.pr+' '),cm=el('span','tcm',cur());line.append(pr,cm);
  const tc=btn('نسخ',()=>copyCmd(cur()),'tcopy');body.append(line,tc);term.append(bar,body);
  if(inp)inp.oninput=()=>{cm.textContent=cur()};
  const parts=[head,card];
  if(it.steps){const ol=el('div','list');it.steps.forEach((s,n)=>{const c=el('div','item glass cstep');const h=el('div','chd');h.append(el('span','cchip','الخطوة '+(n+1)),el('strong','',s.h));c.append(h);if(s.d)c.append(el('p','muted',s.d));if(s.path)c.append(el('div','cmdcode',s.path));ol.append(c)});parts.push(ol)}
  parts.push(term);
  if(it.ex){parts.push(el('p','muted cen','مثال توضيحي للناتج (مش نتيجة حقيقية)'));const pre=el('pre','term tout',it.ex);parts.push(pre)}
  box.replaceChildren(...parts);
}
function openCmd(id){
  cmdEdit=id;const it=id&&items.get(id);
  $('cmdTitle').textContent=it?'تعديل أمر':'إضافة أمر';$('cmdCatSel').value=it?(it.cat||'cmd'):(cmdCat||'cmd');$('cmdName').value=it?it.name:'';$('cmdText').value=it?it.cmd:'';$('cmdErr').textContent='';$('cmdDel').hidden=!it;$('cmdSheet').hidden=false;
}
$('cmdQ').oninput=renderCmds;
$('cmdBack').onclick=()=>cmdGo(null,null);
$('cmdCancel').onclick=()=>$('cmdSheet').hidden=true;
$('cmdForm').onsubmit=e=>{
  e.preventDefault();const name=$('cmdName').value.trim(),cmd=$('cmdText').value.trim();
  if(!name||!cmd){$('cmdErr').textContent='اكتب الاسم والأمر.';return}
  const id=cmdEdit||newId(),cat=$('cmdCatSel').value;put(id,{id,kind:'cmd',cat,name,cmd});$('cmdSheet').hidden=true;toast('اتحفظ الأمر');
};
$('cmdDel').onclick=()=>{const id=cmdEdit,old=items.get(id);$('cmdSheet').hidden=true;put(id,null);toast('الأمر اتمسح',()=>put(id,old))};
/* تحميلات شهرية: كل تحميل بيتعلّم لشهر معين وبيتصفّر لوحده أول الشهر */
let dlBranch=null,dlBrand=null;
/* أماكن التحميلات: فروع AnyDesk + أي مكان المستخدم أضافه (زي مخزن أو مصنع) */
const dlPlaces=()=>[...new Set([...branchNames(),...userPlaces().map(p=>p.name),...dls().map(i=>i.branch)].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
const dlBrandNames=id=>dlPlaces().filter(n=>brandOf(n)===id);
const dlDate=()=>new Date();/* الشهر بيبدأ أول يوم في الشهر */
const ymNow=()=>{const d=dlDate();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const dls=()=>[...items.values()].filter(i=>i.kind==='dl');
const dlDone=i=>i.done===ymNow();
const dlPending=()=>[...new Set(dls().filter(i=>!dlDone(i)).map(i=>i.branch))];
const monthName=()=>new Intl.DateTimeFormat('ar-EG-u-nu-latn',{month:'long',year:'numeric'}).format(dlDate());
const brandRank=n=>{const b=brandOf(n),k=BRANDS.findIndex(x=>x.id===b);return k<0?99:k};
function renderDl(){
  const all=dls(),left=all.filter(i=>!dlDone(i)),nb=$('dlBadge');
  nb.hidden=!left.length;nb.textContent=left.length;
  if(view!=='dl')return;
  if(dlBranch!==null&&!dlPlaces().includes(dlBranch)&&!all.some(i=>i.branch===dlBranch)){dlBranch=null;dlBrand=null}
  const list=$('dlList');list.replaceChildren();
  $('dlBack').hidden=dlBranch===null&&dlBrand===null;
  $('dlTitle').textContent=dlBranch!==null?dlBranch:dlBrand!==null?(brandInfo(dlBrand).label||brandInfo(dlBrand).id):'تحميلات';
  list.className=dlBranch===null?'dgrid stack':'list';
  if(dlBranch===null){
    const scope=dlBrand===null?all:all.filter(i=>dlBrandNames(dlBrand).includes(i.branch));
    const sl=scope.filter(i=>!dlDone(i)),nbr=new Set(sl.map(i=>i.branch)).size;
    $('dlSub').textContent=sl.length?'باقي '+sl.length+' تحميل في '+nbr+' فرع · '+monthName()+' · بتتصفّر أول كل شهر':scope.length?'كله اتحمّل ✓ · '+monthName():'ضيف أول تحميل بزرار «إضافة تحميل».';
    const rk=t=>!t.length?2:t.some(i=>!dlDone(i))?1:0;
    const cnt=t=>{const l=t.filter(i=>!dlDone(i)).length;return t.length&&!l?['✓','خلص']:[String(l),'تحميل']};
    const names=dlPlaces();
    list.append(btn('+ مكان جديد',()=>{dlNewPlace=true;openPlace()},'primary dladdplace'));
    if(!names.length)list.append(empty('ضيف مكان من «روحت فين» في العهدة، أو فرع من AnyDesk، الأول.'));
    for(const{n,t,bid}of names.map(n=>({n,t:all.filter(i=>i.branch===n),bid:brandOf(n)})).sort((a,b)=>rk(a.t)-rk(b.t)||brandRank(a.n)-brandRank(b.n)||a.n.localeCompare(b.n,'ar'))){
      const[num,lab]=cnt(t),B=brandInfo(bid);
      const rc=rowCard(bid,n,(B.label||B.id)+(t.length?' · '+(t.length-t.filter(i=>!dlDone(i)).length)+' من '+t.length+' اتحمّلوا':' · مفيش تحميلات'),num,lab,()=>{dlBranch=n;render();scrollTo(0,0)});
      if(num==='✓')rc.classList.add('dlgreen');list.append(rc);
    }
  }else{
    const t=all.filter(i=>i.branch===dlBranch).sort((a,b)=>dlDone(a)-dlDone(b)||a.name.localeCompare(b.name,'ar'));
    const l=t.filter(i=>!dlDone(i)).length;
    $('dlSub').textContent=t.length?(l?'باقي '+l+' من '+t.length:'كله اتحمّل ✓')+' · '+monthName()+' · دوس ✓ لما تحمّل':'مفيش تحميلات للفرع ده لسه.';
    if(!t.length)list.append(empty('دوس «إضافة تحميل» وضيف اللي بتحمّله كل شهر.'));
    for(const i of t){
      const a=el('article','item glass'),row=el('div','row'),tx=el('div','grow');
      const chk=btn('✓',()=>{const prev=i;put(i.id,{...i,done:dlDone(i)?'':ymNow()});if(!dlDone(prev))toast('تمام ✓ '+i.name,()=>put(i.id,prev))},dlDone(i)?'check done':'check');
      chk.setAttribute('aria-label',(dlDone(i)?'إلغاء: ':'تم تحميل: ')+i.name);
      tx.append(el('h3',null,i.name),el('p','muted'+(dlDone(i)?'':' soon'),dlDone(i)?'اتحمّل الشهر ده':'لسه محتاج تحميل'));
      const x=btn('×',()=>{put(i.id,null);toast('اتمسح',()=>put(i.id,i))},'dlx');x.setAttribute('aria-label','مسح '+i.name);
      const ed=btn('✎',()=>openDl(null,null,i.id),'pen');ed.setAttribute('aria-label','تعديل '+i.name);
      row.append(chk,tx,ed,x);a.append(row);list.append(a);
    }
  }
}
function openDl(pre,brandPre,editId){
  dlEditId=editId||null;const cur=editId?items.get(editId):null;
  $('dlSheet').querySelector('h2').textContent=cur?'تعديل التحميل':'إضافة تحميل';
  const inp=$('dlTarget');
  const dl=$('dlPlaceList');dl.replaceChildren(...dlPlaces().map(n=>{const o=document.createElement('option');o.value=n;return o}));
  if(cur){inp.value=cur.branch;inp.disabled=true}
  else{inp.disabled=false;inp.value=pre||''}
  $('dlName').value=cur?cur.name:'';$('dlErr').textContent='';
  $('dlHint').textContent=cur?'بتعدّل الاسم بس. عشان تنقله لمكان تاني امسحه واعمله من جديد.':'اكتب اسم المكان (فرع، مخزن، مصنع...). لو مش موجود هيتضاف للأماكن.';
  $('dlSheet').hidden=false;
}
$('dlAdd').onclick=()=>{if(ready)openDl(dlBranch,dlBrand)};
$('dlCancel').onclick=()=>$('dlSheet').hidden=true;
$('dlBack').onclick=()=>{if(dlBranch!==null){const one=dlBrandNames(dlBrand).length===1;dlBranch=null;if(one)dlBrand=null}else dlBrand=null;render();scrollTo(0,0)};
$('dlForm').onsubmit=e=>{
  e.preventDefault();const name=$('dlName').value.trim(),place=$('dlTarget').value.trim();
  if(!dlEditId&&!place){$('dlErr').textContent='اكتب اسم المكان.';return}
  if(!name){$('dlErr').textContent='اكتب اسم التحميل.';return}
  if(dlEditId){
    const old=items.get(dlEditId);dlEditId=null;
    if(old){put(old.id,{...old,name});$('dlSheet').hidden=true;toast('اتعدّل التحميل',()=>put(old.id,old));return}
  }
  const targets=[place];
  if(!dlPlaces().includes(place)){const pid=newId();items.set(pid,{id:pid,kind:'place',name:place});persist(pid)}
  const add=[];
  for(const n of targets){
    if(dls().some(i=>i.branch===n&&i.name.toLowerCase()===name.toLowerCase()))continue;
    const id=newId()+add.length;add.push({id,kind:'dl',branch:n,name,done:''});
  }
  $('dlSheet').hidden=true;
  if(!add.length){toast('التحميل ده موجود قبل كده');return}
  for(const r of add)items.set(r.id,r);
  for(const r of add)persist(r.id);
  render();toast('اتضاف لـ '+add.length+' فرع',()=>{for(const r of add)put(r.id,null)});
};
{const av=$('avatar'),menu=$('acctMenu'),bar=av.closest('.topbar');
av.removeAttribute('aria-hidden');av.setAttribute('role','button');av.tabIndex=0;av.setAttribute('aria-label','حسابي');av.setAttribute('aria-haspopup','menu');av.setAttribute('aria-expanded','false');av.style.cursor='pointer';
const setMenu=open=>{menu.hidden=!open;bar.classList.toggle('menu-open',open);av.setAttribute('aria-expanded',String(open))};
const toggleMenu=e=>{e.stopPropagation();setMenu(menu.hidden)};
const goMe=openEdit=>{setMenu(false);view='me';$('edit').open=!!openEdit;render();scrollTo(0,0);playEnter()};
av.onclick=toggleMenu;
av.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleMenu(e)}};
$('acctProfile').onclick=()=>goMe(true);
$('acctSettings').onclick=()=>goMe(false);
$('acctLogout').onclick=()=>{setMenu(false);$('logout').click()};
$('meEditLink').onclick=()=>{$('edit').open=true;$('edit').scrollIntoView({behavior:'smooth',block:'nearest'});$('newName').focus()};
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==av&&!av.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setMenu(false);av.focus()}});
}
$('noPhoto').onclick=()=>setProfile({...profile,photo:''});
$('photo').onchange=()=>{
  const file=$('photo').files[0];if(!file)return;
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
    const c=el('canvas');c.width=c.height=320;
    const side=Math.min(img.width,img.height);
    c.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,320,320);
    URL.revokeObjectURL(url);$('photo').value='';
    setProfile({...profile,photo:c.toDataURL('image/jpeg',.82)});toast('الصورة اتغيرت');
  };
  img.onerror=()=>{URL.revokeObjectURL(url);$('photo').value='';toast('مقدرناش نفتح الصورة. جرّب صورة تانية.')};
  img.src=url;
};
$('loginForm').onsubmit=e=>{
  e.preventDefault();const n=$('uname').value.trim();
  if(!n){$('loginErr').textContent='اكتب اسمك.';return}
  $('loginErr').textContent='';view='home';setProfile({...profile,name:n,out:false});
};
$('logout').onclick=()=>{$('uname').value=profile.name;setProfile({...profile,out:true})};
let enterT;
function playEnter(){
  const b=document.body;b.classList.remove('enter');void b.offsetWidth;
  for(const c of document.querySelectorAll('#app :is(.item,.dtile,.mini,.day,.stat,.empty)'))c.style.setProperty('--i',Math.min([...c.parentNode.children].indexOf(c),14));
  b.classList.add('enter');clearTimeout(enterT);enterT=setTimeout(()=>b.classList.remove('enter'),1200);
}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){view=g.dataset.go;if(view==='desk'){branch=null;brand=null;$('deskQ').value=''}if(view==='dl'){dlBranch=null;dlBrand=null}if(view==='exp')expPlace=null;if(view==='cmd'){cmdCat=null;cmdItem=null}render();scrollTo(0,0);playEnter()}});
setTimeout(playEnter,300);
$('bell').onclick=()=>$('notif').hidden=false;
$('detailClose').onclick=()=>{detailId=null;render()};
$('detail').onclick=e=>{if(e.target===$('detail')){detailId=null;render()}};
$('notifClose').onclick=()=>$('notif').hidden=true;
$('notif').onclick=e=>{if(e.target===$('notif'))$('notif').hidden=true};

function syncKind(){const k=$('kind').value,line=k==='line'||k==='dsl'||k==='bakery';$('lineFields').hidden=!line;$('amountLbl').hidden=k!=='sub';$('dateFields').hidden=k==='stock';$('stockFields').hidden=k!=='stock';$('nameLbl').textContent=line?(k==='bakery'?'اسم المخبز':'اسم الفرع'):k==='stock'?'اسم الصنف (مثلاً: راوتر VDSL)':'اسم الاشتراك'}
function openForm(id){
  $('notif').hidden=true;detailId=null;$('detail').hidden=true;editing=id;const it=id&&items.get(id);
  $('form').reset();
  $('formTitle').textContent=it?'تعديل':'إضافة جديدة';
  const old=$('kind').querySelector('[value=sub]');if(old)old.remove();
  if(it&&it.kind==='sub')$('kind').add(new Option('اشتراك','sub'));
  $('kind').value=it?selOf(it):filter==='all'?'line':filter;
  if(it){for(const k of ['name','number','operator','router','ip','login','serial','amount','due','cycle','before'])$(k).value=it[k]??''}
  if(it&&it.kind==='stock'){$('cat').value=it.cat;$('qty').value=it.qty;$('stockSerial').value=it.serial;$('note').value=it.note}
  $('del').hidden=!it;$('del').textContent='مسح';$('err').textContent='';syncKind();$('sheet').hidden=false;
}
const close=()=>$('sheet').hidden=true;
$('kind').onchange=syncKind;$('cancel').onclick=close;$('add').onclick=()=>{if(!ready)return;view==='cmd'?(cmdCat==='links'?openLink(null):openCmd(null)):view==='exp'?openExp(expPlace):view==='dl'?openDl(dlBranch,dlBrand):view==='desk'?(branch===null?openBox(null):openDesk(null)):openForm(null)};
$('sheet').onclick=e=>{if(e.target===$('sheet'))close()};
$('del').onclick=()=>{
  if($('del').textContent==='مسح'){$('del').textContent='دوس تاني لتأكيد المسح';return}
  const id=editing,old=items.get(id);close();if(old){put(id,null);toast('اتمسح',()=>put(id,old))}
};
$('form').onsubmit=e=>{
  e.preventDefault();
  const old=editing&&items.get(editing);
  const id=editing||Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  if($('kind').value==='stock'){
    const n=$('name').value.trim(),q=Number(latin($('qty').value.trim()||'1'));
    const bad=!n?'اكتب اسم الصنف.':!(Number.isInteger(q)&&q>=0)?'اكتب الكمية رقم صحيح.':'';
    if(bad){$('err').textContent=bad;return}
    close();filter='stock';view='home';
    for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.f===filter);
    put(id,{...old,id,kind:'stock',name:n,cat:$('cat').value,qty:q,serial:latin($('stockSerial').value.trim()),note:$('note').value.trim()});
    toast('اتحفظ في المخزن');return;
  }
  const sel=$('kind').value,kind=sel==='bakery'||sel==='dsl'?'line':sel,name=$('name').value.trim(),amount=kind==='sub'?Number(latin($('amount').value.trim()).replace(/,/g,'')):0,due=$('due').value;
  const err=!name?'اكتب الاسم.':kind==='sub'&&(!$('amount').value.trim()||!(amount>=0))?'اكتب المبلغ بالأرقام.':!due?'اختار ميعاد التجديد.':'';
  if(err){$('err').textContent=err;return}
  const day=old&&old.due===due?old.day:parse(due).getUTCDate();
  const extra=k=>kind==='line'?latin($(k).value.trim()):'';
  close();
  put(id,{moves:old&&old.moves||[],group:groupOf(sel),router:kind==='line'?$('router').value.trim():'',ip:extra('ip'),login:kind==='line'?$('login').value.trim():'',serial:extra('serial'),id,kind,name,amount,due,day,cycle:$('cycle').value,paid:old&&old.due===due?old.paid||'':'',before:+$('before').value,
    number:kind==='line'?latin($('number').value.trim()):'',operator:kind==='line'?$('operator').value:''});
  toast('اتحفظ');
};
function setFilter(f){filter=f;for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.f===f);for(const b of document.querySelectorAll('.totals .stat'))b.setAttribute('aria-pressed',b.dataset.t===f);render()}

$('tabs').onclick=e=>{const f=e.target.dataset.f;if(f)setFilter(f)};
document.querySelector('.totals').onclick=e=>{const t=e.target.closest('[data-t]');if(t){setFilter(filter===t.dataset.t?'all':t.dataset.t);$('list').scrollIntoView({behavior:'smooth',block:'start'})}};

$('backup').onclick=()=>{
  if(!ready){toast('استنى لما البيانات تحمّل');return}
  if(!downloads){toast('التنزيل مش متاح هنا. جرّب تفتح التطبيق من المتصفح.');return}
  const data=JSON.stringify({app:'mawa3idi',saved:new Date().toISOString(),items:[...items.values()]},null,1);
  downloads.save({filename:'mader-backup-'+ymd(today())+'.json',data}).then(()=>toast('النسخة اتحفظت'),e=>{if(e.code!=='declined')toast('تعذر تنزيل النسخة. جرّب من المتصفح.')});
};
$('restore').onclick=()=>{if(ready)$('restoreFile').click()};
$('restoreFile').onchange=async()=>{
  const file=$('restoreFile').files[0];if(!file)return;
  let list;
  try{const d=JSON.parse(await file.text());if(d.app!=='mawa3idi'||!Array.isArray(d.items))throw 0;
    list=d.items.filter(v=>valid(v)&&typeof v.id==='string'&&/^[a-z0-9]{1,40}$/.test(v.id))}
  catch(e){toast('الملف ده مش نسخة من Mader');return}
  finally{$('restoreFile').value=''}
  for(const v of list){items.set(v.id,{...v});persist(v.id);await queue.get(v.id)}
  render();toast('رجّعنا '+list.length+' من النسخة');
};

const placeLabel=i=>groupName(i.kind==='stock'?'stock':i.group)+': '+i.name;
function history(c,it){
  if(!Array.isArray(it.moves)||!it.moves.length)return;
  c.append(el('p','muted','سجل النقل'));
  for(const m of it.moves.slice(-5).reverse())c.append(el('p','muted',fmtDate(m.date)+' — من '+m.from+' إلى '+m.to));
}
let moving=null;
function syncMove(){
  const to=$('moveTo').value,it=items.get(moving);
  $('moveNameLbl').hidden=to==='stock';$('moveDueLbl').hidden=to==='stock'||!it||!!it.due;
}
function openMove(id){
  const it=items.get(id);if(!it)return;
  if(it.kind==='stock'&&!(it.qty>0)){toast('الكمية صفر، مفيش حاجة تتنقل');return}
  moving=id;detailId=null;$('detail').hidden=true;$('notif').hidden=true;$('moveForm').reset();$('moveErr').textContent='';
  $('moveFrom').textContent='من '+placeLabel(it);
  $('moveTo').value=it.kind==='stock'||it.group==='bakery'?'line':'bakery';
  $('places').replaceChildren(...[...new Set(sorted().map(i=>i.name))].map(n=>new Option(n)));
  syncMove();$('move').hidden=false;
}
$('moveTo').onchange=syncMove;
$('moveCancel').onclick=()=>$('move').hidden=true;
$('move').onclick=e=>{if(e.target===$('move'))$('move').hidden=true};
$('moveForm').onsubmit=e=>{
  e.preventDefault();
  const old=items.get(moving);if(!old){$('move').hidden=true;return}
  const to=$('moveTo').value,name=to==='stock'?old.name:$('moveName').value.trim(),due=old.due||$('moveDue').value;
  if(to==='stock'&&old.kind==='stock'){$('moveErr').textContent='هو في المخزن بالفعل.';return}
  if(!name){$('moveErr').textContent='اكتب اسم المكان الجديد.';return}
  if(to!=='stock'&&!due){$('moveErr').textContent='اختار ميعاد التجديد.';return}
  const next={...old,name};
  if(to==='stock'){
    Object.assign(next,{kind:'stock',group:'',cat:'شريحة',qty:1,note:'خط '+(old.number||'')+' كان في '+old.name,serial:old.serial||''});
  }else{
    Object.assign(next,{kind:'line',group:groupOf(to),due,day:old.day||parse(due).getUTCDate(),cycle:old.cycle||'m1',before:old.before??3,amount:old.amount||0,operator:old.operator||'أخرى'});
    for(const k of ['number','router','ip','login','serial'])next[k]=old[k]||'';
    if(old.kind==='stock'&&old.cat==='راوتر'&&!old.number){next.router=old.name;next.serial='';}
  }
  next.moves=[...(old.moves||[]),{from:placeLabel(old),to:placeLabel(next),date:ymd(today())}].slice(-20);
  $('move').hidden=true;
  if(old.kind==='stock'&&old.qty>1){
    const id=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    put(old.id,{...old,qty:old.qty-1});put(id,{...next,id});
    toast('اتنقل إلى '+placeLabel(next),()=>{put(id,null);put(old.id,old)});
  }else{put(old.id,next);toast('اتنقل إلى '+placeLabel(next),()=>put(old.id,old))}
};

function startLocal(){
  try{for(const v of JSON.parse(localStorage.getItem(KEY)||'[]'))if(valid(v))items.set(v.id,v)}catch(e){}
  for(const[rid,e]of Object.entries(offQ)){if(rid.startsWith('_')||!e||e.op!=='set'||!e.data)continue;if(valid(e.data))items.set(e.data.id||rid,e.data);else if(e.data.id)items.delete(e.data.id)}
  for(const[rid,e]of Object.entries(offQ))if(!rid.startsWith('_')&&e&&e.op==='del')items.forEach((v,k)=>{if(v.id===rid||k===rid)items.delete(k)});
  try{const p=JSON.parse(localStorage.getItem(KEY+'_p'));if(p&&typeof p.name==='string')profile=readProfile(p)}catch(e){}
  try{const u=JSON.parse(localStorage.getItem(KEY+'_ui'));if(u)uiCfg=readUi(u)}catch(e){}
  ready=loaded=true;$('status').textContent='';render();
}
async function start(){
  render();
  const local={save:async({filename,data})=>{if(window.AndroidApp){if(!window.AndroidApp.save(filename,data))throw{code:'failed'};return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}};
  const use=n=>Promise.resolve(n==='downloads'?local:n==='db'?cloud.db:n==='user'?cloud.user:null);
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  use('downloads').then(d=>{downloads=d});
  const[db,user]=await Promise.all([use('db'),use('user')]);
  const uid=user&&await user.id();
  if(!db||!uid){startLocal();return}
  col=db.collection('data/users/'+uid);
  const slow=setTimeout(()=>$('status').textContent='لسه مش قادرين نوصل لبياناتك. اتأكد من النت.',10000);
  col.onSnapshot(s=>{
    if(s.metadata.fromCache&&s.empty&&!ready)return;
    items.clear();for(const d of s.docs){if(d.id==='_profile'){const p=d.data();if(typeof p.name==='string')profile=readProfile(p);continue}if(d.id==='_ui'){uiCfg=readUi(d.data());continue}const v=d.data();if(valid(v))items.set(d.id,{...v,id:d.id})}
    ready=true;if(!s.metadata.fromCache||profile.name)loaded=true;
    if(!s.metadata.fromCache){try{localStorage.setItem(KEY,JSON.stringify([...items.values()]));if(profile.name)localStorage.setItem(KEY+'_p',JSON.stringify(profile));localStorage.setItem(KEY+'_ui',JSON.stringify(uiCfg))}catch(e){}}
    if(!s.metadata.fromCache){clearTimeout(slow);$('status').textContent='';setTimeout(maybeSnap,3000)}
    render();
  },()=>{clearTimeout(slow);if(!ready){startLocal();$('status').textContent='مفيش نت. بتشتغل على آخر نسخة محفوظة على الجهاز.';return}$('status').textContent='تعذر تحميل بياناتك. اقفل التطبيق وافتحه تاني.'});
}
const sb=window.supabase.createClient('https://tijqzopxymlyiroyuhjz.supabase.co','sb_publishable_ML79elQQqrc9bWxH0if4mg_Pw4wvRnc',{auth:{flowType:'pkce'}});
let uid=null,writes=0,pending=0,timer=null;
const LOGIN_KEY='shabakti_login';
const expired=()=>{try{const t=+localStorage.getItem(LOGIN_KEY);return !t||Date.now()-t>864e5}catch(e){return false}};
async function endSession(){clearInterval(timer);try{localStorage.removeItem(LOGIN_KEY)}catch(e){}await sb.auth.signOut({scope:'local'});location.reload()}
const checkDay=()=>{if(uid&&expired()){uid=null;endSession()}};
setInterval(checkDay,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDay()});
const rowId=id=>id==='_profile'||id==='_ui'?id+'_'+uid:id;
const check=r=>{if(r.error)throw r.error;return r.data};
/* وضع أوفلاين: أي حفظ يفشل بسبب النت بيتسجل هنا ويترفع أول ما النت يرجع */
const OFFQ_KEY=KEY+'_q';
let offQ={};try{offQ=JSON.parse(localStorage.getItem(OFFQ_KEY))||{}}catch(e){offQ={}}
const offSave=()=>{try{localStorage.setItem(OFFQ_KEY,JSON.stringify(offQ))}catch(e){}};
let flushing=null;
function flushQ(){
  if(flushing)return flushing;
  flushing=(async()=>{
    for(const rid of Object.keys(offQ)){
      const e=offQ[rid];
      try{
        const r=e.op==='del'?await sb.from('items').delete().eq('id',rid):await sb.from('items').upsert({id:rid,data:e.data,updated_at:new Date().toISOString()});
        check(r);delete offQ[rid];offSave();
      }catch(err){return false}
    }
    return true;
  })().finally(()=>{flushing=null});
  return flushing;
}
window.addEventListener('online',()=>{flushQ()});
async function write(rid,op,data){
  writes++;pending++;
  try{
    offQ[rid]={op,data};offSave();
    try{localStorage.setItem(KEY,JSON.stringify([...items.values()]))}catch(e){}
    const ok=await flushQ();
    if(!ok)toast('اتحفظ على الجهاز. هيترفع أول ما النت يرجع.');
  }finally{pending--}
}
const collection={
  doc:id=>({
    set:data=>write(rowId(id),'set',data),
    delete:()=>write(rowId(id),'del')
  }),
  onSnapshot(next,error){
    let first=true;
    const load=async()=>{
      const before=writes;
      try{
        await flushQ();
        if(Object.keys(offQ).length)return;
        const rows=check(await sb.from('items').select('id,data'));
        if(before!==writes||pending)return;
        const priv=r=>r.id.startsWith('_profile_')||r.id.startsWith('_ui_');
        const docs=rows.filter(r=>!priv(r)||r.id==='_profile_'+uid||r.id==='_ui_'+uid)
          .map(r=>({id:priv(r)?(r.id.startsWith('_ui_')?'_ui':'_profile'):r.id,data:()=>r.data}));
        first=false;next({docs,empty:!docs.length,metadata:{fromCache:false}});
      }catch(e){if(first)error(e);else $('status').textContent='مفيش اتصال. البيانات ممكن تكون قديمة.'}
    };
    load();timer=setInterval(()=>{if(!document.hidden)load()},20000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
  }
};
const cloud={db:{collection:()=>collection},user:{id:async()=>uid}};
async function enter(session){
  uid=session.user.id;userEmail=session.user.email||'';hideSplash();$('auth_screen').hidden=true;$('app').hidden=$('nav').hidden=false;start();
  sb.rpc('is_admin').then(a=>{if(a.data===true){$('admin').hidden=false;loadUsers();loadSignups(true)}});
  askPhone(session);
  if(recoveryPending){recoveryPending=false;view='me';render();setTimeout(()=>{const b=$('pwBox');if(b)b.open=true;toast('اكتب الباسورد الجديد')},400)}
}
/* روبوت شاشة الدخول */
const bot=(()=>{
  const root=document.querySelector('.bot'),g=id=>document.getElementById(id);
  const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S={h:0,hv:0,lx:0,ly:0,tilt:0};
  let mood='idle',moodAt=0,shown=false,running=false,nextBlink=1500,blinkT=-1;
  const cv=document.createElement('canvas').getContext('2d');
  const email=$('email'),pass=$('pass');
  const caret=el=>{
    const cs=getComputedStyle(el);
    cv.font=cs.fontSize+' '+cs.fontFamily;
    const pos=el.selectionStart==null?el.value.length:el.selectionStart;
    const w=cv.measureText(el.value.slice(0,pos)).width;
    const r=Math.max(0,Math.min(1,(w-el.scrollLeft)/Math.max(el.clientWidth-90,60)));
    return r*2-1;
  };
  const setMood=m=>{mood=m;moodAt=performance.now();root.dataset.mood=m};
  const calm=()=>{if(mood==='sad'||mood==='happy')setMood('idle')};
  const target=t=>{
    const fe=document.activeElement;
    const T={x:0,y:0,tilt:0,h:0};
    if(mood==='idle'){
      if(fe===pass&&!shown)T.h=1;
      else if(fe===email||fe===pass){T.x=caret(fe);T.y=1;T.tilt=T.x*4}
    }else if(mood==='doubt'){T.x=.7;T.y=-.4;T.tilt=3}
    else if(mood==='happy'){T.y=-.3}
    else if(mood==='sad'){
      T.y=.9;const k=t-moodAt;
      if(!RM)T.tilt=Math.sin(k/55)*6*Math.max(0,1-k/900);
      if(k>3500)setMood('idle');
    }
    return T;
  };
  function frame(t){
    if($('auth_screen').hidden){running=false;return}
    const T=target(t),f=RM?1:.16;
    S.lx+=(T.x-S.lx)*f;S.ly+=(T.y-S.ly)*f;S.tilt+=(T.tilt-S.tilt)*(RM?1:.14);
    if(RM)S.h=T.h;else{S.hv=(S.hv+(T.h-S.h)*.22)*.72;S.h+=S.hv}
    let b=1;
    if(!RM&&(mood==='idle'||mood==='doubt')){
      if(t>nextBlink){blinkT=t;nextBlink=t+2200+Math.random()*3200}
      if(blinkT>=0){const k=(t-blinkT)/150;if(k>=1)blinkT=-1;else b=1-Math.sin(Math.PI*k)*.9}
    }
    const h=S.h,rot=-10*h;
    const lxp=64+31*h,lyp=134-70*h,rxp=156-31*h,ryp=134-70*h;
    g('hL').setAttribute('transform','translate('+lxp+' '+lyp+') rotate('+rot+')');
    g('hR').setAttribute('transform','translate('+rxp+' '+ryp+') rotate('+(-rot)+')');
    g('aL').setAttribute('x2',lxp);g('aL').setAttribute('y2',lyp+4);g('aR').setAttribute('x2',rxp);g('aR').setAttribute('y2',ryp+4);
    g('bFace').setAttribute('transform','translate('+(S.lx*9).toFixed(2)+' '+(S.ly*6).toFixed(2)+')');
    g('bHead').setAttribute('transform','rotate('+S.tilt.toFixed(2)+' 110 128)');
    g('eL').setAttribute('transform','translate(89 64) scale(1 '+b.toFixed(3)+')');
    g('eR').setAttribute('transform','translate(131 64) scale(1 '+(b*(mood==='doubt'?.6:1)).toFixed(3)+')');
    requestAnimationFrame(frame);
  }
  const start=()=>{if(!running){running=true;nextBlink=performance.now()+1500;requestAnimationFrame(frame)}};
  for(const el of [email,pass]){el.addEventListener('focus',calm);el.addEventListener('input',calm)}
  const pk=$('peek');
  pk.addEventListener('pointerdown',e=>e.preventDefault());
  pk.addEventListener('click',()=>{
    shown=!shown;pass.type=shown?'text':'password';
    $('peekSlash').hidden=!shown;pk.setAttribute('aria-label',shown?'إخفاء الباسورد':'إظهار الباسورد');pass.focus();
  });
  return{start,mood:setMood};
})();
window.handleOAuthCallback=async callbackUrl=>{
  const btn=$('googleBtn'),err=$('authErr');
  try{
    const url=new URL(callbackUrl),query=new URLSearchParams(url.search),fragment=new URLSearchParams(url.hash.slice(1));
    const providerError=query.get('error_description')||query.get('error')||fragment.get('error_description')||fragment.get('error');
    if(providerError)throw new Error(providerError);
    let data,error;
    if(fragment.get('access_token')&&fragment.get('refresh_token')){
      ({data,error}=await sb.auth.setSession({access_token:fragment.get('access_token'),refresh_token:fragment.get('refresh_token')}));
    }else if(query.get('code')){
      ({data,error}=await sb.auth.exchangeCodeForSession(query.get('code')));
    }else throw new Error('لم تصل نتيجة تسجيل الدخول من Google. حاول مرة أخرى.');
    if(error)throw error;
    if(!data.session)throw new Error('تعذر إنشاء جلسة الدخول. حاول مرة أخرى.');
    try{localStorage.setItem(LOGIN_KEY,Date.now())}catch(e){}
    await enter(data.session);
  }catch(e){
    err.textContent=e.message||'تعذر تسجيل الدخول بحساب Google. حاول مرة أخرى.';
    bot.mood('sad');
  }finally{if(btn)btn.disabled=false}
};
$('googleBtn').onclick=async()=>{
  const btn=$('googleBtn');
  $('authErr').textContent='';btn.disabled=true;btn.querySelector('span').textContent='جاري فتح Google…';
  try{
    const redirectTo=window.AndroidApp?'mader://auth-callback':window.location.origin+window.location.pathname;
    const{error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo}});
    if(error)throw error;
  }catch(e){
    $('authErr').textContent='تعذر بدء تسجيل Google. تأكد من تفعيل Google في إعدادات Supabase.';
    btn.disabled=false;
  }finally{btn.querySelector('span').textContent=signupMode?'التسجيل باستخدام Google':'المتابعة باستخدام Google'}
};
let signupMode=false;
function setAuthMode(on){
  signupMode=on;for(const n of document.querySelectorAll('.signup-only'))n.hidden=!on;
  for(const n of document.querySelectorAll('.login-only'))n.hidden=on;
  $('authTitle').textContent=on?'إنشاء حساب':'تسجيل الدخول';
  $('authSub').textContent=on?'املا بياناتك أو سجّل بحساب Google.':'أهلاً بيك تاني، وحشتنا!';
  $('authBtn').textContent=on?'إنشاء حساب':'دخول';
  $('authSwitchTxt').textContent=on?'عندك حساب بالفعل؟':'ليس لديك حساب؟';
  $('authMode').textContent=on?'سجّل دخول':'أنشئ حساب';
  $('pass').autocomplete=on?'new-password':'current-password';
  $('authSep').textContent=on?'أو سجّل بـ':'أو سجّل الدخول بـ';
  $('googleLbl').textContent=on?'التسجيل باستخدام Google':'المتابعة باستخدام Google';
  $('authErr').textContent='';$('authNote').hidden=true;
}
$('authMode').onclick=()=>setAuthMode(!signupMode);
let recoveryPending=false;
$('forgotBtn').onclick=async()=>{
  const email=$('email').value.trim(),err=$('authErr');$('authNote').hidden=true;err.textContent='';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){err.textContent='اكتب الإيميل بتاعك فوق الأول.';return}
  $('forgotBtn').disabled=true;
  try{
    const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    if(error&&error.status===429)err.textContent='محاولات كتير. جرّب بعد شوية.';
    else{$('authNote').textContent='لو الإيميل مسجل عندنا هيوصلك لينك لتغيير الباسورد. افتحه وبعدين اكتب الباسورد الجديد.';$('authNote').hidden=false}
  }catch(x){err.textContent='تعذر الاتصال. اتأكد من النت.'}
  $('forgotBtn').disabled=false;
};
sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY')recoveryPending=true});
const cleanPhone=v=>String(v||'').replace(/[\s\-()]/g,'');
const phoneOk=v=>/^\+?[0-9]{8,15}$/.test(v);
async function doSignup(){
  const email=$('email').value.trim(),phone=cleanPhone($('phone').value),p1=$('pass').value,p2=$('pass2').value,err=$('authErr');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){err.textContent='اكتب إيميل صحيح.';return}
  if(!phoneOk(phone)){err.textContent='اكتب رقم تليفون صحيح (أرقام بس).';return}
  if(p1.length<8){err.textContent='الباسورد لازم يكون 8 حروف على الأقل.';return}
  if(p1!==p2){err.textContent='الباسوردين مش زي بعض.';return}
  if(!$('agree').checked){err.textContent='لازم توافق على سياسة الخصوصية الأول.';return}
  bot.mood('doubt');
  const{data,error}=await sb.auth.signUp({email,password:p1,options:{data:{phone},emailRedirectTo:location.origin+location.pathname}});
  if(error){
    err.textContent=error.status===429?'محاولات كتير. جرّب بعد شوية.':/not allowed|disabled/i.test(error.message||'')?'التسجيل مقفول حاليًا. كلّم المدير.':/registered|exists/i.test(error.message||'')?'الإيميل ده مسجل قبل كده. سجّل دخول.':(error.message&&/password/i.test(error.message)?'الباسورد ضعيف. اختار باسورد أقوى.':'تعذر إنشاء الحساب. اتأكد من النت وجرّب تاني.');
    bot.mood('sad');return;
  }
  if(data.user&&data.user.identities&&data.user.identities.length===0){err.textContent='الإيميل ده مسجل قبل كده. سجّل دخول.';bot.mood('sad');return}
  if(data.session){$('pass').value=$('pass2').value='';try{localStorage.setItem(LOGIN_KEY,Date.now())}catch(e){}bot.mood('happy');await new Promise(r=>setTimeout(r,700));await enter(data.session);return}
  bot.mood('happy');$('pass').value=$('pass2').value='';setAuthMode(false);
  $('authNote').textContent='تم إنشاء الحساب. افتح إيميلك وادوس على لينك التأكيد، وبعدها سجّل دخول.';$('authNote').hidden=false;
}
$('authForm').onsubmit=async e=>{
  e.preventDefault();$('authErr').textContent='';$('authBtn').disabled=true;
  if(signupMode){try{await doSignup()}catch(x){$('authErr').textContent='تعذر الاتصال. اتأكد من النت.'}$('authBtn').disabled=false;return}
  bot.mood('doubt');
  const{data,error}=await sb.auth.signInWithPassword({email:$('email').value.trim(),password:$('pass').value});
  if(error){$('authErr').textContent=error.status===400?'الإيميل أو الباسورد غلط.':'تعذر الدخول. اتأكد من النت.';bot.mood('sad')}
  else{$('pass').value='';try{localStorage.setItem(LOGIN_KEY,Date.now())}catch(e){}bot.mood('happy');await new Promise(r=>setTimeout(r,700));await enter(data.session)}
  $('authBtn').disabled=false;
};
$('logout').onclick=()=>{try{window.AndroidApp&&window.AndroidApp.sync('[]');localStorage.removeItem(LK);localStorage.removeItem(LA)}catch(e){}return endSession()};

/* ===== قفل التطبيق ===== */
const LK='shabakti_lock',LA='shabakti_active',LOCK_MS=60*60e3;
let lockCfg=null;try{lockCfg=JSON.parse(localStorage.getItem(LK)||'null')}catch(e){}
const nativeBio=()=>{try{return !!(window.AndroidApp&&AndroidApp.bioAvailable&&(+AndroidApp.versionCode?.()||0)>=21&&AndroidApp.bioAvailable())}catch(e){return false}};
async function pinHash(pin,salt,v){
  const t=salt+':'+pin,hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
  try{
    if(window.crypto&&crypto.subtle){
      if(v===2){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
        return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:150000},k,256))}
      return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)));
    }
  }catch(e){}
  let h=5381;for(const c of t)h=((h*33)^c.charCodeAt(0))>>>0;return 'x'+h;
}
const lastActive=()=>{try{return +localStorage.getItem(LA)||0}catch(e){return 0}};
const touchActive=()=>{try{localStorage.setItem(LA,String(Date.now()))}catch(e){}};
let lkMode='unlock',lkBuf='',lkFirst='',lkFails=0,lkUntil=0;
const lkDraw=()=>{[...$('lkDots').children].forEach((d,i)=>d.classList.toggle('on',i<lkBuf.length))};
const lkErr=t=>{$('lkErr').textContent=t};
function lkShow(mode){
  lkMode=mode;lkBuf='';lkFirst='';lkErr('');lkDraw();
  const T={unlock:['افتح Mader','اكتب الـPIN'],verify:['إيقاف القفل','اكتب الـPIN الحالي'],set1:['قفل التطبيق','اختار PIN من 4 أرقام'],set2:['قفل التطبيق','اكتب نفس الـPIN تاني للتأكيد']}[mode];
  $('lkTitle').textContent=T[0];$('lkSub').textContent=T[1];
  $('lkCancel').hidden=mode==='unlock';$('lkForgot').hidden=mode.startsWith('set');
  const bio=mode==='unlock'&&lockCfg&&lockCfg.bio&&nativeBio();
  $('lkBio').hidden=!bio;
  $('lockScreen').hidden=false;
  if(bio)setTimeout(()=>{try{AndroidApp.bioAuth()}catch(e){}},250);
}
function lkHide(){$('lockScreen').hidden=true;lkBuf='';lkDraw()}
function lkOk(){touchActive();lkHide();try{maybeAttn()}catch(e){}}
window.onBio=ok=>{if(ok&&!$('lockScreen').hidden&&lkMode==='unlock')lkOk()};
async function lkDone(){
  const pin=lkBuf;
  if(lkMode==='set1'){lkFirst=pin;lkMode='set2';lkBuf='';lkDraw();$('lkSub').textContent='اكتب نفس الـPIN تاني للتأكيد';return}
  if(lkMode==='set2'){
    if(pin!==lkFirst){lkShow('set1');lkErr('الـPIN مش زي بعضه. جرب تاني.');return}
    const salt=Math.random().toString(36).slice(2,12);
    lockCfg={v:2,s:salt,h:await pinHash(pin,salt,2),bio:nativeBio()};
    try{localStorage.setItem(LK,JSON.stringify(lockCfg))}catch(e){}
    touchActive();lkHide();lockUi();toast('القفل اتفعّل');return;
  }
  if(Date.now()<lkUntil){lkBuf='';lkDraw();lkErr('استنى شوية وجرب تاني.');return}
  const ok=(await pinHash(pin,lockCfg.s,lockCfg.v))===lockCfg.h;
  if(ok){
    lkFails=0;
    if(lkMode==='verify'){lockCfg=null;try{localStorage.removeItem(LK)}catch(e){}lkHide();lockUi();toast('القفل اتقفل');return}
    lkOk();return;
  }
  lkFails++;lkBuf='';lkDraw();$('lkDots').classList.remove('bad');void $('lkDots').offsetWidth;$('lkDots').classList.add('bad');
  if(lkFails>=5){lkFails=0;lkUntil=Date.now()+30000;lkErr('غلط كتير. استنى 30 ثانية.')}else lkErr('الـPIN غلط');
}
function lkKey(k){
  if(k==='⌫')lkBuf=lkBuf.slice(0,-1);else if(lkBuf.length<4)lkBuf+=k;
  lkDraw();lkErr('');
  if(lkBuf.length===4)setTimeout(lkDone,120);
}
for(const k of ['1','2','3','4','5','6','7','8','9','','0','⌫']){
  const b=el('button',null,k);b.type='button';
  if(!k){b.disabled=true;b.style.visibility='hidden'}else b.onclick=()=>lkKey(k);
  $('lkPad').append(b);
}
$('lkBio').onclick=()=>{try{AndroidApp.bioAuth()}catch(e){}};
$('lkCancel').onclick=lkHide;
$('lkForgot').onclick=()=>{
  if($('lkForgot').dataset.sure!=='1'){$('lkForgot').dataset.sure='1';$('lkForgot').textContent='تأكيد: خروج ودخول بالإيميل';return}
  $('lkForgot').dataset.sure='';try{localStorage.removeItem(LK);localStorage.removeItem(LA)}catch(e){}lockCfg=null;lkHide();endSession();
};
function lockCheck(){if(lockCfg&&$('lockScreen').hidden&&Date.now()-lastActive()>LOCK_MS)lkShow('unlock')}
function lockUi(){
  const nb=nativeBio(),on=!!(lockCfg&&lockCfg.bio&&nb);
  $('lockState').textContent=lockCfg?'مفعّل':'مقفول';
  $('lockBtn').setAttribute('aria-label',lockCfg?'إيقاف قفل التطبيق (PIN مفعّل)':'تفعيل قفل التطبيق (PIN)');
  $('lockBioBtn').setAttribute('aria-checked',String(on));
  $('lockBioBtn').disabled=!nb;
  $('lockNote').textContent=nb?'القفل بيتطلب مرة واحدة، ويفضل مفتوح ٦٠ دقيقة من آخر استخدام.':'الوجه/البصمة متاح داخل تطبيق الأندرويد فقط. القفل بـ PIN يفضل مفتوح ٦٠ دقيقة من آخر استخدام.';
}
$('lockBtn').onclick=()=>lkShow(lockCfg?'verify':'set1');
$('lockBioBtn').onclick=()=>{
  if(!nativeBio()){toast('الوجه/البصمة متاح داخل تطبيق الأندرويد فقط');return}
  if(!lockCfg){toast('اختار PIN الأول عشان تفعّل الوجه/البصمة');lkShow('set1');return}
  lockCfg.bio=!lockCfg.bio;try{localStorage.setItem(LK,JSON.stringify(lockCfg))}catch(e){}
  lockUi();toast(lockCfg.bio?'الوجه/البصمة اتفعّل':'الوجه/البصمة اتقفل');
};
$('pwSave').onclick=async()=>{
  const p1=$('pwNew').value,p2=$('pwConfirm').value,err=$('pwErr');
  err.textContent='';
  if(p1.length<8){err.textContent='الباسورد لازم يكون 8 حروف على الأقل.';return}
  if(p1!==p2){err.textContent='الباسوردين مش زي بعض.';return}
  $('pwSave').disabled=true;
  try{
    const{error}=await sb.auth.updateUser({password:p1});
    if(error)err.textContent='تعذر تغيير الباسورد. جرّب تاني أو سجّل دخول من جديد.';
    else{$('pwNew').value='';$('pwConfirm').value='';$('pwBox').open=false;toast('الباسورد اتغير')}
  }catch(e){err.textContent='تعذر الاتصال. اتأكد من النت.'}
  $('pwSave').disabled=false;
};
{let last=0;const act=()=>{const n=Date.now();if(n-last>5000&&$('lockScreen').hidden){last=n;touchActive()}};
 for(const ev of ['pointerdown','keydown','scroll','touchstart'])addEventListener(ev,act,{passive:true,capture:true});
 setInterval(()=>{if(!document.hidden&&$('lockScreen').hidden&&lockCfg)touchActive()},30000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if($('lockScreen').hidden)touchActive()}else lockCheck()})}
lockCheck();

/* ===== 3 حاجات محتاجة انتباه ===== */
let attnDone=false;
function attnItems(){
  const all=sorted().filter(i=>i.kind==='line'),out=[],cm=ymd(today()).slice(0,7);
  const late=all.filter(i=>daysTo(i.due)<0).sort((a,b)=>daysTo(a.due)-daysTo(b.due));
  if(late.length)out.push({p:100,cls:'',n:late.length,t:late.length+(late.length===1?' خط متأخر':' خطوط متأخرة'),s:late.slice(0,2).map(i=>i.name).join('، ')+(late.length>2?' …':'')+' · أقدمهم '+when(daysTo(late[0].due)),go:'home'});
  const soon=all.filter(i=>daysTo(i.due)>=0&&isDue(i));
  if(soon.length)out.push({p:80,cls:'warn',n:soon.length,t:soon.length+(soon.length===1?' خط قرب يتجدد':' خطوط قربت تتجدد'),s:soon.slice(0,2).map(i=>i.name+' · '+when(daysTo(i.due))).join('، '),go:'home'});
  const dp=dlPending();
  if(dp.length)out.push({p:60,cls:'info',n:dp.length,t:dp.length+' فرع لسه محملش تحميلات الشهر',s:dp.slice(0,2).join('، ')+(dp.length>2?' …':''),go:'dl'});
  try{
    const spent=exps().filter(i=>String(i.date||'').startsWith(cm)).reduce((a,i)=>a+(+i.amount||0),0),c=custOf(cm);
    if(c!==null&&c-spent<0)out.push({p:95,cls:'',n:'!',t:'المصاريف عدّت العهدة',s:'زيادة '+fmtMoney(spent-c)+' ج.م عن عهدة الشهر',go:'exp'});
    else if(c!==null&&c>0&&c-spent<c*0.2)out.push({p:55,cls:'warn',n:'%',t:'العهدة قربت تخلص',s:'باقي '+fmtMoney(c-spent)+' ج.م بس',go:'exp'});
    else if(c===null&&spent>0)out.push({p:30,cls:'info',n:'؟',t:'لسه محددتش عهدة الشهر ده',s:'اتصرف '+fmtMoney(spent)+' ج.م',go:'exp'});
  }catch(e){}
  return out.sort((a,b)=>b.p-a.p).slice(0,3);
}
function maybeAttn(){
  if(attnDone||!ready||!loaded||!$('lockScreen').hidden||!$('login_screen').hidden)return;
  attnDone=true;
  const list=attnItems();if(!list.length)return;
  $('attnList').replaceChildren(...list.map(x=>{
    const b=btn('',()=>{$('attn').hidden=true;const t=document.querySelector('[data-go='+x.go+']');t&&t.click()},'attnrow '+x.cls);
    const ab=el('span','ab',String(x.n)),tx=el('span');tx.append(el('b',null,x.t),el('span','s',x.s));b.append(ab,tx);return b;
  }));
  $('attn').hidden=false;
}
$('attnClose').onclick=()=>$('attn').hidden=true;
$('attn').onclick=e=>{if(e.target===$('attn'))$('attn').hidden=true};

/* ===== تصدير المصاريف ===== */
const xe=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const colL=n=>String.fromCharCode(65+n);
const crcT=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function zipStore(files){
  const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  const u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>>24)&255];
  for(const f of files){
    const nm=enc.encode(f.name),data=enc.encode(f.data),crc=crc32(data),sz=data.length;
    const lh=Uint8Array.from([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(sz),...u32(sz),...u16(nm.length),...u16(0)]);
    parts.push(lh,nm,data);cen.push({nm,crc,sz,off});off+=lh.length+nm.length+sz;
  }
  let csz=0;const cs=[];
  for(const c of cen){const h=Uint8Array.from([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c.crc),...u32(c.sz),...u32(c.sz),...u16(c.nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(c.off)]);cs.push(h,c.nm);csz+=h.length+c.nm.length}
  const end=Uint8Array.from([0x50,0x4b,5,6,...u16(0),...u16(0),...u16(cen.length),...u16(cen.length),...u32(csz),...u32(off),...u16(0)]);
  const all=[...parts,...cs,end],out=new Uint8Array(all.reduce((a,b)=>a+b.length,0));let q=0;for(const b of all){out.set(b,q);q+=b.length}return out;
}
function sheetXml(rows,fmt){
  let x='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><cols><col min="1" max="4" width="22" customWidth="1"/></cols><sheetData>';
  rows.forEach((r,ri)=>{
    x+='<row r="'+(ri+1)+'">';
    r.forEach((c,ci)=>{
      const ref=colL(ci)+(ri+1),st=ri===0?' s="1"':'';
      if(c&&typeof c==='object'&&c.f)x+='<c r="'+ref+'"'+st+'><f>'+xe(c.f)+'</f><v>'+c.v+'</v></c>';
      else if(typeof c==='number')x+='<c r="'+ref+'"'+st+'><v>'+c+'</v></c>';
      else if(c!==''&&c!=null)x+='<c r="'+ref+'" t="inlineStr"'+st+'><is><t>'+xe(c)+'</t></is></c>';
    });
    x+='</row>';
  });
  return x+'</sheetData></worksheet>';
}
function xlsxBytes(sheets){
  const files=[
    {name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'},
    {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
    {name:'xl/workbook.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xe(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'},
    {name:'xl/_rels/workbook.xml.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
    {name:'xl/styles.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'},
    ...sheets.map((s,i)=>({name:'xl/worksheets/sheet'+(i+1)+'.xml',data:sheetXml(s.rows)}))
  ];
  return zipStore(files);
}
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
function deliverFile(name,u8,mime){
  const A=window.AndroidApp,vc=A&&A.versionCode?+A.versionCode():0;
  if(A&&vc>=21&&A.saveB64){if(A.saveB64(name,b64(u8))){toast('اتحفظ في التنزيلات: '+name);return}toast('تعذر الحفظ');return}
  if(A&&A.save&&mime==='text/csv'){if(A.save(name,new TextDecoder().decode(u8))){toast('اتحفظ في التنزيلات: '+name);return}toast('تعذر الحفظ');return}
  if(A){toast('حدّث الـAPK لآخر نسخة عشان التصدير');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([u8],{type:mime}));a.download=name;document.body.append(a);a.click();a.remove();toast('اتحمّل: '+name);
}
function exportExp(month,fmt){
  const list=exps().filter(i=>!month||String(i.date||'').startsWith(month)).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const months=[...new Set([...list.map(i=>String(i.date||'').slice(0,7)),...[...items.values()].filter(v=>v.kind==='cust'&&(!month||v.month===month)).map(v=>v.month)])].filter(Boolean).sort();
  const head=['التاريخ','المكان','المبلغ','ملاحظة'],rows=list.map(i=>[String(i.date||''),i.place||'',+i.amount||0,i.note||'']);
  const total=rows.reduce((a,r)=>a+r[2],0);
  const sum=[['الشهر','العهدة','المصاريف','الباقي']];
  for(const m of months){const sp=list.filter(i=>String(i.date||'').startsWith(m)).reduce((a,i)=>a+(+i.amount||0),0),c=custOf(m);sum.push([m,c===null?'':c,sp,c===null?'':c-sp])}
  const tag=month||'all';
  if(fmt==='csv'){
    const q=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
    const lines=[head,...rows,['','الإجمالي',total,''],[],...sum].map(r=>r.map(q).join(','));
    deliverFile('mader-expenses-'+tag+'.csv',new TextEncoder().encode('\ufeff'+lines.join('\r\n')),'text/csv');return;
  }
  const s1=[head,...rows,['','الإجمالي',{f:'SUM(C2:C'+(rows.length+1)+')',v:total},'']];
  const s2=sum.map((r,i)=>i&&r[1]!==''?[r[0],r[1],r[2],{f:'B'+(i+1)+'-C'+(i+1),v:r[3]}]:r);
  deliverFile('mader-expenses-'+tag+'.xlsx',xlsxBytes([{name:'المصاريف',rows:s1},{name:'العهدة',rows:s2}]),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
$('expExport').onclick=()=>{$('exSheet').hidden=false};
$('exClose').onclick=()=>$('exSheet').hidden=true;
$('exSheet').onclick=e=>{if(e.target===$('exSheet'))$('exSheet').hidden=true};
$('exMX').onclick=()=>{$('exSheet').hidden=true;exportExp(expMonth,'xlsx')};
$('exMC').onclick=()=>{$('exSheet').hidden=true;exportExp(expMonth,'csv')};
$('exAX').onclick=()=>{$('exSheet').hidden=true;exportExp('','xlsx')};
$('exAC').onclick=()=>{$('exSheet').hidden=true;exportExp('','csv')};

$('logoutAll').onclick=async()=>{
  if($('logoutAll').dataset.sure!=='1'){$('logoutAll').dataset.sure='1';$('logoutAll').textContent='تأكيد: اخرج من كل الأجهزة';setTimeout(()=>{$('logoutAll').dataset.sure='';$('logoutAll').textContent='خروج من كل الأجهزة'},5000);return}
  $('logoutAll').disabled=true;
  try{await sb.auth.signOut({scope:'global'})}catch(e){}
  try{window.AndroidApp&&window.AndroidApp.sync('[]');localStorage.removeItem(LK);localStorage.removeItem(LA)}catch(e){}
  return endSession();
};
async function users(body){
  const{data,error}=await sb.functions.invoke('users',{body});
  if(error||!data)throw new Error('خدمة المستخدمين مش شغالة. اتأكد إنك عملت خطوات الإعداد.');
  if(data.error)throw new Error(data.error);
  return data;
}
async function loadUsers(){
  try{
    const{users:list}=await users({action:'list'});
    $('userList').replaceChildren(...list.map(u=>{
      const row=el('div','sec'),name=el('span','num',u.email);name.style.cssText='min-width:0;overflow-wrap:anywhere';row.append(name);
      if(u.role==='admin')row.append(el('span','muted','مدير'));
      else{const b=btn('مسح',async()=>{
        if(b.textContent==='مسح'){b.textContent='تأكيد المسح';return}
        b.disabled=true;
        try{await users({action:'remove',email:u.email});toast('المستخدم اتمسح');loadUsers()}catch(e){$('uErr').textContent=e.message;b.disabled=false}
      });row.append(b)}
      return row;
    }));
    $('uErr').textContent='';
  }catch(e){$('uErr').textContent=e.message}
}
$('uAdd').onclick=async()=>{
  $('uErr').textContent='';$('uAdd').disabled=true;
  try{await users({action:'add',email:$('uEmail').value,password:$('uPass').value});$('uEmail').value='';$('uPass').value='';toast('المستخدم اتضاف');loadUsers()}
  catch(e){$('uErr').textContent=e.message}
  $('uAdd').disabled=false;
};
/* رقم التليفون: بنسأل مرة واحدة للي سجل بجوجل أو قبل كده */
function askPhone(session){
  const u=session&&session.user;if(!u)return;
  const key='mader_phone_'+u.id;
  try{if(localStorage.getItem(key)||(u.user_metadata&&u.user_metadata.phone))return}catch(e){return}
  setTimeout(()=>{$('phoneIn').value='';$('phoneErr').textContent='';$('phoneSheet').hidden=false},1500);
  const done=()=>{try{localStorage.setItem(key,'1')}catch(e){}$('phoneSheet').hidden=true};
  $('phoneSkip').onclick=done;
  $('phoneForm').onsubmit=async ev=>{
    ev.preventDefault();const p=cleanPhone($('phoneIn').value);
    if(!phoneOk(p)){$('phoneErr').textContent='اكتب رقم تليفون صحيح (أرقام بس).';return}
    try{await sb.auth.updateUser({data:{phone:p}});await sb.rpc('my_set_phone',{p})}catch(x){}
    done();toast('اتحفظ الرقم');
  };
}
async function loadSignups(announce){
  try{
    const[{data:rows,error},{data:unseen}]=await Promise.all([sb.rpc('list_signups'),sb.rpc('signups_unseen')]);
    if(error||!rows)return;
    $('signupBadge').hidden=!unseen;$('signupBadge').textContent=unseen||'';
    if(announce&&unseen)toast(unseen+' مستخدم جديد سجّل');
    $('signupList').replaceChildren(...(rows.length?rows.map(r=>{
      const c=el('div','item glass');
      const d=new Date(r.created_at);
      c.append(el('strong','',r.email||'بدون إيميل'));
      const ph=r.phone?el('a','',r.phone):el('span','muted','مفيش رقم');if(r.phone){ph.href='tel:'+r.phone;ph.dir='ltr'}
      c.append(ph,el('span','muted',(r.provider==='google'?'Google':'بالإيميل')+' · '+d.toLocaleDateString('ar-EG')+(r.seen?'':' · جديد')));
      return c;
    }):[empty('لسه حد ما سجّلش.')]));
  }catch(e){}
}
$('signupBox').addEventListener('toggle',()=>{if($('signupBox').open){loadSignups(false);sb.rpc('mark_signups_seen').then(()=>{$('signupBadge').hidden=true})}});
const showLogin=()=>{hideSplash();$('auth_screen').hidden=false;bot.start()};
let fast=false;
try{
  const t=JSON.parse(localStorage.getItem('sb-tijqzopxymlyiroyuhjz-auth-token')||'null');
  if(t&&t.user&&t.user.id&&!expired()){fast=true;uid=t.user.id;userEmail=t.user.email||'';hideSplash();$('app').hidden=$('nav').hidden=false;start();
    sb.rpc('is_admin').then(a=>{if(a.data===true){$('admin').hidden=false;loadUsers()}})}
}catch(e){}
sb.auth.getSession().then(async({data})=>{
  if(!data.session){if(fast){uid=null;await endSession()}else showLogin();return}
  if(expired()){await sb.auth.signOut({scope:'local'});if(fast)location.reload();else showLogin();return}
  userEmail=data.session.user?.email||userEmail;
  if($('acctMenuEmail')){$('acctMenuEmail').textContent=userEmail;$('acctMenuEmail').hidden=!userEmail}
  if($('meEmail')){$('meEmail').textContent=userEmail;$('meEmail').hidden=!userEmail;$('meStore').hidden=!!userEmail}
  if(!fast)enter(data.session)
}).catch(()=>{if(!fast)showLogin()});
/* المساعد: بيبحث في مكتبة الأوامر ويرد بالأمر والخطوات. محفوظ على الجهاز بس، مفيش إرسال لأي سيرفر */
const BOT_KEY=KEY+'_bot';
let botLog=[];
try{const raw=localStorage.getItem(BOT_KEY);if(raw){const arr=JSON.parse(raw);if(Array.isArray(arr))botLog=arr.slice(-60)}}catch(e){}
const botSave=()=>{try{localStorage.setItem(BOT_KEY,JSON.stringify(botLog.slice(-60)))}catch(e){}};
const botNorm=x=>String(x||'').toLowerCase().replace(/[\u064B-\u0652]/g,'');
function botFind(q){
  const words=botNorm(q).split(/[\s,،؟?.!]+/).filter(w=>w.length>=2);
  if(!words.length)return[];
  const scored=[];
  for(const it of CMDS){
    const hay=botNorm([it.t,it.d,it.c,it.g].join(' '));
    let sc=0;for(const w of words)if(hay.includes(w))sc++;
    if(sc)scored.push({it,sc});
  }
  return scored.sort((a,b)=>b.sc-a.sc).slice(0,2).map(x=>x.it);
}
function botAnswer(q){
  const hits=botFind(q);
  if(!hits.length)return{text:'ملقتش حاجة قريبة من «'+q+'». جرّب كلمة تانية، أو اكتب المشكلة بالتفصيل وأنا أسجّلها عندنا.'};
  return{items:hits.map(it=>({t:it.t,c:it.c,d:it.d,steps:(it.steps||[]).slice(0,6)}))};
}
function botInline(s){
  const parts=[];const re=/\*\*([^*]+)\*\*|`([^`]+)`/g;let last=0,m;
  while((m=re.exec(s))){
    if(m.index>last)parts.push(document.createTextNode(s.slice(last,m.index)));
    parts.push(m[1]!==undefined?el('b','',m[1]):el('code','',m[2]));
    last=re.lastIndex;
  }
  if(last<s.length)parts.push(document.createTextNode(s.slice(last)));
  return parts;
}
function botFmt(t){
  const out=[],lines=String(t||'').split('\n');const LI=/^\s*([-*]|\d+[.)])\s+/;
  let i=0,para=[];
  const flush=()=>{if(para.length){const p=el('p');p.append(...botInline(para.join('\n')));out.push(p);para=[]}};
  while(i<lines.length){
    const ln=lines[i];
    if(/^\s*```/.test(ln)){
      flush();const code=[];i++;
      while(i<lines.length&&!/^\s*```/.test(lines[i])){code.push(lines[i]);i++}
      i++;const pre=el('pre','botpre');pre.textContent=code.join('\n');out.push(pre);continue;
    }
    const h=ln.match(/^#{1,3}\s+(.*)/);
    if(h){flush();const b=el('p');b.append(el('b','',h[1]));out.push(b);i++;continue}
    if(LI.test(ln)){
      flush();const ordered=/^\s*\d/.test(ln);
      const list=document.createElement(ordered?'ol':'ul');list.className='botlist';
      while(i<lines.length&&LI.test(lines[i])){
        const li=document.createElement('li');li.append(...botInline(lines[i].replace(LI,'')));
        list.append(li);i++;
      }
      out.push(list);continue;
    }
    if(!ln.trim()){flush();i++;continue}
    para.push(ln);i++;
  }
  flush();
  return out;
}
function botRender(){
  const box=$('botMsgs');if(!box)return;box.replaceChildren();
  if(!botLog.length)box.append(el('p','muted','اكتب سؤالك تحت، مثلاً: قفل USB، أو ping، أو فحص الملفات.'));
  for(const m of botLog){
    if(m.role==='user'){
      const u=el('div','botu');
      if(m.img){const im=document.createElement('img');im.className='botimg';im.alt='صورة مرفقة';im.src=m.img;u.append(im)}
      if(m.text)u.append(el('div','',m.text));
      box.append(u);continue;
    }
    const wrap=el('div','bota');
    if(m.text){for(const n of botFmt(m.text))wrap.append(n)}
    for(const it of m.items||[]){
      const card=el('div','botcard');
      card.append(el('b','',it.t));
      if(it.c)card.append(el('code','',it.c));
      if(it.d)card.append(el('p','muted',it.d));
      if(it.steps&&it.steps.length){const ol=document.createElement('ol');for(const st of it.steps)ol.append(el('li','',st.h?st.h+': '+(st.d||''):(st.d||'')));card.append(ol)}
      wrap.append(card);
    }
    box.append(wrap);
  }
  box.scrollTop=box.scrollHeight;
}
/* ---- صور: اختيار من الجهاز أو كاميرا، وتصغير قبل الحفظ ---- */
let botImg=null;
function botPickFile(f){
  if(!f)return;
  const url=URL.createObjectURL(f);const img=new Image();
  img.onload=()=>{
    const sc=Math.min(1,640/Math.max(img.width,img.height));
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(img.width*sc));c.height=Math.max(1,Math.round(img.height*sc));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    botImg=c.toDataURL('image/jpeg',0.7);
    $('botPrevImg').src=botImg;$('botPrev').hidden=false;
    URL.revokeObjectURL(url);
  };
  img.onerror=()=>{URL.revokeObjectURL(url);toast('الصورة دي مش مدعومة')};
  img.src=url;
}
$('botCam').onclick=()=>$('botFileCam').click();
$('botPick').onclick=()=>$('botFile').click();
$('botFileCam').onchange=e=>{botPickFile(e.target.files[0]);e.target.value=''};
$('botFile').onchange=e=>{botPickFile(e.target.files[0]);e.target.value=''};
$('botNew').onclick=()=>{botLog=[];botSave();botRender();$('botInp').focus()};
$('botPrevX').onclick=()=>{botImg=null;$('botPrev').hidden=true};

$('botForm').onsubmit=async e=>{
  e.preventDefault();
  const q=$('botInp').value.trim().slice(0,120);
  if(!q&&!botImg)return;
  const img=botImg;botImg=null;$('botPrev').hidden=true;
  $('botInp').value='';
  botLog.push({role:'user',text:q,img:img||undefined});
  if(img)botLog.push({role:'bot',text:'استلمت الصورة. المساعد حالياً بيقرأ الكلام بس، فلو فيها رسالة خطأ اكتبها هنا.',items:[]});
  const qq=q||'صورة مرفقة';
  const local=botAnswer(qq);
  botSave();botRender();
  /* لو فيه نت والمستخدم مسجل: الـAI بيرد، ولو وقع نرجع لمكتبة الأوامر */
  if(navigator.onLine&&uid){
    const ctx=botFind(qq).slice(0,1).map(it=>[it.t,it.c,it.d,(it.steps||[]).map(x=>x.h+': '+(x.d||'')).join(' | ')].filter(Boolean).join('\n'));
    botLog.push({role:'bot',text:'بفكر في الرد...',items:[],pending:true});botRender();
    try{
      const{data,error}=await sb.functions.invoke('chat',{body:{q:qq,ctx}});
      botLog=botLog.filter(m=>!m.pending);
      if(!error&&data&&data.text){botLog.push({role:'bot',text:data.text,items:[]});botSave();botRender();return}
      botLog.push({role:'bot',text:(data&&data.error)||'المساعد مش متاح دلوقتي. ده ردّي من مكتبة الأوامر:',items:local.items||[]});
    }catch(err){
      botLog=botLog.filter(m=>!m.pending);
      botLog.push({role:'bot',text:'المساعد مش متاح دلوقتي. ده ردّي من مكتبة الأوامر:',items:local.items||[]});
    }
    botSave();botRender();return;
  }
  botLog.push({role:'bot',text:local.text||'',items:local.items||[]});
  botSave();botRender();
};


})();
