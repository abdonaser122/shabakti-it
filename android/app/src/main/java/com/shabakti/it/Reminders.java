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

    static void check(Context c) {
        SharedPreferences prefs = c.getSharedPreferences("r", 0);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 24 && !nm.areNotificationsEnabled()) return;
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        String today = f.format(new Date());
        if (today.equals(prefs.getString("shown", ""))) return;
        List<String> lines = new ArrayList<>();
        try {
            JSONArray items = new JSONArray(prefs.getString("items", "[]"));
            long now = f.parse(today).getTime();
            for (int n = 0; n < items.length(); n++) {
                JSONObject o = items.getJSONObject(n);
                long days = Math.round((f.parse(o.getString("due")).getTime() - now) / 86400000.0);
                if (days > o.optInt("before", 0)) continue;
                String when = days < 0 ? "متأخر " + (-days) + " يوم" : days == 0 ? "النهارده" : "باقي " + days + " يوم";
                lines.add(o.getString("name") + " — " + when);
            }
        } catch (Exception e) { return; }
        if (lines.isEmpty()) return;
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("due", "مواعيد التجديد", NotificationManager.IMPORTANCE_HIGH));
            b = new Notification.Builder(c, "due");
        } else b = new Notification.Builder(c);
        PendingIntent open = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        String text = String.join("\n", lines);
        nm.notify(1, b.setSmallIcon(android.R.drawable.ic_popup_reminder)
            .setContentTitle("مواعيد تجديد (" + lines.size() + ")")
            .setContentText(lines.get(0))
            .setStyle(new Notification.BigTextStyle().bigText(text))
            .setContentIntent(open).setAutoCancel(true).build());
        prefs.edit().putString("shown", today).apply();
    }
}
