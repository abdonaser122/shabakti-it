package com.shabakti.it;

import android.app.*;
import android.content.*;
import android.os.Build;
import org.json.*;
import java.text.SimpleDateFormat;
import java.util.*;

/** Checks the saved renewal dates once a day at 10:00 and shows one notification. */
public class Reminders extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (i != null && Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) FloatService.start(c);
        check(c);
        schedule(c);
    }

    static void save(Context c, String json) {
        c.getSharedPreferences("r", 0).edit().putString("items", json).apply();
        schedule(c);
        if (Calendar.getInstance().get(Calendar.HOUR_OF_DAY) >= 10) check(c);
    }

    static void schedule(Context c) {
        Calendar t = Calendar.getInstance();
        t.set(Calendar.HOUR_OF_DAY, 10);
        t.set(Calendar.MINUTE, 0);
        t.set(Calendar.SECOND, 0);
        if (t.getTimeInMillis() <= System.currentTimeMillis()) t.add(Calendar.DATE, 1);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, Reminders.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE))
            .setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.getTimeInMillis(), p);
    }

    static String period() {
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DATE, -1); // شهر التحميلات بيبدأ يوم 2
        return String.format(Locale.US, "%04d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1);
    }

    static void check(Context c) {
        SharedPreferences prefs = c.getSharedPreferences("r", 0);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 24 && !nm.areNotificationsEnabled()) return;
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        String today = f.format(new Date());
        boolean doLines = !today.equals(prefs.getString("shown", ""));
        boolean doDl = !today.equals(prefs.getString("shownDl", ""));
        if (!doLines && !doDl) return;
        List<String> lines = new ArrayList<>();
        List<String> dl = new ArrayList<>();
        String cur = period();
        try {
            JSONArray items = new JSONArray(prefs.getString("items", "[]"));
            long now = f.parse(today).getTime();
            for (int n = 0; n < items.length(); n++) {
                JSONObject o = items.getJSONObject(n);
                if (o.optInt("dl", 0) == 1) {
                    int left = cur.equals(o.optString("ym")) ? o.optInt("left") : o.optInt("total");
                    if (left > 0) dl.add(o.getString("name") + " — لسه " + left + (left == 1 ? " تحميل" : " تحميلات"));
                    continue;
                }
                long days = Math.round((f.parse(o.getString("due")).getTime() - now) / 86400000.0);
                if (days > o.optInt("before", 0)) continue;
                String when = days < 0 ? "متأخر " + (-days) + " يوم" : days == 0 ? "النهارده" : "باقي " + days + " يوم";
                lines.add(o.getString("name") + " — " + when);
            }
        } catch (Exception e) { return; }
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        if (doLines && !lines.isEmpty()) {
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) {
                nm.createNotificationChannel(new NotificationChannel("due", "مواعيد التجديد", NotificationManager.IMPORTANCE_HIGH));
                b = new Notification.Builder(c, "due");
            } else b = new Notification.Builder(c);
            nm.notify(1, b.setSmallIcon(android.R.drawable.ic_popup_reminder)
                .setContentTitle("مواعيد تجديد (" + lines.size() + ")")
                .setContentText(lines.get(0))
                .setStyle(new Notification.BigTextStyle().bigText(String.join("\n", lines)))
                .setContentIntent(open).setAutoCancel(true).build());
            prefs.edit().putString("shown", today).apply();
        }
        if (doDl && !dl.isEmpty()) {
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) {
                nm.createNotificationChannel(new NotificationChannel("dl", "تحميلات الفروع", NotificationManager.IMPORTANCE_HIGH));
                b = new Notification.Builder(c, "dl");
            } else b = new Notification.Builder(c);
            nm.notify(2, b.setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle("لسه محملتش على " + dl.size() + " فرع")
                .setContentText(dl.get(0))
                .setStyle(new Notification.BigTextStyle().bigText(String.join("\n", dl)))
                .setContentIntent(open).setAutoCancel(true).build());
            prefs.edit().putString("shownDl", today).apply();
        }
    }
}
