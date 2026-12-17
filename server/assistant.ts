// Supabase Edge Function: assistant
// بيجاوب أسئلة صاحب التطبيق بالعربي من بياناته. المفتاح بيتحط كـ Secret في Supabase مش هنا.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { ...cors, 'Content-Type': 'application/json' } });

const SYSTEM = `انت مساعد داخل تطبيق "شبكتي" بتاع مسؤول IT بيدير فروع مطاعم ومخابز (KUFTA, REEM, LIL, Farooja, BAKERY/PREP).
جاوب بالعربي المصري، قصير ومباشر، وبس من البيانات اللي في الـ context. لو المعلومة مش موجودة قول "مش لاقيها في بياناتك" ومتخمنش.
البيانات: lines = خطوط وباقات (due = تاريخ التجديد، days_left = الأيام المتبقية والسالب يعني متأخر)، desks = أجهزة AnyDesk، downloads = تحميلات الشهر (done_this_month=false يعني لسه)، expenses = مصاريف الشهر ده والشهر اللي فات، custody = عهدة كل شهر (الباقي = العهدة - مجموع المصاريف).
احسب المجاميع بدقة. لو السؤال عن رقم أو ID اكتبه زي ما هو.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
  const { data: me } = await admin.auth.getUser(token);
  const email = me?.user?.email?.toLowerCase();
  if (!email) return reply({ error: 'سجّل دخول الأول' });
  const { data: m } = await admin.from('members').select('email');
  if (!m?.some((r) => r.email.toLowerCase() === email)) return reply({ error: 'الصلاحية للأعضاء بس' });

  const { question, context } = await req.json();
  const q = String(question ?? '').slice(0, 400);
  if (!q) return reply({ error: 'اكتب سؤال' });
  const ctx = JSON.stringify(context ?? {}).slice(0, 120000);

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: Deno.env.get('ASSISTANT_MODEL') ?? 'claude-sonnet-5-5',
      max_tokens: 700,
      system: SYSTEM,
      messages: [{ role: 'user', content: `البيانات:\n${ctx}\n\nالسؤال: ${q}` }],
    }),
  });
  if (!r.ok) return reply({ error: 'المساعد مش متاح دلوقتي (' + r.status + ')' });
  const j = await r.json();
  return reply({ answer: j.content?.map((c: { text?: string }) => c.text ?? '').join('').trim() });
});
