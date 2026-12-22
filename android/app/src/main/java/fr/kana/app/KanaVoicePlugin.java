package fr.kana.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.MissingResourceException;
import java.util.Set;

/**
 * Voix japonaise du téléphone (la WebView n'a pas speechSynthesis). Seulement une voix installée :
 * jamais une voix qui passe par le réseau. Essaie le moteur choisi dans Android, puis celui de Google.
 */
@CapacitorPlugin(name = "KanaVoice")
public class KanaVoicePlugin extends Plugin {

    private static final String[] ENGINES = { null, "com.google.android.tts" };
    private static final float RATE = 0.9f;

    private TextToSpeech tts;
    private boolean ready;
    private boolean starting;
    private final List<Runnable> waiting = new ArrayList<>();

    /** Voix disponible ? Relance la recherche si elle ne l'était pas (voix installée entre-temps). */
    @PluginMethod
    public void status(PluginCall call) {
        prepare(() -> {
            JSObject result = new JSObject();
            result.put("available", ready);
            call.resolve(result);
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text");
        if (text == null || text.isEmpty()) {
            call.reject("Texte manquant");
            return;
        }
        prepare(() -> {
            if (!ready) {
                call.reject("Aucune voix japonaise installée");
                return;
            }
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "kana");
            call.resolve();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (tts != null) tts.stop();
            call.resolve();
        });
    }

    /** Réglages de synthèse vocale d'Android, où s'installe une voix. */
    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            getActivity().startActivity(new Intent("com.android.settings.TTS_SETTINGS"));
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("Réglages introuvables", e);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) tts.shutdown();
        tts = null;
        ready = false;
    }

    // Tout l'état vit sur le fil principal, où Android rappelle aussi l'initialisation.
    private void prepare(Runnable then) {
        getActivity().runOnUiThread(() -> {
            if (ready) {
                then.run();
                return;
            }
            waiting.add(then);
            if (starting) return;
            starting = true;
            tryEngine(0);
        });
    }

    private void tryEngine(int index) {
        if (tts != null) tts.shutdown();
        tts = null;
        if (index >= ENGINES.length) {
            finish(false);
            return;
        }
        // Le rappel peut arriver avant la fin du constructeur (moteur absent) : on le remet dans la file.
        tts = new TextToSpeech(
            getContext(),
            status -> getBridge().executeOnMainThread(() -> getBridge().getWebView().post(() -> {
                if (status == TextToSpeech.SUCCESS && tts != null && useJapanese(tts)) finish(true);
                else tryEngine(index + 1);
            })),
            ENGINES[index]
        );
    }

    private void finish(boolean found) {
        ready = found;
        starting = false;
        List<Runnable> actions = new ArrayList<>(waiting);
        waiting.clear();
        for (Runnable action : actions) action.run();
    }

    private static boolean useJapanese(TextToSpeech engine) {
        Set<Voice> voices;
        try {
            voices = engine.getVoices();
        } catch (RuntimeException e) {
            // Certains moteurs échouent ici au lieu de rendre une liste vide.
            return false;
        }
        if (voices == null) return false;
        Voice best = null;
        for (Voice voice : voices) {
            if (voice == null || !isJapanese(voice.getLocale()) || voice.isNetworkConnectionRequired()) continue;
            Set<String> features = voice.getFeatures();
            if (features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
            if (best == null || voice.getQuality() > best.getQuality()) best = voice;
        }
        if (best == null || engine.setVoice(best) != TextToSpeech.SUCCESS) return false;
        engine.setSpeechRate(RATE);
        return true;
    }

    /** Selon le moteur, la langue est notée « ja » ou « jpn ». */
    private static boolean isJapanese(Locale locale) {
        if (locale == null) return false;
        try {
            return "jpn".equals(locale.getISO3Language());
        } catch (MissingResourceException e) {
            return false;
        }
    }
}
