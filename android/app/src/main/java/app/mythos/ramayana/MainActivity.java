package app.mythos.ramayana;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Locale;
import java.util.Map;

/** Shows the MYTHOS website from files inside the app. It has no internet access. */
public class MainActivity extends Activity {
    /** Android reserves this address for content inside apps, so it never reaches a real website. */
    private static final String HOST = "appassets.androidplatform.net";
    private static final Map<String, String> TYPES = Map.of(
        "html", "text/html", "css", "text/css", "js", "text/javascript", "svg", "image/svg+xml",
        "webp", "image/webp", "png", "image/png", "woff2", "font/woff2", "webmanifest", "application/manifest+json",
        "json", "application/json", "mp3", "audio/mpeg");

    private WebView web;
    private TextToSpeech voice;
    private volatile boolean voiceReady;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true); // keeps an unfinished game on the phone
        web.getSettings().setAllowFileAccess(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Files());
        web.addJavascriptInterface(new Bridge(), "MythosApp");

        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.BLACK);
        frame.addView(web);
        // Keep the game clear of the status bar, camera cut-out, navigation bar and keyboard.
        frame.setOnApplyWindowInsetsListener((v, in) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
            } else {
                v.setPadding(in.getSystemWindowInsetLeft(), in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom());
            }
            return in;
        });
        setContentView(frame);

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        voice = new TextToSpeech(getApplicationContext(), status -> voiceReady = status == TextToSpeech.SUCCESS);

        if (saved == null || web.restoreState(saved) == null) {
            boolean hindi = Locale.getDefault().getLanguage().equals("hi");
            web.loadUrl("https://" + HOST + (hindi ? "/hi/index.html" : "/index.html"));
        }
    }

    private void goBack() {
        if (web.canGoBack()) web.goBack(); else finish();
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        goBack();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        voice.shutdown();
        web.destroy();
        super.onDestroy();
    }

    /** Lets the "Hear the name" button use the phone's own voice. */
    private class Bridge {
        @JavascriptInterface
        public void speak(String hindi, String english) {
            if (!voiceReady) return;
            Locale hi = new Locale("hi", "IN");
            boolean canHindi = voice.isLanguageAvailable(hi) >= TextToSpeech.LANG_AVAILABLE;
            voice.setLanguage(canHindi ? hi : new Locale("en", "IN"));
            voice.setSpeechRate(0.75f);
            voice.speak(canHindi ? hindi : english, TextToSpeech.QUEUE_FLUSH, null, "name");
        }
    }

    /** Answers every request from the files packed in the app. */
    private class Files extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String path = r.getUrl().getPath();
            if (HOST.equals(r.getUrl().getHost()) && path != null) {
                String name = path.substring(1);
                if (name.isEmpty() || name.endsWith("/")) name += "index.html";
                String type = TYPES.get(name.substring(name.lastIndexOf('.') + 1));
                try {
                    if (type != null) return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, getAssets().open(name));
                } catch (IOException missing) {
                    // answered below
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
    }
}
