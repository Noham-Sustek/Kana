package fr.kana.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Mise à jour depuis les releases GitHub du dépôt. Seul code de l'application qui va sur le réseau,
 * à la demande de l'utilisateur ; les adresses sont construites ici, jamais reçues de la WebView.
 * Android vérifie lui-même que l'APK porte la même signature que l'application installée.
 */
@CapacitorPlugin(name = "KanaUpdater")
public class KanaUpdaterPlugin extends Plugin {

    private static final String RELEASES = "https://github.com/Noham-Sustek/Kana/releases/download/";
    private static final String API = "https://api.github.com/repos/Noham-Sustek/Kana/releases?per_page=100";
    private static final int TIMEOUT_MS = 20_000;
    private static final int MAX_TEXT_BYTES = 4_000_000;
    private static final int BUFFER = 64 * 1024;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void info(PluginCall call) {
        JSObject result = new JSObject();
        result.put("branch", BuildConfig.KANA_BRANCH);
        result.put("build", BuildConfig.KANA_BUILD);
        result.put("commit", BuildConfig.KANA_COMMIT);
        call.resolve(result);
    }

    @PluginMethod
    public void manifest(PluginCall call) {
        String tag = tag(call);
        if (tag != null) resolveText(call, RELEASES + tag + "/version.json");
    }

    @PluginMethod
    public void releases(PluginCall call) {
        resolveText(call, API);
    }

    @PluginMethod
    public void install(PluginCall call) {
        String tag = tag(call);
        if (tag == null) return;
        String sha256 = call.getString("sha256");
        Integer size = call.getInt("size");
        if (sha256 == null || size == null || size <= 0) {
            call.reject("Paramètres manquants");
            return;
        }
        executor.execute(() -> {
            try {
                File folder = new File(getContext().getCacheDir(), "updates");
                if (!folder.isDirectory() && !folder.mkdirs()) throw new IOException("Dossier de cache indisponible");
                File apk = new File(folder, "kana.apk");
                // Installation annulée puis relancée : l'APK déjà téléchargé resservira.
                if (!apk.isFile() || !sha256.equals(hash(apk))) {
                    download(RELEASES + tag + "/kana.apk", apk, size);
                    if (!sha256.equals(hash(apk))) {
                        apk.delete();
                        throw new IOException("Empreinte différente");
                    }
                }
                openInstaller(apk);
                call.resolve();
            } catch (IOException | NoSuchAlgorithmException | ActivityNotFoundException e) {
                call.reject(e.getMessage(), e);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
    }

    private String tag(PluginCall call) {
        String tag = call.getString("tag");
        if (tag != null && tag.matches("android(-[A-Za-z0-9._-]+)?")) return tag;
        call.reject("Release invalide");
        return null;
    }

    private void resolveText(PluginCall call, String url) {
        executor.execute(() -> {
            try {
                HttpURLConnection connection = open(url);
                try (InputStream in = connection.getInputStream()) {
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buffer = new byte[BUFFER];
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                        if (out.size() > MAX_TEXT_BYTES) throw new IOException("Réponse trop longue");
                    }
                    JSObject result = new JSObject();
                    result.put("text", out.toString("UTF-8"));
                    call.resolve(result);
                } finally {
                    connection.disconnect();
                }
            } catch (IOException e) {
                call.reject(e.getMessage(), e);
            }
        });
    }

    private HttpURLConnection open(String url) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(TIMEOUT_MS);
        connection.setReadTimeout(TIMEOUT_MS);
        connection.setUseCaches(false);
        connection.setRequestProperty("User-Agent", "Kana-Android");
        int status = connection.getResponseCode();
        if (status != HttpURLConnection.HTTP_OK) {
            connection.disconnect();
            throw new IOException("HTTP " + status);
        }
        return connection;
    }

    private void download(String url, File target, long size) throws IOException {
        HttpURLConnection connection = open(url);
        try (InputStream in = connection.getInputStream(); OutputStream out = new FileOutputStream(target)) {
            byte[] buffer = new byte[BUFFER];
            long done = 0;
            int lastPercent = -1;
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
                done += read;
                if (done > size) throw new IOException("Fichier plus gros qu'annoncé");
                int percent = (int) ((done * 100) / size);
                if (percent != lastPercent) {
                    lastPercent = percent;
                    JSObject event = new JSObject();
                    event.put("value", percent / 100.0);
                    notifyListeners("progress", event);
                }
            }
        } finally {
            connection.disconnect();
        }
    }

    private static String hash(File file) throws IOException, NoSuchAlgorithmException {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(file)) {
            byte[] buffer = new byte[BUFFER];
            int read;
            while ((read = in.read(buffer)) != -1) digest.update(buffer, 0, read);
        }
        StringBuilder hex = new StringBuilder();
        for (byte b : digest.digest()) hex.append(Character.forDigit((b >> 4) & 0xf, 16)).append(Character.forDigit(b & 0xf, 16));
        return hex.toString();
    }

    private void openInstaller(File apk) {
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
    }
}
