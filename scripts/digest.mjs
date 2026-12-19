// تقرير واتساب يومي: باقات قربت تتجدد، تحميلات لسه متعملتش، ومصاريف أول وآخر يوم في الشهر.
// بيشتغل على GitHub Actions بس. المفاتيح بتيجي من Secrets، ومفيش حاجة سرية هنا.
const SUPABASE_URL='https://tijqzopxymlyiroyuhjz.supabase.co';
const WS='main';

// الوقت بتوقيت القاهرة
const cairoNow=()=>new Date(Date.now()+2*3600*1000);
const ymd=d=>d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0');
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d))};
const daysTo=(s,now=cairoNow())=>Math.round((parse(s)-parse(ymd(now)))/86400000);
const money=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:2});

/* يبني نص الرسالة من الصفوف. الدالة دي pure عشان نقدر نختبرها بدون شبكة */
export function buildMessage(rows, now=cairoNow()){
  const today=ymd(now);
  const ym=ymd(now).slice(0,7); // التحميلات بتتصفّر أول كل شهر زي التطبيق
  const items=rows.map(r=>r.data).filter(Boolean);
  const lines=[];

  // مصاريف اليوم: كل مصروف واتصرف فين، والإجمالي في آخر الرسالة
  const todayExps=items.filter(i=>i.kind==='exp'&&String(i.date||'')===today);
  const todayTotal=todayExps.reduce((s,i)=>s+Number(i.amount||0),0);
  lines.push('*مصاريف اليوم*');
  lines.push(todayExps.length?todayExps.map(i=>`- ${i.place||'بدون مكان'}: ${money(i.amount)} ج.م`).join('\n'):'- مفيش');
  lines.push(`*إجمالي اليوم: ${money(todayTotal)} ج.م*`,'');
  const renew=items.filter(i=>i.kind==='line'&&i.due&&daysTo(i.due,now)===1);
  lines.push('*باقات هتتجدد بكرة*');
  lines.push(renew.length?renew.slice(0,5).map(i=>`- ${i.name||'باقة'} (${i.operator||''}) ${i.due}`).join('\n')+(renew.length>5?`\n- و${renew.length-5} تانيين`:''):'- مفيش');

  const dls=items.filter(i=>i.kind==='dl'&&i.done!==ym);
  lines.push('','*تحميلات لسه متعملتش*');
  lines.push(dls.length?dls.slice(0,8).map(i=>`- ${i.branch||''}: ${i.name||''}`).join('\n')+(dls.length>8?`\n- و${dls.length-8} تانيين`:''):'- كله اتعمل ✓');

  // العهدة ناقص مصاريف الشهر = الباقي (العهدة = المبلغ + المرحّل من الشهر اللي فات)
  const thisMonth=today.slice(0,7);
  const cust=items.filter(i=>i.kind==='cust'&&i.month===thisMonth);
  const custody=cust.reduce((s,i)=>s+Number(i.amount||0)+Number(i.carry||0),0);
  const monthTotal=items.filter(i=>i.kind==='exp'&&String(i.date||'').startsWith(thisMonth)).reduce((s,i)=>s+Number(i.amount||0),0);
  lines.push(`*عهدة ${money(custody)} - مصاريف الشهر ${money(monthTotal)} = الباقي ${money(custody-monthTotal)} ج.م*`);
  // من غير أسطر فاضية، عشان واتساب ما يقسمش الرسالة
  return lines.filter((l,i,a)=>!(l==='' && (i===0||a[i-1]===''))).join('\n');
}

async function fetchRows(key){
  const res=await fetch(`${SUPABASE_URL}/rest/v1/items?select=id,data&ws=eq.${WS}`,{
    headers:{apikey:key,Authorization:'Bearer '+key}
  });
  if(!res.ok) throw new Error('Supabase '+res.status);
  return res.json();
}

async function sendWhatsApp(phone,key,text){
  const url=`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(key)}`;
  if(url.length>1900)console.log('تحذير: الرابط طويل ('+url.length+' حرف) والرسالة ممكن تتقص');
  const res=await fetch(url);
  const body=await res.text();
  // CallMeBot بيرجع 200 حتى لو الرسالة اترفضت، فبنبص على نص الرد
  // ومنطبعش الأرقام ولا المفتاح في اللوج (الريبو عام)
  // نشيل نص الرسالة اللي CallMeBot بيعيده، ونحوّل الـHTML لنص عادي، عشان نعرف السبب بس
  const plain=body.replace(/<p>Text to send:[\s\S]*?(<\/p>|$)/i,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  const safe=plain.replace(/\d/g,'*').slice(0,200);
  if(!res.ok||/invalid|not allowed|not activated|error|wrong|incorrect|denied/i.test(body)){
    throw new Error('CallMeBot '+res.status+' رد: '+safe);
  }
  console.log('CallMeBot '+res.status+' رد: '+safe);
}

async function main(){
  const dry=process.env.DRY_RUN==='1';
  const sbKey=process.env.SUPABASE_SERVICE_KEY, phone=process.env.CALLMEBOT_PHONE, cmKey=process.env.CALLMEBOT_KEY;
  if(!sbKey) throw new Error('SUPABASE_SERVICE_KEY مش موجود');
  const rows=await fetchRows(sbKey);
  // تاريخ اختياري للتشغيل اليدوي (YYYY-MM-DD)، وإلا بيستخدم النهارده
  const rd=(process.env.REPORT_DATE||'').trim();
  const when=/^\d{4}-\d\d-\d\d$/.test(rd)?(()=>{const[y,m,d]=rd.split('-').map(Number);return new Date(Date.UTC(y,m-1,d,20))})():cairoNow();
  const text=buildMessage(rows,when);
  // ما نطبعش محتوى الرسالة في اللوج: الريبو عام والسجلات بتبان للكل
  if(dry){console.log('dry run: الرسالة اتبنت بطول '+text.length+' حرف، ومتبعتتش');return}
  if(!phone||!cmKey) throw new Error('CALLMEBOT_PHONE أو CALLMEBOT_KEY مش موجود');
  await sendWhatsApp(phone,cmKey,'📋 تقرير Mader\n'+text);
  console.log('اتبعت التقرير');
}

if(import.meta.url===`file://${process.argv[1]}`||process.argv[1]?.endsWith('digest.mjs')){
  main().catch(e=>{console.error(e.message);process.exit(1)});
}
