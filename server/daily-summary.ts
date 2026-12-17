// Supabase Edge Function: daily-summary
// بيبعت ملخص يومي على واتساب عن طريق WhatsApp Cloud API (رسالة Template).
// بيتشغّل من Supabase Cron (pg_cron) مرة كل يوم. الأسرار كلها في Secrets مش هنا.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const cairo = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(d); // YYYY-MM-DD
const days = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
const money = (n: number) => Math.round(n).toLocaleString('en-US');

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('DAILY_SECRET')) return new Response('no', { status: 401 });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: rows, error } = await db.from('items').select('id,data');
  if (error) return new Response('db error', { status: 500 });

  const now = new Date();
  const today = cairo(now), ym = today.slice(0, 7);
  const dlYm = cairo(new Date(now.getTime() - 864e5)).slice(0, 7); // التحميلات بتتصفّر يوم 2
  const items = rows.map((r) => r.data).filter(Boolean);

  const lines = items.filter((v) => v.kind === 'line' && v.due);
  const late = lines.filter((v) => days(v.due, today) < 0);
  const soon = lines.filter((v) => days(v.due, today) >= 0 && days(v.due, today) <= Math.max(+v.before || 0, 0));
  const dl = items.filter((v) => v.kind === 'dl');
  const dlBranches = [...new Set(dl.filter((v) => v.done !== dlYm).map((v) => v.branch))];
  const spent = items.filter((v) => v.kind === 'exp' && String(v.date ?? '').startsWith(ym)).reduce((a, v) => a + (+v.amount || 0), 0);
  const cust = items.find((v) => v.kind === 'cust' && v.month === ym);

  const parts = [
    late.length ? `متأخر ${late.length}: ${late.slice(0, 3).map((v) => v.name).join('، ')}` : 'مفيش متأخر',
    soon.length ? `قرب يتجدد ${soon.length}: ${soon.slice(0, 3).map((v) => v.name).join('، ')}` : 'مفيش حاجة قربت',
    dlBranches.length ? `تحميلات لسه ${dlBranches.length} فرع` : 'التحميلات كلها خلصت',
    `مصاريف الشهر ${money(spent)} ج.م` + (cust ? ` والباقي من العهدة ${money(+cust.amount - spent)} ج.م` : ''),
  ];
  // قيود واتساب على متغيرات الـTemplate: من غير سطور جديدة
  const text = parts.join(' | ').replace(/\s+/g, ' ').slice(0, 900);

  const res = await fetch(`https://graph.facebook.com/v21.0/${Deno.env.get('WA_PHONE_ID')}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('WA_TOKEN')}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: Deno.env.get('WA_TO'),
      type: 'template',
      template: {
        name: Deno.env.get('WA_TEMPLATE') ?? 'daily_summary',
        language: { code: 'ar' },
        components: [{ type: 'body', parameters: [{ type: 'text', text }] }],
      },
    }),
  });
  return new Response(await res.text(), { status: res.status });
});
