# إعداد المساعد وملخص واتساب

مفيش أي مفتاح أو رقم تليفون هنا. كل الأسرار بتتحط في Supabase → Edge Functions → Secrets.

## 1) المساعد الذكي («اسأل شبكتي»)
1. خد مفتاح API من console.anthropic.com (بيتحاسب حسب الاستخدام، وبتحط عليه حد صرف).
2. Supabase → Edge Functions → Create function باسم `assistant` → الزق محتوى `assistant.ts` → Deploy.
3. Secrets → ضيف `ANTHROPIC_API_KEY` = المفتاح. (اختياري: `ASSISTANT_MODEL`).
4. افتح التطبيق → الرئيسية → «✦ اسأل شبكتي».
بيروح للمساعد: خطوطك وأرقامها وأجهزة AnyDesk (الرقم و IP) والتحميلات ومصاريف الشهرين. مفيش باسوردات.

## 2) ملخص واتساب اليومي
1. في Meta for Developers اعمل App من نوع Business وفعّل WhatsApp، وخد: Phone number ID والـTemporary/Permanent access token.
2. اعمل Message Template اسمه `daily_summary` (Category: Utility، اللغة: العربية) وجسمه: `ملخص شبكتي النهاردة: {{1}}` وانتظر الموافقة.
3. Supabase → Edge Functions → `daily-summary` → الزق `daily-summary.ts` → Deploy، وقفل خيار «Verify JWT».
4. Secrets: `WA_TOKEN`، `WA_PHONE_ID`، `WA_TO` (رقمك بالصيغة الدولية من غير +)، `WA_TEMPLATE` (لو اسم تاني)، `DAILY_SECRET` (أي كلمة سر طويلة).
5. شغّل الجدولة (SQL Editor) بعد ما تفعّل pg_cron و pg_net من Database → Extensions:

```sql
select cron.schedule('shabakti-daily', '0 7 * * *', $$
  select net.http_post(
    url := 'https://tijqzopxymlyiroyuhjz.supabase.co/functions/v1/daily-summary',
    headers := '{"x-cron-secret":"حط-نفس-DAILY_SECRET-هنا"}'::jsonb
  )
$$);
```
الساعة 7 UTC = 9 الصبح بتوقيت القاهرة الشتوي (10 صيفي).
اختبار فوري: Edge Functions → daily-summary → Test وابعت الهيدر `x-cron-secret`.
