# النشر على Google Play: التوقيع والأذونات

## 1) التوقيع (Play App Signing)
جوجل بتحتفظ بمفتاح التوقيع النهائي، وإنت بترفع الـAAB موقّع بـ**مفتاح رفع (upload key)** منفصل. لو ضاع مفتاح الرفع، جوجل بتسمح تطلب مفتاح رفع جديد من Play Console، وده معمول عشان كده.

**خطوات لمرة واحدة** (كلها على GitHub: Settings ← Secrets and variables ← Actions ← New repository secret):

| اسم السر | القيمة |
|---|---|
| `UPLOAD_KEYSTORE_B64` | محتوى ملف `upload.b64` (اتبعتلك) |
| `UPLOAD_KEYSTORE_PASSWORD` | الباسورد اللي في `secrets-to-add.txt` |
| `UPLOAD_KEY_ALIAS` | `upload` |
| `KEYSTORE_B64` | محتوى مفتاح توقيع APK الحالي بصيغة Base64؛ مطلوب عشان إخراج نسخة APK قابلة للتحديث فوق النسخة المنشورة. |
| `KEYSTORE_PASSWORD` | كلمة سر مفتاح الـAPK الحالي (اللي في `keystore-secret.txt`). **ضروري عشان بناء الـAPK يكمل**، لأن الباسورد اتشال من الكود. |

رقم الإصدار واسم الإصدار مصدرهما `version.json`: زوّد `apk.code` عند كل إصدار جديد، وحدّث `v` عند تغيير النسخة الظاهرة. بناء APK يرفض نشر رقم أقل من أو يساوي رقم أحدث APK. استخدم الرقم نفسه عند تجهيز AAB، ويجب أن يكون أعلى من آخر إصدار رفعته إلى Play Console.

بعدها: Actions ← **Build AAB for Google Play** ← Run workflow. الملف بيظهر في Artifacts باسم `shabakti-aab` (14 يوم).

**في Play Console:** أنشئ التطبيق باسم الحزمة `com.shabakti.it` (ما بيتغيرش)، وفعّل **Play App Signing** (الافتراضي)، وارفع الـAAB كـInternal testing الأول.

> مهم: توقيع جوجل مختلف عن توقيع الـAPK اللي مثبّته دلوقتي. لما تنزّل النسخة من Play فوق نسخة الـAPK لازم تمسح القديمة الأول. بياناتك على Supabase مش بتضيع.

## 2) إذن `SYSTEM_ALERT_WINDOW` (العرض فوق التطبيقات)
**بيستخدمه إيه:** ميزة اختيارية بتعرض دايرة صغيرة عايمة بتفتح قايمة فروعك وأجهزتك (AnyDesk) من فوق أي تطبيق، عشان تنتقل بين الأجهزة (سيرفر ← POS ← KDS) بدون الرجوع للتطبيق.

**ليه ضروري:** الميزة نفسها مبنية عليه. بدونه مفيش دايرة تظهر فوق AnyDesk.

**اللي بيحمي المستخدم:**
- مش مفعّل تلقائي: المستخدم بيشغّله من حسابي، والنظام بيفتح له شاشة السماح.
- بيرسم واجهة التطبيق نفسها بس، مبيقراش ولا بيسجّل أي حاجة من التطبيقات التانية.
- بيتقفل بالسحب للأسفل، وإشعار دايم ظاهر طول ما هو شغال.

**نص التبرير (للصق في أي نموذج تطلبه جوجل):**
> The app offers an optional floating shortcut bubble that lets an IT administrator jump between remote-support sessions (AnyDesk) for restaurant branch devices while another app is in the foreground. The overlay draws only the app's own UI, is enabled explicitly by the user from settings, shows a persistent notification, can be dismissed by dragging it away, and does not read or capture content from other apps.

**لو جوجل رفضته:** ممكن نشيل الميزة (الدايرة بس) وتفضل باقي خصائص التطبيق. قولي وأعمل PR لده.

## 3) إعلان الـForeground Service (`specialUse`)
الدايرة بتشتغل في Foreground Service نوعه `specialUse`. جوجل بتطلب إعلان في Play Console ← App content ← Foreground service، وهي بتراجع الإعلان. المطلوب (حسب [صفحة جوجل](https://support.google.com/googleplay/android-developer/answer/13392821)):
- **وصف الميزة:** نفس نص الفقرة 2.
- **التأثير لو النظام أوقفها:** الدايرة بتختفي ويفتحها المستخدم تاني من التطبيق. مفيش فقد بيانات.
- **فيديو:** سجّل شاشة قصير: حسابي ← تشغيل الأيقونة ← السماح ← الخروج لتطبيق تاني ← الدايرة ← اختيار جهاز ← فتح AnyDesk ← سحب الدايرة للأسفل لقفلها. وارفعه على YouTube كـUnlisted وحط اللينك.
- **نوع الاستخدام:** Other (special use)، والـsubtype في الـManifest: «Floating shortcut bubble that launches AnyDesk sessions».
