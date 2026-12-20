package com.agnes.ourcalendar;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * 우리의 캘린더 웹앱을 그대로 띄우는 화면.
 * 웹앱이 저장하는 값(Firebase 주소·공유코드·일정)을 위젯용으로 폰 안에 복사해 둔다.
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/www/index.html";
    private static final int PICK_FILE = 41;

    private WebView web;
    private WebViewAssetLoader loader;
    private ValueCallback<Uri[]> pending;

    // 웹앱 쪽에 심는 코드: 저장할 때마다 위젯용 값을 넘기고, 내보내기(다운로드)를 받아낸다.
    private static final String BRIDGE_JS =
            "(function(){" +
            " if (window.__ourBridge) return; window.__ourBridge = true;" +
            " var KEYS = ['shared-calendar-data','firebase-config','firebase-code','google-imported-events'];" +
            " function push(k){ try {" +
            "  var v = localStorage.getItem(k);" +
            "  if (k==='shared-calendar-data' || k==='google-imported-events') {" +
            "   var evs = []; var names = null;" +
            "   if (v) { var d = JSON.parse(v); var list = Array.isArray(d) ? d : (d.events||[]); names = Array.isArray(d) ? null : (d.userNames||null);" +
            "    evs = list.map(function(e){ return {id:e.id,date:e.date,endDate:e.endDate||'',title:e.title,user:e.user,repeat:e.repeat||'none',category:e.category||'',isDday:!!e.isDday}; }); }" +
            "   OurApp.saveEvents(k, JSON.stringify(evs), names ? JSON.stringify(names) : '');" +
            "  } else if (k==='firebase-config') {" +
            "   var url = ''; if (v) { try { url = JSON.parse(v).databaseURL || ''; } catch(e){} }" +
            "   OurApp.saveDb(url);" +
            "  } else if (k==='firebase-code') { OurApp.saveCode(v || ''); }" +
            " } catch(e) {} }" +
            " KEYS.forEach(push);" +
            " var P = Storage.prototype, set = P.setItem, rem = P.removeItem;" +
            " P.setItem = function(k,v){ set.call(this,k,v); if (this===localStorage && KEYS.indexOf(k)>=0) push(k); };" +
            " P.removeItem = function(k){ rem.call(this,k); if (this===localStorage && KEYS.indexOf(k)>=0) push(k); };" +
            " var blobs = {}; var make = URL.createObjectURL.bind(URL);" +
            " URL.createObjectURL = function(b){ var u = make(b); blobs[u] = b; return u; };" +
            " var click = HTMLAnchorElement.prototype.click;" +
            " HTMLAnchorElement.prototype.click = function(){" +
            "  var b = blobs[this.href];" +
            "  if (this.download && b) { var name = this.download; b.text().then(function(t){ OurApp.saveFile(name, t); }); return; }" +
            "  return click.call(this); };" +
            "})();";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.parseColor("#0A0A1F"));
        getWindow().setNavigationBarColor(Color.parseColor("#0A0A1F"));

        loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0A0A1F"));
        // 웹뷰는 자기 여백(padding)을 무시하므로, 바깥 틀에 상태바·내비게이션바·키보드 높이만큼 여백을 준다.
        // 폰마다 상태바 높이가 달라도 실제 값을 받아 맞추므로 기종과 상관없이 잘리지 않는다.
        android.widget.FrameLayout frame = new android.widget.FrameLayout(this);
        frame.setBackgroundColor(Color.parseColor("#0A0A1F"));
        frame.addView(web, new android.widget.FrameLayout.LayoutParams(
                android.view.ViewGroup.LayoutParams.MATCH_PARENT, android.view.ViewGroup.LayoutParams.MATCH_PARENT));
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        } else {
            frame.setFitsSystemWindows(true);
        }
        setContentView(frame);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportMultipleWindows(false); // window.open 은 같은 창 → 아래에서 바깥 앱으로 넘김
        s.setMediaPlaybackRequiresUserGesture(true);

        web.addJavascriptInterface(new Bridge(), "OurApp");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (HOST.equals(u.getHost())) return false;
                // 구글 캘린더로 보내기 같은 바깥 주소는 구글 캘린더 앱/브라우저로 연다
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception e) {
                    toast("열 수 있는 앱이 없어요");
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                view.evaluateJavascript(BRIDGE_JS, null);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = callback;
                try {
                    startActivityForResult(params.createIntent(), PICK_FILE);
                } catch (Exception e) {
                    pending = null;
                    toast("파일을 고를 수 없어요");
                    return false;
                }
                return true;
            }
        });

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == PICK_FILE && pending != null) {
            pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            pending = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        super.onPause();
        CalendarWidgetProvider.renderAll(this);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        // 열린 창(모달)이 있으면 그것만 닫고, 없으면 앱을 닫는다
        web.evaluateJavascript(
                "(function(){var m=document.querySelectorAll('.modal-overlay.active');" +
                "var v=document.querySelector('.image-viewer.active');" +
                "if(v){v.classList.remove('active');return 1;}" +
                "if(m.length){m[m.length-1].classList.remove('active');return 1;}return 0;})()",
                r -> { if (!"1".equals(r)) MainActivity.super.onBackPressed(); });
    }

    private void toast(String msg) {
        runOnUiThread(() -> Toast.makeText(this, msg, Toast.LENGTH_SHORT).show());
    }

    private final class Bridge {
        @JavascriptInterface
        public void saveEvents(String key, String eventsJson, String namesJson) {
            android.content.SharedPreferences.Editor ed = Store.prefs(MainActivity.this).edit();
            if ("shared-calendar-data".equals(key)) {
                ed.putString(Store.EVENTS, eventsJson);
                if (namesJson != null && !namesJson.isEmpty()) {
                    try {
                        new JSONObject(namesJson);
                        ed.putString(Store.USER_NAMES, namesJson);
                    } catch (Exception ignored) {}
                }
            } else {
                ed.putString(Store.LOCAL_EVENTS, eventsJson);
            }
            ed.apply();
            CalendarWidgetProvider.renderAll(MainActivity.this);
        }

        @JavascriptInterface
        public void saveDb(String url) {
            String clean = url == null ? "" : url.trim();
            if (!clean.isEmpty() && !clean.startsWith("https://")) clean = "";
            Store.prefs(MainActivity.this).edit().putString(Store.DB_URL, clean).apply();
        }

        @JavascriptInterface
        public void saveCode(String code) {
            Store.prefs(MainActivity.this).edit().putString(Store.SHARE_CODE, code == null ? "" : code.trim()).apply();
            CalendarWidgetProvider.refreshNow(MainActivity.this);
        }

        @JavascriptInterface
        public void saveFile(String name, String text) {
            try {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Downloads.DISPLAY_NAME, name);
                cv.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                ContentResolver cr = getContentResolver();
                Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) throw new Exception("no uri");
                try (OutputStream out = cr.openOutputStream(uri)) {
                    out.write(text.getBytes(StandardCharsets.UTF_8));
                }
                toast("다운로드 폴더에 저장했어요: " + name);
            } catch (Exception e) {
                toast("저장하지 못했어요");
            }
        }
    }
}
