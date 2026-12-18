package com.shabakti.it;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.util.DisplayMetrics;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import org.json.*;
import java.util.*;

/** Floating AnyDesk bubble: tap it over any app, pick a device, AnyDesk opens. */
public class FloatService extends Service {
    static boolean running = false;
    private WindowManager wm;
    private View bubble, panel, trash;
    private WindowManager.LayoutParams bp, pp;
    private int dp(int v) { return (int) (v * getResources().getDisplayMetrics().density + .5f); }

    static boolean wanted(Context c) { return c.getSharedPreferences("r", 0).getBoolean("bubble", false); }

    /** true while the app screen is in front: a service start that arrives late must not show the bubble */
    static volatile boolean appVisible = false;

    static void start(Context c) {
        appVisible = false;
        if (!wanted(c) || !can(c)) return;
        try {
            Intent i = new Intent(c, FloatService.class);
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Exception e) { }
    }
    static void stop(Context c) {
        appVisible = true;
        /* stopService right after startForegroundService (before onStartCommand ran) crashes the app,
           so only stop a service that is really up; a pending start cancels itself in onStartCommand */
        if (running) { try { c.stopService(new Intent(c, FloatService.class)); } catch (Exception e) { } }
    }
    static boolean can(Context c) { return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int f, int id) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel("float", "أيقونة AnyDesk", NotificationManager.IMPORTANCE_MIN);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(this, 5, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "float") : new Notification.Builder(this);
        Notification n = nb.setSmallIcon(android.R.drawable.ic_menu_share).setContentTitle("أيقونة AnyDesk شغالة")
            .setContentText("دوس على الدايرة العايمة تفتح أجهزتك").setContentIntent(pi).setOngoing(true).build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(3, n, 1 << 30); // specialUse
            else startForeground(3, n);
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        if (appVisible) { try { stopForeground(true); } catch (Exception e) { } stopSelf(); return START_NOT_STICKY; }
        running = true;
        try { if (bubble == null) showBubble(); } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        return START_STICKY;
    }

    @Override public void onDestroy() {
        running = false;
        try { if (bubble != null) wm.removeView(bubble); } catch (Exception e) { }
        try { if (panel != null) wm.removeView(panel); } catch (Exception e) { }
        showTrash(false, false);
        bubble = panel = null;
    }

    private int type() { return Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE; }

    private void showBubble() {
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        int sz = dp(54);
        ImageView v = new ImageView(this);
        /* الأيقونة بقت adaptive (XML) فمينفعش decodeResource، نرسمها في bitmap */
        Bitmap src = Bitmap.createBitmap(192, 192, Bitmap.Config.ARGB_8888);
        try {
            android.graphics.drawable.Drawable ic = getResources().getDrawable(R.mipmap.ic_launcher, getTheme());
            ic.setBounds(0, 0, 192, 192);
            ic.draw(new Canvas(src));
        } catch (Exception e) { src.eraseColor(0xFF121c18); }
        Bitmap out = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(out);
        Paint pt = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        float r = sz / 2f, ring = dp(3);
        pt.setColor(0xFFfacc15);
        cv.drawCircle(r, r, r, pt);
        Path clip = new Path();
        clip.addCircle(r, r, r - ring, Path.Direction.CW);
        cv.save();
        cv.clipPath(clip);
        cv.drawBitmap(src, null, new RectF(ring, ring, sz - ring, sz - ring), pt);
        cv.restore();
        v.setImageBitmap(out);
        v.setScaleType(ImageView.ScaleType.FIT_XY);
        v.setElevation(dp(6));
        bp = new WindowManager.LayoutParams(sz, sz, type(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT);
        bp.gravity = Gravity.TOP | Gravity.START;
        SharedPreferences sp = getSharedPreferences("r", 0);
        bp.x = sp.getInt("bx", 0);
        bp.y = sp.getInt("by", dp(240));
        v.setOnTouchListener(new View.OnTouchListener() {
            float dx, dy; int sx, sy; boolean moved;
            @Override public boolean onTouch(View view, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN: dx = e.getRawX(); dy = e.getRawY(); sx = bp.x; sy = bp.y; moved = false; return true;
                    case MotionEvent.ACTION_MOVE:
                        if (Math.abs(e.getRawX() - dx) > dp(6) || Math.abs(e.getRawY() - dy) > dp(6)) moved = true;
                        if (moved) { showTrash(true, near(e.getRawX(), e.getRawY())); bp.x = sx + (int) (e.getRawX() - dx); bp.y = sy + (int) (e.getRawY() - dy); try { wm.updateViewLayout(bubble, bp); } catch (Exception x) { } }
                        return true;
                    case MotionEvent.ACTION_UP:
                        boolean kill = moved && near(e.getRawX(), e.getRawY());
                        showTrash(false, false);
                        if (kill) {
                            getSharedPreferences("r", 0).edit().putBoolean("bubble", false).apply();
                            Toast.makeText(FloatService.this, "اتقفلت الأيقونة. شغّلها تاني من حسابي", Toast.LENGTH_LONG).show();
                            stopSelf();
                            return true;
                        }
                        if (!moved) { togglePanel(); return true; }
                        DisplayMetrics m = getResources().getDisplayMetrics();
                        bp.x = (bp.x + sz / 2 < m.widthPixels / 2) ? 0 : m.widthPixels - sz;
                        bp.y = Math.max(0, Math.min(bp.y, m.heightPixels - sz));
                        try { wm.updateViewLayout(bubble, bp); } catch (Exception x) { }
                        sp.edit().putInt("bx", bp.x).putInt("by", bp.y).apply();
                        return true;
                }
                return false;
            }
        });
        bubble = v;
        try { wm.addView(bubble, bp); } catch (Exception e) { stopSelf(); }
    }

    private boolean near(float x, float y) {
        DisplayMetrics m = getResources().getDisplayMetrics();
        return y > m.heightPixels - dp(150) && Math.abs(x - m.widthPixels / 2f) < dp(90);
    }

    private void showTrash(boolean show, boolean hot) {
        if (!show) { try { if (trash != null) wm.removeView(trash); } catch (Exception e) { } trash = null; return; }
        if (trash == null) {
            TextView t = tv("✕", 24, 0xFFffffff, true);
            t.setGravity(Gravity.CENTER);
            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(dp(64), dp(64), type(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE, PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
            lp.y = dp(60);
            trash = t;
            try { wm.addView(t, lp); } catch (Exception e) { trash = null; return; }
        }
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        g.setColor(hot ? 0xFFef4444 : 0xAA333333);
        trash.setBackground(g);
        trash.setScaleX(hot ? 1.25f : 1f);
        trash.setScaleY(hot ? 1.25f : 1f);
    }

    private void togglePanel() { if (panel != null) closePanel(); else openPanel(); }

    private void closePanel() { try { if (panel != null) wm.removeView(panel); } catch (Exception e) { } panel = null; }

    private JSONArray desks() {
        try { return new JSONArray(getSharedPreferences("r", 0).getString("desks", "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    private void openPanel() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        GradientDrawable g = new GradientDrawable();
        g.setColor(0xF2181a24); g.setCornerRadius(dp(18)); g.setStroke(dp(1), 0x33ffffff);
        box.setBackground(g);
        box.setPadding(dp(10), dp(10), dp(10), dp(10));
        panel = box;
        fill(box, null);
        DisplayMetrics m = getResources().getDisplayMetrics();
        int w = Math.min(dp(300), m.widthPixels - dp(24));
        pp = new WindowManager.LayoutParams(w, WindowManager.LayoutParams.WRAP_CONTENT, type(),
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH, PixelFormat.TRANSLUCENT);
        pp.gravity = Gravity.TOP | Gravity.START;
        pp.x = (m.widthPixels - w) / 2;
        pp.y = Math.max(dp(40), Math.min(bp.y, m.heightPixels - dp(420)));
        box.setOnTouchListener((vw, e) -> { if (e.getAction() == MotionEvent.ACTION_OUTSIDE) closePanel(); return false; });
        try { wm.addView(panel, pp); } catch (Exception e) { panel = null; }
    }

    private TextView tv(String t, int size, int color, boolean bold) {
        TextView x = new TextView(this);
        x.setText(t); x.setTextSize(size); x.setTextColor(color);
        if (bold) x.setTypeface(Typeface.DEFAULT_BOLD);
        return x;
    }

    private int col(String s, int d) { try { return Color.parseColor(s); } catch (Exception e) { return d; } }

    /** branch == null → list of branches, else that branch's devices */
    private void fill(LinearLayout box, String branch) {
        box.removeAllViews();
        DisplayMetrics m = getResources().getDisplayMetrics();
        LinearLayout head = new LinearLayout(this);
        head.setGravity(Gravity.CENTER_VERTICAL);
        TextView title = tv(branch == null ? "AnyDesk · اختار الفرع" : branch, 16, 0xFFffffff, true);
        title.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        head.addView(title);
        if (branch != null) {
            TextView back = tv("رجوع ›", 14, 0xFFfacc15, true);
            back.setPadding(dp(8), dp(6), dp(8), dp(6));
            back.setOnClickListener(v -> fill(box, null));
            head.addView(back);
        }
        TextView x = tv("✕", 16, 0xFFaaaaaa, false);
        x.setPadding(dp(10), dp(6), dp(4), dp(6));
        x.setOnClickListener(v -> closePanel());
        head.addView(x);
        box.addView(head);

        ScrollView sv = new ScrollView(this);
        sv.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Math.min(dp(380), (int) (m.heightPixels * .55f))));
        LinearLayout list = new LinearLayout(this);
        list.setOrientation(LinearLayout.VERTICAL);
        sv.addView(list);
        box.addView(sv);

        JSONArray all = desks();
        if (all.length() == 0) {
            TextView e = tv("افتح Mader مرة عشان تتحمّل الأجهزة هنا.", 14, 0xFFcccccc, false);
            e.setPadding(dp(4), dp(14), dp(4), dp(8));
            list.addView(e);
            return;
        }
        LinkedHashMap<String, String[]> branches = new LinkedHashMap<>();
        LinkedHashMap<String, Integer> counts = new LinkedHashMap<>();
        for (int i = 0; i < all.length(); i++) {
            JSONObject o = all.optJSONObject(i);
            if (o == null) continue;
            String b = o.optString("b");
            if (!branches.containsKey(b)) branches.put(b, new String[]{o.optString("c1"), o.optString("c2")});
            counts.put(b, counts.containsKey(b) ? counts.get(b) + 1 : 1);
        }
        if (branch == null) {
            for (String b : branches.keySet()) {
                String[] c = branches.get(b);
                list.addView(row(b, counts.get(b) + " جهاز", c[0], c[1], v -> fill(box, b)));
            }
        } else {
            String[] c = branches.containsKey(branch) ? branches.get(branch) : new String[]{"#475569", "#334155"};
            for (int i = 0; i < all.length(); i++) {
                JSONObject o = all.optJSONObject(i);
                if (o == null || !branch.equals(o.optString("b"))) continue;
                String id = o.optString("id"), name = o.optString("n");
                list.addView(row(name, id, c[0], c[1], v -> { closePanel(); MainActivity.dial(this, id); }));
            }
        }
    }

    private View row(String t, String sub, String c1, String c2, View.OnClickListener l) {
        LinearLayout r = new LinearLayout(this);
        r.setOrientation(LinearLayout.VERTICAL);
        r.setPadding(dp(14), dp(10), dp(14), dp(10));
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.RIGHT_LEFT, new int[]{col(c1, 0xFF475569), col(c2, 0xFF334155)});
        g.setCornerRadius(dp(14));
        r.setBackground(g);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(8);
        r.setLayoutParams(lp);
        r.addView(tv(t, 16, 0xFFffffff, true));
        TextView s = tv(sub, 13, 0xCCffffff, false);
        s.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
        s.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        r.addView(s);
        r.setOnClickListener(l);
        return r;
    }
}
