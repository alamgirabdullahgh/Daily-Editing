package com.dailyediting.studio;
import android.content.ContentValues;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import com.yausername.ffmpeg.FFmpeg;
import com.yausername.youtubedl_android.YoutubeDL;
import com.yausername.youtubedl_android.YoutubeDLRequest;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle s) {
        registerPlugin(UpdaterPlugin.class);
        super.onCreate(s);
        getBridge().getWebView().addJavascriptInterface(new Dl(), "DRDl");
        BgUpdater.schedule(this, 60 * 1000L);
    }
    @Override public void onPause() { BgUpdater.fg = false; super.onPause(); }
    @Override public void onResume() { super.onResume(); BgUpdater.fg = true; BgUpdater.clearNotice(this); }
    private void toast(String t) { runOnUiThread(() -> android.widget.Toast.makeText(this, t, android.widget.Toast.LENGTH_LONG).show()); }
    private void js(int p, String path, String err) {
        runOnUiThread(() -> getBridge().getWebView().evaluateJavascript("drFetch(" + p + "," + org.json.JSONObject.quote(path) + "," + org.json.JSONObject.quote(err) + ")", null));
    }
    private class Dl {
        @JavascriptInterface public void fetch(String url) {
            new Thread(() -> {
                try {
                    if (!url.startsWith("https://")) throw new Exception("https লিংক দিন");
                    js(-1, "", "");
                    YoutubeDL.getInstance().init(getApplicationContext());
                    FFmpeg.getInstance().init(getApplicationContext());
                    android.content.SharedPreferences sp = getSharedPreferences("ytdl", 0);
                    if (System.currentTimeMillis() - sp.getLong("up", 0) > 86400000L) {
                        try {
                            YoutubeDL.getInstance().updateYoutubeDL(getApplicationContext(), YoutubeDL.UpdateChannel._STABLE);
                            sp.edit().putLong("up", System.currentTimeMillis()).apply();
                        } catch (Exception ignored) { }
                    }
                    File dir = new File(getCacheDir(), "link");
                    dir.mkdirs();
                    for (File f : dir.listFiles()) f.delete();
                    YoutubeDLRequest r = new YoutubeDLRequest(url);
                    r.addOption("--no-playlist");
                    r.addOption("-f", "bv*[height<=720][vcodec^=avc]+ba[ext=m4a]/b[height<=720][ext=mp4]/bv*[height<=720]+ba/b");
                    r.addOption("--merge-output-format", "mp4");
                    r.addOption("-o", dir.getAbsolutePath() + "/video.%(ext)s");
                    YoutubeDL.getInstance().execute(r, "link", (p, eta, line) -> {
                        if (p >= 0) js(Math.round(p), "", "");
                        return kotlin.Unit.INSTANCE;
                    });
                    File out = null;
                    for (File f : dir.listFiles()) if (out == null || f.length() > out.length()) out = f;
                    if (out == null) throw new Exception("ভিডিও পাওয়া যায়নি");
                    js(100, "file://" + out.getAbsolutePath(), "");
                } catch (Exception e) {
                    String t = String.valueOf(e.getMessage());
                    int i = t.lastIndexOf("ERROR:");
                    if (i >= 0) t = t.substring(i);
                    js(0, "", "নামানো গেল না: " + (t.length() > 200 ? t.substring(0, 200) : t));
                }
            }).start();
        }
        private final java.util.Map<String, java.io.OutputStream> os = new java.util.HashMap<>();
        private final java.util.Map<String, String> where = new java.util.HashMap<>();
        private final java.util.Map<String, android.net.Uri> uris = new java.util.HashMap<>();
        @JavascriptInterface public void begin(String id, String name, String mime) {
            try {
                java.io.OutputStream o;
                if (android.os.Build.VERSION.SDK_INT >= 29) {
                    android.content.ContentValues v = new android.content.ContentValues();
                    v.put("_display_name", name); v.put("mime_type", mime); v.put("relative_path", "Download/DailyEditing");
                    android.net.Uri u = getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    o = getContentResolver().openOutputStream(u); uris.put(id, u);
                } else {
                    java.io.File f = new java.io.File(getExternalFilesDir(android.os.Environment.DIRECTORY_DOWNLOADS), name);
                    o = new java.io.FileOutputStream(f); where.put(id, f.getAbsolutePath());
                }
                os.put(id, o);
            } catch (Exception e) { toast("সেভ শুরু করা যায়নি: " + e.getMessage()); }
        }
        @JavascriptInterface public void chunk(String id, String b64) {
            try { OutputStream o = os.get(id); if (o != null) o.write(Base64.decode(b64, Base64.DEFAULT)); }
            catch (Exception e) { toast("সেভ করতে সমস্যা: " + e.getMessage()); }
        }

        @JavascriptInterface public void end(String id, boolean quiet) {
            try {
                OutputStream o = os.remove(id);
                if (o == null) { toast("সেভ হয়নি"); return; }
                o.flush(); o.close();
                String w = where.remove(id);
                uris.remove(id);
                if (!quiet) toast(w == null ? "✅ ডাউনলোড হয়েছে — Downloads/DailyEditing ফোল্ডারে" : "✅ সেভ হয়েছে: " + w);
            } catch (Exception e) { toast("সেভ শেষ করা যায়নি: " + e.getMessage()); }
        }

        
    }
}
