// دالة الشات: بتستقبل سؤال المستخدم وتكلم Groq. المفتاح في Secret اسمه GROQ_API_KEY ومايتحطش هنا.
// الدالة بتتطلب تسجيل دخول (JWT من Supabase) تلقائياً.
const SYSTEM = `أنت مساعد فني لمسؤول IT في فروع. جاوب بالعربي المصري، باختصار، بخطوات واضحة.
ركّز على: Windows، CMD، PowerShell، Group Policy، الشبكات، الطابعات، الفلاشات، الراوتر.
لو السؤال خارج الـIT قول بلطف إنك مساعد IT بس.
لو مش متأكد من الحل قول ده، ومتخترعش أوامر.`;

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const key = Deno.env.get("GROQ_API_KEY");
  if (!key) return Response.json({ error: "المساعد مش مظبوط على السيرفر" }, { status: 500 });
  let body: { q?: string; ctx?: string[] };
  try { body = await req.json(); } catch { return Response.json({ error: "طلب غلط" }, { status: 400 }); }
  const q = String(body.q || "").trim().slice(0, 500);
  if (!q) return Response.json({ error: "اكتب سؤالك" }, { status: 400 });
  const ctx = Array.isArray(body.ctx) ? body.ctx.slice(0, 3).map((x) => String(x).slice(0, 800)) : [];
  const messages = [
    { role: "system", content: SYSTEM },
    ...(ctx.length ? [{ role: "system", content: "مرجع من مكتبة الأوامر عندنا:\n" + ctx.join("\n---\n") }] : []),
    { role: "user", content: q },
  ];
  try {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages, max_tokens: 500, temperature: 0.2 }),
    });
    if (r.status === 429) return Response.json({ error: "المساعد مشغول دلوقتي، جرب بعد شوية." }, { status: 429 });
    if (!r.ok) return Response.json({ error: "المساعد مش متاح دلوقتي." }, { status: 502 });
    const j = await r.json();
    const text = j?.choices?.[0]?.message?.content || "";
    return Response.json({ text });
  } catch {
    return Response.json({ error: "تعذر الوصول للمساعد. اتأكد من النت." }, { status: 502 });
  }
});
