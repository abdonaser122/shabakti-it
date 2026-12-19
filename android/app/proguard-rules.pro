# الكود اللي بيتكلم مع الصفحة (JavaScript bridge) لازم يفضل زي ما هو
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.shabakti.it.MainActivity$Bridge { *; }
