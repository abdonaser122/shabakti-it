/* مكتبة الأوامر: CMD و PowerShell و Group Policy. بيانات ثابتة بتتعرض وتتنسخ، مفيش تنفيذ على الموبايل. */
const CMD_CATS=[
  {id:'cmd',t:'CMD',s:'موجه الأوامر',ic:'term',g:'linear-gradient(135deg,#334155,#0f172a)',bar:'C:\\Windows\\System32\\cmd.exe',pr:'C:\\Users\\admin>'},
  {id:'ps',t:'PowerShell',s:'أوامر بوّر شيل',ic:'bolt',g:'linear-gradient(135deg,#2563eb,#1e3a8a)',bar:'Windows PowerShell',pr:'PS C:\\Users\\admin>'},
  {id:'gpo',t:'Group Policy',s:'سياسات المجموعة',ic:'shield',g:'linear-gradient(135deg,#7c3aed,#4c1d95)',bar:'C:\\Windows\\System32\\cmd.exe',pr:'C:\\Users\\admin>'}
];
const CMD_IC={
  term:'M4 5h16v14H4zM7 10l3 2-3 2M12 15h5',
  bolt:'M13 3L5 14h6l-1 7 8-11h-6z',
  shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  net:'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  sys:'M3 4h18v12H3zM8 20h8M12 16v4',
  disk:'M4 8c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8',
  list:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  tool:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12h2M3 12h2M12 3v2M12 19v2M17 7l1.5-1.5M5.5 18.5L7 17M17 17l1.5 1.5M5.5 5.5L7 7',
  usb:'M12 3v14M12 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 8l-3 3h6zM12 13l3-2',
  doc:'M6 3h9l4 4v14H6zM14 3v5h5',
  refresh:'M20 11a8 8 0 1 0-2 6M20 5v6h-6',
  print:'M7 9V4h10v5M6 17H4v-6h16v6h-2M7 14h10v6H7z',
  user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-4 4-6 8-6s8 2 8 6',
  power:'M12 3v9M6.5 6.5a8 8 0 1 0 11 0',
  lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  back:'M15 6l-6 6 6 6',
  stop:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 8l8 8'
};
const CMDS=[
/* ---------- CMD ---------- */
{id:'c1',cat:'cmd',t:'فحص الشبكة',c:'ping {} -t',ic:'term',p:{l:'عنوان IP أو موقع (مثال: 8.8.8.8 أو google.com)',def:'8.8.8.8'},d:'بيبعت طلبات للجهاز أو الموقع ويقيس الرد. -t بيخليه يكمل لحد ما توقفه بـ Ctrl+C.',ex:'Pinging 8.8.8.8 with 32 bytes of data:\nReply from 8.8.8.8: bytes=32 time=18ms TTL=117\nReply from 8.8.8.8: bytes=32 time=14ms TTL=117\n\nPing statistics for 8.8.8.8:\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)'},
{id:'c2',cat:'cmd',t:'إعدادات الشبكة',c:'ipconfig /all',ic:'net',d:'بيعرض الـIP والـDNS وعنوان الماك وبوابة الراوتر لكل كروت الشبكة.'},
{id:'c3',cat:'cmd',t:'تجديد الـIP',c:'ipconfig /release && ipconfig /renew',ic:'refresh',d:'بيسيب الـIP الحالي ويطلب واحد جديد من الراوتر. هتنقطع الشبكة ثواني.'},
{id:'c4',cat:'cmd',t:'مسح كاش DNS',c:'ipconfig /flushdns',ic:'refresh',d:'بيمسح الأسماء المحفوظة. مفيد لما موقع مش بيفتح أو بيفتح على عنوان قديم.',ex:'Windows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.'},
{id:'c5',cat:'cmd',t:'تتبع المسار',c:'tracert {}',ic:'net',p:{l:'عنوان IP أو موقع',def:'8.8.8.8'},d:'بيوريك كل راوتر بيعدي عليه الاتصال لحد الهدف، ومنه تعرف الانقطاع فين.'},
{id:'c6',cat:'cmd',t:'استعلام DNS',c:'nslookup {}',ic:'net',p:{l:'اسم الموقع',def:'google.com'},d:'بيجيب عنوان الـIP بتاع اسم موقع من سيرفر الـDNS.'},
{id:'c7',cat:'cmd',t:'المنافذ المفتوحة',c:'netstat -ano',ic:'list',d:'كل الاتصالات والمنافذ المفتوحة مع رقم العملية (PID) اللي ماسكة كل منفذ.'},
{id:'c8',cat:'cmd',t:'جدول ARP',c:'arp -a',ic:'list',d:'بيعرض الأجهزة اللي الجهاز اتعامل معاها على الشبكة مع عناوين الماك بتاعتها.'},
{id:'c9',cat:'cmd',t:'إعادة ضبط Winsock',c:'netsh winsock reset',ic:'refresh',d:'بيصلح مشاكل الشبكة المعقدة. لازم تشغل CMD كمسؤول وتعمل إعادة تشغيل بعده.'},
{id:'c10',cat:'cmd',t:'معلومات النظام',c:'systeminfo',ic:'sys',d:'نسخة الويندوز، الرام، تاريخ التثبيت، وآخر تشغيل للجهاز.'},
{id:'c11',cat:'cmd',t:'فحص ملفات النظام',c:'sfc /scannow',ic:'tool',d:'بيفحص ملفات الويندوز ويصلح التالف منها. يأخذ دقايق. شغله كمسؤول.'},
{id:'c12',cat:'cmd',t:'إصلاح صورة الويندوز',c:'DISM /Online /Cleanup-Image /RestoreHealth',ic:'tool',d:'بيصلح مخزن ملفات الويندوز. شغله كمسؤول وبعده كرر sfc /scannow.'},
{id:'c13',cat:'cmd',t:'فحص الهارد',c:'chkdsk {} /f',ic:'disk',p:{l:'اسم الدرايف (مثال: C:)',def:'C:'},d:'بيفحص القرص ويصلح أخطاء الملفات. لو الدرايف مستخدم هيطلب إعادة تشغيل.'},
{id:'c14',cat:'cmd',t:'قائمة العمليات',c:'tasklist',ic:'list',d:'كل البرامج والعمليات الشغالة دلوقتي مع الرقم والذاكرة.'},
{id:'c15',cat:'cmd',t:'إيقاف عملية',c:'taskkill /f /im {}',ic:'stop',p:{l:'اسم العملية (مثال: chrome.exe)',def:'chrome.exe'},d:'بيقفل برنامج هنج بالقوة من اسم عمليته.'},
{id:'c16',cat:'cmd',t:'إعادة تشغيل الطباعة',c:'net stop spooler && net start spooler',ic:'print',d:'لو الطابعة عالقة على مهمة، ده بيعيد تشغيل خدمة الطباعة. شغله كمسؤول.'},
{id:'c17',cat:'cmd',t:'إعادة تشغيل الجهاز',c:'shutdown /r /t {}',ic:'power',p:{l:'المهلة بالثواني',def:'60'},d:'بيعيد تشغيل الجهاز بعد المهلة. للإلغاء استخدم shutdown /a قبل انتهاء الوقت.'},
{id:'c18',cat:'cmd',t:'المستخدمين',c:'net user',ic:'user',d:'قائمة حسابات المستخدمين على الجهاز.'},
/* ---------- PowerShell ---------- */
{id:'p1',cat:'ps',t:'اختبار اتصال ومنفذ',c:'Test-NetConnection {} -Port 443',ic:'net',p:{l:'عنوان IP أو موقع',def:'google.com'},d:'بيختبر الاتصال بمنفذ معين (443 هنا). غيّر رقم المنفذ بعد اللصق لو محتاج.'},
{id:'p2',cat:'ps',t:'إعدادات IP',c:'Get-NetIPConfiguration',ic:'net',d:'ملخص الـIP والبوابة والـDNS لكل كارت.'},
{id:'p3',cat:'ps',t:'كروت الشبكة',c:'Get-NetAdapter',ic:'net',d:'حالة كروت الشبكة وسرعتها وعناوين الماك.'},
{id:'p4',cat:'ps',t:'أكتر 10 برامج استهلاكًا',c:'Get-Process | Sort-Object CPU -Descending | Select-Object -First 10',ic:'list',d:'العمليات اللي أكتر استهلاك للمعالج.'},
{id:'p5',cat:'ps',t:'الخدمات الشغالة',c:'Get-Service | Where-Object Status -eq Running',ic:'list',d:'كل خدمات ويندوز الشغالة دلوقتي.'},
{id:'p6',cat:'ps',t:'إعادة تشغيل خدمة',c:'Restart-Service -Name {} -Force',ic:'refresh',p:{l:'اسم الخدمة (مثال: Spooler)',def:'Spooler'},d:'بيعيد تشغيل خدمة بالاسم. شغل PowerShell كمسؤول.'},
{id:'p7',cat:'ps',t:'معلومات الجهاز',c:'Get-ComputerInfo | Select-Object CsName,WindowsProductName,OsVersion,CsTotalPhysicalMemory',ic:'sys',d:'اسم الجهاز ونسخة الويندوز والرام.'},
{id:'p8',cat:'ps',t:'مساحة الأقراص',c:'Get-PSDrive -PSProvider FileSystem',ic:'disk',d:'المساحة المستخدمة والفاضية لكل درايف.'},
{id:'p9',cat:'ps',t:'آخر التحديثات',c:'Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 10',ic:'refresh',d:'آخر 10 تحديثات اتثبتت على الجهاز.'},
{id:'p10',cat:'ps',t:'الطابعات',c:'Get-Printer | Select-Object Name,PortName,DriverName',ic:'print',d:'الطابعات المعرّفة مع المنفذ والدرايفر.'},
{id:'p11',cat:'ps',t:'آخر أخطاء النظام',c:"Get-WinEvent -FilterHashtable @{LogName='System';Level=2} -MaxEvents 20",ic:'stop',d:'آخر 20 خطأ في سجل أحداث النظام.'},
{id:'p12',cat:'ps',t:'استعلام DNS',c:'Resolve-DnsName {}',ic:'net',p:{l:'اسم الموقع',def:'google.com'},d:'بديل nslookup في PowerShell.'},
{id:'p13',cat:'ps',t:'المنافذ المسموعة',c:'Get-NetTCPConnection -State Listen',ic:'list',d:'المنافذ اللي الجهاز مستني عليها اتصالات.'},
{id:'p14',cat:'ps',t:'المستخدمين المحليين',c:'Get-LocalUser',ic:'user',d:'حسابات المستخدمين على الجهاز وحالة كل حساب.'},
{id:'p15',cat:'ps',t:'مسح كاش DNS',c:'Clear-DnsClientCache',ic:'refresh',d:'بديل ipconfig /flushdns.'},
/* ---------- Group Policy ---------- */
{id:'g1',cat:'gpo',t:'تحديث السياسة',c:'gpupdate /force',ic:'refresh',d:'بيطبق سياسات المجموعة فورًا بدل ما تستنى التحديث التلقائي.',ex:'Updating policy...\n\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.'},
{id:'g2',cat:'gpo',t:'السياسات المطبقة',c:'gpresult /r',ic:'list',d:'ملخص السياسات اللي متطبقة على الجهاز والمستخدم.'},
{id:'g3',cat:'gpo',t:'تقرير HTML',c:'gpresult /h "%USERPROFILE%\\Desktop\\gpreport.html"',ic:'doc',d:'بيعمل تقرير مفصل على سطح المكتب وتفتحه في المتصفح.'},
{id:'g4',cat:'gpo',t:'محرر السياسات',c:'gpedit.msc',ic:'tool',d:'بيفتح محرر سياسة المجموعة المحلي. مش موجود في ويندوز Home.'},
{id:'g5',cat:'gpo',t:'نتيجة السياسات RSoP',c:'rsop.msc',ic:'doc',d:'بيفتح عرض النتيجة المجمّعة للسياسات.'},
{id:'g6',cat:'gpo',t:'قفل منافذ USB',c:'gpupdate /force',ic:'usb',d:'منع قراءة وكتابة أي فلاشة أو هارد خارجي.',steps:[
 {h:'افتح محرر السياسات',d:'اضغط Win+R واكتب gpedit.msc ثم Enter.'},
 {h:'روح للمسار ده',path:'Computer Configuration > Administrative Templates > System > Removable Storage Access'},
 {h:'فعّل السياسة',d:'افتح «All Removable Storage classes: Deny all access» واختار Enabled ثم OK.'},
 {h:'طبّق',d:'شغل الأمر تحت أو أعد تشغيل الجهاز. لإلغاء القفل اختار Not Configured.'}]},
{id:'g7',cat:'gpo',t:'منع CMD',c:'gpupdate /force',ic:'lock',d:'منع المستخدم من فتح موجه الأوامر.',steps:[
 {h:'افتح محرر السياسات',d:'Win+R ثم gpedit.msc.'},
 {h:'روح للمسار ده',path:'User Configuration > Administrative Templates > System'},
 {h:'فعّل السياسة',d:'افتح «Prevent access to the command prompt» واختار Enabled ثم OK. خلي بالك: متطبقهاش على حسابك أنت.'},
 {h:'طبّق',d:'شغل الأمر تحت. لإلغاء المنع اختار Not Configured.'}]},
{id:'g8',cat:'gpo',t:'منع لوحة التحكم',c:'gpupdate /force',ic:'lock',d:'منع فتح لوحة التحكم وإعدادات ويندوز.',steps:[
 {h:'افتح محرر السياسات',d:'Win+R ثم gpedit.msc.'},
 {h:'روح للمسار ده',path:'User Configuration > Administrative Templates > Control Panel'},
 {h:'فعّل السياسة',d:'افتح «Prohibit access to Control Panel and PC settings» واختار Enabled ثم OK.'},
 {h:'طبّق',d:'شغل الأمر تحت.'}]},
{id:'g9',cat:'gpo',t:'منع تثبيت البرامج',c:'gpupdate /force',ic:'lock',d:'منع تثبيت برامج MSI على الجهاز.',steps:[
 {h:'افتح محرر السياسات',d:'Win+R ثم gpedit.msc.'},
 {h:'روح للمسار ده',path:'Computer Configuration > Administrative Templates > Windows Components > Windows Installer'},
 {h:'فعّل السياسة',d:'افتح «Turn off Windows Installer» واختار Enabled، وفي Disable Windows Installer اختار Always.'},
 {h:'طبّق',d:'شغل الأمر تحت.'}]},
{id:'g10',cat:'gpo',t:'منع تغيير الخلفية',c:'gpupdate /force',ic:'lock',d:'تثبيت خلفية سطح المكتب.',steps:[
 {h:'افتح محرر السياسات',d:'Win+R ثم gpedit.msc.'},
 {h:'روح للمسار ده',path:'User Configuration > Administrative Templates > Control Panel > Personalization'},
 {h:'فعّل السياسة',d:'افتح «Prevent changing desktop background» واختار Enabled ثم OK.'},
 {h:'طبّق',d:'شغل الأمر تحت.'}]},
{id:'g11',cat:'gpo',t:'قفل الشاشة بعد خمول',c:'gpupdate /force',ic:'lock',d:'قفل الجهاز تلقائيًا لو محدش استخدمه.',steps:[
 {h:'افتح محرر السياسات',d:'Win+R ثم gpedit.msc.'},
 {h:'روح للمسار ده',path:'Computer Configuration > Windows Settings > Security Settings > Local Policies > Security Options'},
 {h:'اضبط المدة',d:'افتح «Interactive logon: Machine inactivity limit» واكتب عدد الثواني (مثلاً 600 = 10 دقايق) ثم OK.'},
 {h:'طبّق',d:'شغل الأمر تحت.'}]},
{id:'g12',cat:'gpo',t:'إيقاف التحديث التلقائي',c:'gpupdate /force',ic:'refresh',d:'منع ويندوز من تنزيل وتثبيت التحديثات تلقائيًا.',steps:[
 {h:'افتح محرر السياسات',d:'Win+R ثم gpedit.msc.'},
 {h:'روح للمسار ده',path:'Computer Configuration > Administrative Templates > Windows Components > Windows Update'},
 {h:'فعّل السياسة',d:'افتح «Configure Automatic Updates» واختار Disabled ثم OK. فكّر قبل ما توقف التحديثات لأن ده بيأخر ترقيع الثغرات.'},
 {h:'طبّق',d:'شغل الأمر تحت.'}]}
];
