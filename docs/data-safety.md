# إجابات نموذج Data safety (Google Play)

لينك سياسة الخصوصية المطلوب: `https://abdonaser122.github.io/shabakti-it/privacy.html`

**أسئلة عامة**
- هل التطبيق بيجمع أو بيشارك بيانات المستخدم؟ **نعم، بيجمع.**
- هل كل البيانات متشفّرة أثناء النقل؟ **نعم** (HTTPS فقط).
- هل المستخدم يقدر يطلب حذف بياناته؟ **نعم** (طلب على صفحة المشاكل، الرابط في السياسة).

**أنواع البيانات**

| النوع في النموذج | بنجمعه؟ | بنشاركه؟ | الغرض |
|---|---|---|---|
| Personal info ← Email address | نعم | لا | Account management, App functionality |
| Personal info ← Name | نعم | لا | App functionality (اسم العرض) |
| Personal info ← Phone number | نعم (أرقام الخطوط اللي بيدخلها المستخدم + رقم تليفون المستخدم عند التسجيل) | لا | App functionality, Account management |
| Photos and videos ← Photos | نعم، لو اختار صورة ملف شخصي | لا | App functionality (اختياري) |
| Financial info ← Other financial info | نعم (مصاريف وعهدة بيدخلها المستخدم) | لا | App functionality |
| App info and performance, Device IDs, Location, Contacts, Messages, Health, Web browsing | **لا** | — | — |

**ملاحظات للإجابة**
- «Shared» معناها نقل لطرف تالت لأغراضه هو. Supabase هنا **مزوّد خدمة بيعالج البيانات نيابةً عننا**، فبيتحسب **مش مشاركة** (Service provider). راجع تعريف جوجل قبل الإرسال.
- مفيش إعلانات ولا تحليلات ولا SDKs لطرف تالت.
- الحسابات بتتضاف من المسؤول ومفيش إنشاء حساب من جوه التطبيق حالياً، فمتطلب «حذف الحساب داخل التطبيق» مش بينطبق. لو فتحنا التسجيل الذاتي بعدين لازم نضيف زرار حذف حساب.

راجع النموذج في Play Console قبل الإرسال: جوجل بتعدّل الأسئلة أحياناً.
