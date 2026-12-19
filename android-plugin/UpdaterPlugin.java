package __APP_ID__;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** Downloads a newer APK into the app's cache and hands it to Android's installer. */
@CapacitorPlugin(name = "Updater")
public class UpdaterPlugin extends Plugin {
    private volatile boolean busy = false;

    private File apkFile() {
        File dir = new File(getContext().getCacheDir(), "update");
        dir.mkdirs();
        return new File(dir, "aethergrind.apk");
    }

    /** Whether Android already lets this app start installs (the "install unknown apps" switch). */
    @PluginMethod
    public void canInstall(PluginCall call) {
        boolean ok = Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls();
        JSObject out = new JSObject();
        out.put("value", ok);
        call.resolve(out);
    }

    /** Opens the system page where the person allows this app to install updates. */
    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open settings: " + e.getMessage());
        }
    }

    @PluginMethod
    public void download(final PluginCall call) {
        final String address = call.getString("url");
        if (address == null || !address.startsWith("https://")) { call.reject("A secure download address is required."); return; }
        if (busy) { call.reject("A download is already running."); return; }
        busy = true;
        new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection conn = null;
                try {
                    File target = apkFile(), part = new File(target.getParentFile(), "aethergrind.apk.part");
                    conn = (HttpURLConnection) new URL(address).openConnection();
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(30000);
                    conn.setInstanceFollowRedirects(true);
                    int code = conn.getResponseCode();
                    if (code != 200) throw new Exception("The server answered " + code + ".");
                    long total = conn.getContentLengthLong(), loaded = 0, lastSent = 0;
                    InputStream in = conn.getInputStream();
                    FileOutputStream out = new FileOutputStream(part);
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        loaded += n;
                        long now = System.currentTimeMillis();
                        if (now - lastSent > 150) {
                            lastSent = now;
                            JSObject p = new JSObject();
                            p.put("loaded", loaded);
                            p.put("total", total);
                            notifyListeners("progress", p);
                        }
                    }
                    out.flush();
                    out.close();
                    in.close();
                    if (total > 0 && loaded != total) throw new Exception("The download was cut short.");
                    if (target.exists()) target.delete();
                    if (!part.renameTo(target)) throw new Exception("Could not save the download.");
                    JSObject done = new JSObject();
                    done.put("size", loaded);
                    call.resolve(done);
                } catch (Exception e) {
                    call.reject(e.getMessage() == null ? "Download failed." : e.getMessage());
                } finally {
                    if (conn != null) conn.disconnect();
                    busy = false;
                }
            }
        }).start();
    }

    /** Starts Android's installer for the downloaded file. Android itself asks the person to confirm. */
    @PluginMethod
    public void install(PluginCall call) {
        try {
            File file = apkFile();
            if (!file.exists()) { call.reject("Nothing has been downloaded."); return; }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not start the installer: " + e.getMessage());
        }
    }
}
