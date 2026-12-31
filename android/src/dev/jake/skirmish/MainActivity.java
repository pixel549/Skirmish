package dev.jake.skirmish;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The game's website in a window of its own. The page comes from the site, so everyone is on the same version without a new
 * APK. If the site can't be reached, the copy in assets/ is shown instead, under the same address so it keeps the same saves.
 */
public class MainActivity extends Activity {
    static final String SITE = "https://pixel549.github.io/Skirmish/";
    static volatile boolean visible = false;    // no alerts while the game is on screen
    private WebView web;
    private String code = "";       // a match someone's link asked for, until the page takes it
    private boolean spare = false;  // showing the built-in copy

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (b == null) code = codeIn(getIntent());
        web = new WebView(this);
        web.setBackgroundColor(0xFFFBF0D9);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "SkirmishApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String scheme = r.getUrl().getScheme();
                if ("https".equals(scheme) || "http".equals(scheme)) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException e) { /* no browser */ }
                }
                return true;    // nothing but the game is ever shown in here
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) builtIn();
            }

            @Override
            public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) {
                if (r.isForMainFrame()) builtIn();
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                recreate();     // Android took the page's memory back; matches are kept online, so just start again
                return true;
            }
        });
        setContentView(web);
        web.loadUrl(SITE);
    }

    private void builtIn() {
        if (spare) return;
        spare = true;
        web.post(new Runnable() {
            @Override
            public void run() {
                try (InputStream in = getAssets().open("index.html")) {
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buf = new byte[65536];
                    for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                    web.loadDataWithBaseURL(SITE, out.toString("UTF-8"), "text/html", "UTF-8", SITE);
                } catch (IOException e) { /* it's in the APK */ }
            }
        });
    }

    /** The match code in skirmish://m/CODE or https://.../Skirmish/#m=CODE, or "". Letters and digits only. */
    static String codeIn(Intent i) {
        Uri u = i == null ? null : i.getData();
        if (u == null) return "";
        Matcher m = Pattern.compile("(?:[#&]m=|^skirmish://m/)([A-Z0-9]{6})(?![A-Z0-9])").matcher(u.toString());
        return m.find() ? m.group(1) : "";
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        String c = codeIn(i);
        if (c.isEmpty()) return;
        code = c;
        web.evaluateJavascript("window.openCode ? (openCode('" + c + "'), true) : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) { if ("true".equals(v)) code = ""; }
        });
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? goBack() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onStart() { super.onStart(); visible = true; }

    @Override
    protected void onStop() { super.onStop(); visible = false; TurnJob.soon(this, 1); }

    @Override
    public void onRequestPermissionsResult(int n, String[] p, int[] r) { super.onRequestPermissionsResult(n, p, r); alertsChanged(); }

    private void alertsChanged() { TurnJob.plan(this); web.evaluateJavascript("window.alertsChanged && alertsChanged()", null); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); alertsChanged(); }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }

    class Bridge {
        // ---- since build 10 ----
        @JavascriptInterface
        public int build() { return 10; }     // same as versionCode

        /** The matches to look out for. See TurnJob. */
        @JavascriptInterface
        public void watch(String db, String list) { TurnJob.watch(MainActivity.this, db, list); }

        /** The page has shown the player how this match stands. */
        @JavascriptInterface
        public void saw(String match, String turn) { if (match.matches("[A-Z0-9]{6}")) TurnJob.saw(MainActivity.this, match, turn); }

        @JavascriptInterface
        public boolean alerts() { return TurnJob.on(MainActivity.this); }

        /** want: on or off. Turning them on may need Android's permission box, or its settings page once that's been refused. */
        @JavascriptInterface
        public void setAlerts(final boolean want) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    TurnJob.prefs(MainActivity.this).edit().putBoolean("on", want).apply();
                    if (want && !getSystemService(NotificationManager.class).areNotificationsEnabled()) {
                        boolean asked = TurnJob.prefs(MainActivity.this).getBoolean("asked", false);
                        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED && (!asked || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
                            TurnJob.prefs(MainActivity.this).edit().putBoolean("asked", true).apply();
                            requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, 1);
                            return;
                        }
                        startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
                    }
                    alertsChanged();
                }
            });
        }

        @JavascriptInterface
        public String paste() {
            try {
                ClipData c = ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).getPrimaryClip();
                CharSequence t = c == null || c.getItemCount() == 0 ? null : c.getItemAt(0).coerceToText(MainActivity.this);
                return t == null ? "" : t.length() > 1000 ? "" : t.toString();
            } catch (RuntimeException e) { return ""; }
        }

        @JavascriptInterface
        public void buzz() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() { web.performHapticFeedback(HapticFeedbackConstants.LONG_PRESS); }
            });
        }

        /** Keep the screen on, while both players are at it. */
        @JavascriptInterface
        public void awake(final boolean yes) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() { if (yes) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }
            });
        }

        // ---- since build 9 ----
        @JavascriptInterface
        public String code() { String c = code; code = ""; return c; }

        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null));
                }
            });
        }

        @JavascriptInterface
        public void copy(final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Skirmish", text));
                }
            });
        }
    }
}
