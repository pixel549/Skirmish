package dev.jake.skirmish;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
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
    protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }

    class Bridge {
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
