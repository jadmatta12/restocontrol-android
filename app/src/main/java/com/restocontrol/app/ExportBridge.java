package com.restocontrol.app;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** Write HTML-generated ZIP / CSV / JSON reports into the device's Downloads folder. */
public final class ExportBridge {
    private static final class Download {
        final OutputStream out;
        final Uri uri;
        Download(OutputStream out, Uri uri) { this.out = out; this.uri = uri; }
    }
    private final Activity activity;
    private final Map<String, Download> pending = new ConcurrentHashMap<>();

    ExportBridge(Activity activity) { this.activity = activity; }

    private void note(String message) {
        activity.runOnUiThread(() -> Toast.makeText(activity, message, Toast.LENGTH_LONG).show());
    }

    @JavascriptInterface
    public synchronized String startDownload(String requestedName, String mime) {
        try {
            String name = requestedName.replaceAll("[^a-zA-Z0-9._-]", "_");
            if (name.isEmpty() || name.equals(".") || name.equals("..")) return "";
            OutputStream out;
            Uri uri = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                values.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/RestoControl");
                values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                uri = activity.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) return "";
                out = activity.getContentResolver().openOutputStream(uri);
            } else {
                File dir = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null) return "";
                if (!dir.exists()) dir.mkdirs();
                out = new FileOutputStream(new File(dir, name));
            }
            if (out == null) return "";
            String token = UUID.randomUUID().toString();
            pending.put(token, new Download(out, uri));
            return token;
        } catch (Exception e) {
            note("Could not start RestoControl download");
            return "";
        }
    }

    @JavascriptInterface
    public synchronized void appendDownload(String token, String data) {
        Download d = pending.get(token);
        if (d == null) return;
        try { d.out.write(Base64.decode(data, Base64.DEFAULT)); }
        catch (Exception e) { cancelDownload(token); }
    }

    @JavascriptInterface
    public synchronized void finishDownload(String token) {
        Download d = pending.remove(token);
        if (d == null) return;
        try {
            d.out.close();
            if (d.uri != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.IS_PENDING, 0);
                activity.getContentResolver().update(d.uri, values, null, null);
            }
            note("Saved to Downloads / RestoControl");
        } catch (Exception e) { note("Could not finish download"); }
    }

    @JavascriptInterface
    public synchronized void cancelDownload(String token) {
        Download d = pending.remove(token);
        if (d == null) return;
        try { d.out.close(); } catch (Exception ignored) { }
        if (d.uri != null) activity.getContentResolver().delete(d.uri, null, null);
    }
}
