package com.signkorean.app;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/** Local Capacitor 8 bridge. No network client, API key or Web Speech dependency. */
@CapacitorPlugin(name = "KoreanTts")
public class KoreanTtsPlugin extends Plugin {
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final List<Runnable> waiting = new ArrayList<>();
    private TextToSpeech engine;
    private boolean initialized, initializing, destroyed;
    private String initError;
    private PluginCall utterance;
    private String utteranceId;
    private int epoch, initGeneration;

    private void ready(Runnable callback) {
        if (destroyed) { callback.run(); return; }
        if (initialized) { callback.run(); return; }
        waiting.add(callback);
        if (initializing) return;
        initializing = true;
        final int generation = ++initGeneration;
        // Constructor callback is asynchronous. All engine access is on the UI thread.
        try {
            engine = new TextToSpeech(getContext(), code -> ui.post(() -> {
                if (destroyed || !initializing || generation != initGeneration) return;
                initError = code == TextToSpeech.SUCCESS ? null : "ENGINE_UNAVAILABLE";
                initialized = true; initializing = false;
                if (initError == null) engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { }
                    @Override public void onDone(String id) { ui.post(() -> finish(id, null)); }
                    @Override public void onError(String id) { ui.post(() -> finish(id, "SYNTHESIS_FAILED")); }
                    @Override public void onError(String id, int error) { onError(id); }
                });
                drain();
            }));
        } catch (RuntimeException error) {
            initError = "ENGINE_UNAVAILABLE"; initialized = true; initializing = false; drain();
        }
        ui.postDelayed(() -> {
            if (!initializing || generation != initGeneration) return;
            initError = "ENGINE_TIMEOUT"; initialized = true; initializing = false; drain();
        }, 10000);
    }

    private void drain() {
        List<Runnable> callbacks = new ArrayList<>(waiting); waiting.clear();
        for (Runnable callback : callbacks) callback.run();
    }

    private Voice koreanVoice() {
        if (engine == null || initError != null || destroyed || engine.getVoices() == null) return null;
        // Prefer an installed offline voice; never claim a network voice works offline.
        return engine.getVoices().stream()
            .filter(v -> "ko".equals(v.getLocale().getLanguage()))
            .filter(v -> !v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))
            .sorted(Comparator.comparing(Voice::isNetworkConnectionRequired)
                .thenComparing(v -> !"KR".equals(v.getLocale().getCountry()))
                .thenComparing(Voice::getName))
            .findFirst().orElse(null);
    }

    private JSObject statusValue() {
        JSObject value = new JSObject();
        Voice voice = koreanVoice();
        int language = engine != null && initError == null && !destroyed
            ? engine.isLanguageAvailable(Locale.KOREA) : TextToSpeech.LANG_NOT_SUPPORTED;
        boolean available = voice != null && language >= TextToSpeech.LANG_AVAILABLE;
        value.put("available", available);
        value.put("offline", available && !voice.isNetworkConnectionRequired());
        value.put("language", "ko-KR");
        value.put("engine", engine == null ? "" : engine.getDefaultEngine());
        value.put("voice", voice == null ? "" : voice.getName());
        value.put("reason", available ? "" : initError != null ? initError : "KOREAN_DATA_MISSING");
        return value;
    }

    @PluginMethod public void status(PluginCall call) {
        ui.post(() -> {
            if (initialized && initError != null && !destroyed) {
                if (engine != null) engine.shutdown();
                engine = null; initialized = false; initError = null;
            }
            ready(() -> { try { call.resolve(statusValue()); } catch (RuntimeException e) { call.reject("ENGINE_UNAVAILABLE"); } });
        });
    }

    @PluginMethod public void speak(PluginCall call) {
        final String phrase = call.getString("text", "");
        final String request = call.getString("requestId", "");
        if (phrase.length() > 100 || !phrase.matches(".*[가-힣].*")) { call.reject("INVALID_KOREAN_TEXT"); return; }
        ui.post(() -> {
            final int requestEpoch = epoch;
            ready(() -> {
                if (requestEpoch != epoch || destroyed) { call.reject("CANCELLED"); return; }
                try {
                    JSObject state = statusValue();
                    if (!Boolean.TRUE.equals(state.getBool("available"))) { call.reject(state.getString("reason")); return; }
                    cancel();
                    Voice voice = koreanVoice();
                    if (engine.setLanguage(Locale.KOREA) < TextToSpeech.LANG_AVAILABLE || engine.setVoice(voice) == TextToSpeech.ERROR) {
                        call.reject("KOREAN_DATA_MISSING"); return;
                    }
                    engine.setSpeechRate(0.86f); engine.setPitch(1.0f);
                    utterance = call; utteranceId = request;
                    int result = engine.speak(phrase, TextToSpeech.QUEUE_FLUSH, new Bundle(), request);
                    if (result == TextToSpeech.ERROR) finish(request, "SYNTHESIS_FAILED");
                    ui.postDelayed(() -> {
                        if (request.equals(utteranceId)) { finish(request, "SYNTHESIS_TIMEOUT"); engine.stop(); }
                    }, 20000);
                } catch (RuntimeException e) { cancel(); call.reject("SYNTHESIS_FAILED"); }
            });
        });
    }

    private void finish(String id, String error) {
        if (utterance == null || !id.equals(utteranceId)) return;
        PluginCall call = utterance; utterance = null; utteranceId = null;
        if (error == null) call.resolve(); else call.reject(error);
    }

    private void cancel() {
        epoch++;
        if (engine != null && initialized && initError == null) engine.stop();
        if (utterance != null) { utterance.reject("CANCELLED"); utterance = null; utteranceId = null; }
    }

    @PluginMethod public void stop(PluginCall call) { ui.post(() -> { cancel(); call.resolve(); }); }
    @PluginMethod public void openSettings(PluginCall call) {
        ui.post(() -> {
            try {
                cancel(); if (engine != null) engine.shutdown();
                engine = null; initialized = false; initializing = false; initError = null; initGeneration++; drain();
                getActivity().startActivity(new Intent("com.android.settings.TTS_SETTINGS")); call.resolve();
            }
            catch (RuntimeException e) { call.reject("SETTINGS_UNAVAILABLE"); }
        });
    }
    @Override protected void handleOnPause() { ui.post(this::cancel); }
    @Override protected void handleOnDestroy() {
        ui.post(() -> { cancel(); destroyed = true; initError = "ENGINE_UNAVAILABLE"; drain(); if (engine != null) engine.shutdown(); });
    }
}
