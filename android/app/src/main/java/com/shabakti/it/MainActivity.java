package com.shabakti.it;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String HOME = "https://abdonaser122.github.io/shabakti-it/";
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private boolean pageReady;
    private boolean bioBusy;
    private long bioAt;
    private String pendingAuthCallback;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        // targetSdk 35+ → التطبيق بيترسم تحت أشرطة النظام، فبنسيب مساحة لها وللكيبورد
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFFEEF0FB);
        web.setBackgroundColor(0xFFEEF0FB);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.setOnApplyWindowInsetsListener((v, ins) -> {
            int l, t, r, b;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i = ins.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                l = i.left; t = i.top; r = i.right; b = i.bottom;
            } else {
                l = ins.getSystemWindowInsetLeft(); t = ins.getSystemWindowInsetTop();
                r = ins.getSystemWindowInsetRight(); b = ins.getSystemWindowInsetBottom();
            }
            v.setPadding(l, t, r, b);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) {
            // الرجوع المتوقَّع (Android 16): onBackPressed مش بيتنده عليه
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                () -> { if (web.canGoBack()) web.goBack(); else finish(); });
        }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri url = r.getUrl();
                if (url.toString().startsWith(HOME)) return false;
                if ("mader".equalsIgnoreCase(url.getScheme()) && "auth-callback".equalsIgnoreCase(url.getHost())) {
                    handleAuthCallback(url);
                    return true;
                }
                try { startActivity(new Intent(Intent.ACTION_VIEW, url)); }
                catch (Exception e) {
                    if ("anydesk".equals(url.getScheme())) openAnyDesk();
                }
                return true;
            }
            @Override public void onPageFinished(WebView v, String url) {
                super.onPageFinished(v, url);
                if (url != null && url.startsWith(HOME)) { pageReady = true; deliverAuthCallback(); }
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                v.loadDataWithBaseURL(null, "<html dir='rtl'><body style='font-family:sans-serif;text-align:center;padding-top:40vh'>"
                    + "<p>مفيش اتصال بالنت</p><a href='" + HOME + "'>حاول تاني</a></body></html>", "text/html", "utf-8", null);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                if (p.isCaptureEnabled()) {
                    try {
                        ContentValues cv = new ContentValues();
                        cv.put(MediaStore.Images.Media.DISPLAY_NAME, "mader_" + System.currentTimeMillis() + ".jpg");
                        cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
                        camUri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                        if (camUri == null) throw new IOException("no uri");
                        Intent cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, camUri);
                        cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivityForResult(cam, 3);
                        return true;
                    } catch (Exception e) { camUri = null; }
                }
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE);
                String accept = String.join(",", p.getAcceptTypes());
                i.setType(accept.contains("image") ? "image/*" : "*/*");
                try { startActivityForResult(i, 1); } catch (Exception e) { picker = null; return false; }
                return true;
            }
        });
        web.loadUrl(HOME);
        if (getIntent() != null) handleAuthCallback(getIntent().getData());
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2);
        Reminders.schedule(this);
    }

    private void handleAuthCallback(Uri uri) {
        if (uri == null || !"mader".equalsIgnoreCase(uri.getScheme()) || !"auth-callback".equalsIgnoreCase(uri.getHost())) return;
        pendingAuthCallback = uri.toString();
        deliverAuthCallback();
    }

    private void deliverAuthCallback() {
        if (!pageReady || pendingAuthCallback == null || web == null) return;
        String callback = pendingAuthCallback;
        pendingAuthCallback = null;
        web.evaluateJavascript("window.handleOAuthCallback&&window.handleOAuthCallback(" + JSONObject.quote(callback) + ")", null);
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent != null) handleAuthCallback(intent.getData());
    }

    /** copies the AnyDesk ID and opens AnyDesk straight on it */
    static void dial(Context c, String aid) {
        try { ((android.content.ClipboardManager) c.getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(android.content.ClipData.newPlainText("AnyDesk", aid)); } catch (Exception e) { }
        PackageManager pm = c.getPackageManager();
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("anydesk:" + aid)).setPackage("com.anydesk.anydeskandroid").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            return;
        } catch (Exception e) { }
        Intent app = pm.getLaunchIntentForPackage("com.anydesk.anydeskandroid");
        if (app != null) { app.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); c.startActivity(app); }
        else android.widget.Toast.makeText(c, "AnyDesk مش متثبت على الموبايل", android.widget.Toast.LENGTH_LONG).show();
    }

    private void openAnyDesk() {
        Intent app = getPackageManager().getLaunchIntentForPackage("com.anydesk.anydeskandroid");
        if (app != null) startActivity(app);
        else android.widget.Toast.makeText(this, "AnyDesk مش متثبت على الموبايل", android.widget.Toast.LENGTH_LONG).show();
    }

    private Uri camUri;

    @Override protected void onActivityResult(int code, int result, Intent data) {
        if (code == 3) {
            if (picker != null) picker.onReceiveValue(result == RESULT_OK && camUri != null ? new Uri[]{camUri} : null);
            picker = null; camUri = null;
            return;
        }
        if (code != 1 || picker == null) return;
        picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        picker = null;
    }

    @Override protected void onResume() { super.onResume(); FloatService.stop(this); }
    @Override protected void onPause() { super.onPause(); FloatService.start(this); }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        if (code == 2) Reminders.check(this);
    }

    private void bioResult(boolean ok) {
        web.post(() -> web.evaluateJavascript("window.onBio&&window.onBio(" + ok + ")", null));
    }

    private class Bridge {
        @JavascriptInterface public int versionCode() {
            try {
                android.content.pm.PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
                return Build.VERSION.SDK_INT >= 28 ? (int) p.getLongVersionCode() : p.versionCode;
            } catch (Exception e) { return 0; }
        }

        @JavascriptInterface public boolean openApp(String pkg) {
            if (!"com.ucare.we".equals(pkg) && !"com.anydesk.anydeskandroid".equals(pkg)) return false;
            try {
                Intent i = getPackageManager().getLaunchIntentForPackage(pkg);
                if (i == null) return false;
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
                return true;
            } catch (Exception e) { return false; }
        }

        @JavascriptInterface public void connect(String aid) {
            if (FloatService.can(MainActivity.this)) getSharedPreferences("r", 0).edit().putBoolean("bubble", true).apply();
            dial(MainActivity.this, aid);
        }

        @JavascriptInterface public void setDesks(String json) {
            getSharedPreferences("r", 0).edit().putString("desks", json).apply();
        }

        /** 0 = off, 1 = on, 2 = on but needs the draw-over-apps permission */
        @JavascriptInterface public int bubbleState() {
            if (!FloatService.wanted(MainActivity.this)) return 0;
            return FloatService.can(MainActivity.this) ? 1 : 2;
        }

        @JavascriptInterface public void setBubble(boolean on) {
            getSharedPreferences("r", 0).edit().putBoolean("bubble", on).apply();
            if (on && !FloatService.can(MainActivity.this)) {
                runOnUiThread(() -> {
                    try {
                        startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
                    } catch (Exception e) { }
                });
            }
        }

        @JavascriptInterface public void sync(String json) {
            Reminders.save(getApplicationContext(), json);
        }

        @JavascriptInterface public boolean save(String name, String data) {
            return write(name, data.getBytes(StandardCharsets.UTF_8));
        }

        @JavascriptInterface public boolean saveB64(String name, String b64) {
            try { return write(name, android.util.Base64.decode(b64, android.util.Base64.DEFAULT)); }
            catch (Exception e) { return false; }
        }

        @JavascriptInterface public boolean bioAvailable() {
            if (Build.VERSION.SDK_INT < 29) return false;
            try {
                android.hardware.biometrics.BiometricManager m = getSystemService(android.hardware.biometrics.BiometricManager.class);
                return m != null && m.canAuthenticate() == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
            } catch (Exception e) { return false; }
        }

        @JavascriptInterface public void bioAuth() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT < 28) { bioResult(false); return; }
                /* one prompt at a time: repeated calls (re-entering the app, double taps) must not stack prompts */
                long now = android.os.SystemClock.elapsedRealtime();
                if (bioBusy && now - bioAt < 20000) return;
                bioBusy = true; bioAt = now;
                try {
                    java.util.concurrent.Executor ex = getMainExecutor();
                    android.hardware.biometrics.BiometricPrompt bp = new android.hardware.biometrics.BiometricPrompt.Builder(MainActivity.this)
                        .setTitle("Mader").setSubtitle("افتح بالبصمة")
                        .setNegativeButton("استخدم PIN", ex, (d, w) -> { bioBusy = false; bioResult(false); }).build();
                    bp.authenticate(new android.os.CancellationSignal(), ex, new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult r) { bioBusy = false; bioResult(true); }
                        @Override public void onAuthenticationError(int c, CharSequence m) { bioBusy = false; bioResult(false); }
                    });
                } catch (Exception e) { bioBusy = false; bioResult(false); }
            });
        }

        private boolean write(String name, byte[] data) {
            String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
            String mime = safe.endsWith(".xlsx") ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                : safe.endsWith(".csv") ? "text/csv" : "application/json";
            try {
                OutputStream out;
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    out = getContentResolver().openOutputStream(
                        getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v));
                } else {
                    out = new FileOutputStream(new File(getExternalFilesDir(null), safe));
                }
                try (OutputStream o = out) { o.write(data); }
                return true;
            } catch (Exception e) { return false; }
        }
    }
}
