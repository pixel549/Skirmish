package dev.jake.skirmish;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.PersistableBundle;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Looks at this player's matches while the app is closed and says when one needs them. The page tells us which matches there
 * are (watch) and what it has already shown (saw). Android runs the regular check about every 15 minutes, later if the phone
 * is idle; leaving the app also starts a few quicker ones, as mates often answer straight away.
 */
public class TurnJob extends JobService {
    private static final int REGULAR = 1, SOON = 2;
    private static final long KEEP = 3L * 24 * 3600 * 1000;   // how long to look out for a rematch
    private static final String CHANNEL = "turns";
    private volatile boolean stopped;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("turns", MODE_PRIVATE); }

    static boolean on(Context c) { return prefs(c).getBoolean("on", true) && c.getSystemService(NotificationManager.class).areNotificationsEnabled(); }

    /** db: the database. list: [{ c: code, s: side, n: their name }] */
    static void watch(Context c, String db, String list) {
        if (!db.matches("https://[a-z0-9-]+\\.(firebaseio\\.com|[a-z0-9-]+\\.firebasedatabase\\.app)")) return;
        prefs(c).edit().putString("db", db).putString("list", list).apply();
        plan(c);
    }

    static void saw(Context c, String code, String turn) {
        prefs(c).edit().putString("last" + code, turn).apply();
        c.getSystemService(NotificationManager.class).cancel(code, 1);
    }

    /** Start or stop the regular check to suit. */
    static void plan(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (!on(c) || prefs(c).getString("list", "[]").length() < 3) { js.cancel(REGULAR); js.cancel(SOON); return; }
        if (js.getPendingJob(REGULAR) == null) js.schedule(new JobInfo.Builder(REGULAR, new ComponentName(c, TurnJob.class)).setPeriodic(15 * 60 * 1000).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }

    static void soon(Context c, int minutes) {
        if (!on(c) || prefs(c).getString("list", "[]").length() < 3) return;
        PersistableBundle x = new PersistableBundle();
        x.putInt("wait", minutes);
        c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(SOON, new ComponentName(c, TurnJob.class)).setMinimumLatency(minutes * 60000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setExtras(x).build());
    }

    @Override
    public boolean onStartJob(final JobParameters p) {
        stopped = false;
        new Thread(new Runnable() {
            @Override
            public void run() {
                try { look(); } catch (Exception e) { /* next time */ }
                if (stopped) return;
                jobFinished(p, false);
                if (p.getJobId() == SOON && !MainActivity.visible) { int n = Turns.next(p.getExtras().getInt("wait", 15)); if (n > 0) soon(TurnJob.this, n); }
            }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { stopped = true; return p.getJobId() == REGULAR; }

    private void look() throws Exception {
        if (MainActivity.visible || !on(this)) return;
        SharedPreferences sp = prefs(this);
        String db = sp.getString("db", "");
        JSONArray list = new JSONArray(sp.getString("list", "[]"));
        if (db.isEmpty()) return;
        for (int i = 0; i < list.length() && !stopped; i++) {
            JSONObject m = list.getJSONObject(i);
            String code = m.getString("c"), side = m.getString("s"), name = m.optString("n"), was = sp.getString("last" + code, "");
            if (!code.matches("[A-Z0-9]{6}")) continue;
            try {
                if (was.equals("over")) { rematch(sp, db, list, code, name); continue; }
                String now = get(db, code, "turn");
                if (now == null || MainActivity.visible) continue;
                String text = Turns.news(side, was, now, name);
                SharedPreferences.Editor e = sp.edit().putString("last" + code, now);
                if (now.equals("over")) e.putLong("over" + code, System.currentTimeMillis());
                e.apply();
                if (text != null) say(code, code, text);
            } catch (java.io.IOException e) { /* no signal: the next check gets it */ }
        }
    }

    private void rematch(SharedPreferences sp, String db, JSONArray list, String code, String name) throws Exception {
        long at = sp.getLong("over" + code, 0);
        if (at == 0) { at = System.currentTimeMillis(); sp.edit().putLong("over" + code, at).apply(); }
        if (System.currentTimeMillis() - at > KEEP || sp.getBoolean("next" + code, false)) return;
        String next = get(db, code, "next");
        if (next == null || !next.matches("[A-Z0-9]{6}") || MainActivity.visible) return;
        sp.edit().putBoolean("next" + code, true).apply();
        for (int i = 0; i < list.length(); i++) if (next.equals(list.getJSONObject(i).getString("c"))) return;   // we made it, or are already in it
        say(code, next, (name.isEmpty() ? "Your mate" : name) + " wants a rematch.");
    }

    /** A short piece of text from the match's room, or null. */
    private static String get(String db, String code, String what) throws java.io.IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(db + "/rooms/" + code + "/" + what + ".json").openConnection();
        try {
            h.setConnectTimeout(12000);
            h.setReadTimeout(12000);
            if (h.getResponseCode() != 200) return null;
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            try (InputStream in = h.getInputStream()) { byte[] b = new byte[256]; for (int n; (n = in.read(b)) > 0 && out.size() < 1000; ) out.write(b, 0, n); }
            String t = out.toString("UTF-8").trim();
            return t.matches("\"[A-Za-z0-9]{1,10}\"") ? t.substring(1, t.length() - 1) : null;
        } finally { h.disconnect(); }
    }

    /** match: which one this is about (one alert each). opens: the code a tap goes to. */
    private void say(String match, String opens, String text) {
        NotificationManager nm = getSystemService(NotificationManager.class);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Your turn", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("When a match needs you");
        nm.createNotificationChannel(ch);
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("skirmish://m/" + opens), this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        nm.notify(match, 1, new Notification.Builder(this, CHANNEL).setSmallIcon(R.drawable.ic_alert).setColor(0xFFD42A1E).setContentTitle("Skirmish").setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text)).setAutoCancel(true).setContentIntent(PendingIntent.getActivity(this, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
    }
}
