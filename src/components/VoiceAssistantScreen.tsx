import { useEffect, useRef, useState } from "react";
import {
  Loader2,
  Mic,
  Send,
  Square,
  Trash2,
  Volume2,
  WifiOff,
} from "lucide-react";
import { MAIN_CROPS, PAKISTAN_DISTRICTS } from "../data/pakistanData";
import type {
  FarmerProfile,
  SavedAdviceEntry,
  VoiceDialect,
} from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";
import { blobToBase64 } from "../utils/imageUtils";
import { speakText, stopSpeaking } from "../utils/audioPlayer";
import {
  deleteSavedAdviceEntry,
  getSavedAdviceList,
  saveAdviceEntry,
} from "../utils/offlineStore";
import { buildAppContextForAssistant } from "../utils/appContextBuilder";

interface VoiceAssistantScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  isOnline: boolean;
}

export function VoiceAssistantScreen({
  profile,
  t,
  isOnline,
}: VoiceAssistantScreenProps) {
  const lang = profile.language;
  const [dialect, setDialect] = useState<VoiceDialect>(() =>
    lang === "ps" ? "ps" : "ur"
  );
  const [questionInput, setQuestionInput] = useState("");
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedAdvice, setSavedAdvice] = useState<SavedAdviceEntry[]>(() =>
    getSavedAdviceList()
  );

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [audioLoadingId, setAudioLoadingId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      stopSpeaking();
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore recorder stop errors on unmount
        }
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((track) => track.stop());
        micStreamRef.current = null;
      }
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
    };
  }, []);

  const districtName = (() => {
    if (profile.customDistrict?.trim()) return profile.customDistrict.trim();
    const match = PAKISTAN_DISTRICTS.find((d) => d.id === profile.districtId);
    return match ? match.names.en : "Multan";
  })();

  const cropNames = profile.crops
    .map((id) => MAIN_CROPS.find((c) => c.id === id)?.names.en)
    .filter((v): v is string => Boolean(v));

  async function askQuestion(rawQuestion: string, targetDialect: VoiceDialect) {
    const clean = rawQuestion.trim();
    if (!clean) return;
    if (!isOnline) {
      setErrorMsg(t.voiceAssistant.offlineError);
      return;
    }

    setErrorMsg("");
    setAsking(true);

    const recentHistory = savedAdvice
      .slice(0, 3)
      .reverse()
      .flatMap((item) => [
        { role: "user" as const, text: item.question },
        { role: "assistant" as const, text: item.answer },
      ]);

    try {
      const apiLang = targetDialect === "pa" ? "ur" : targetDialect;
      const appContext = buildAppContextForAssistant(profile);
      const res = await fetch("/api/crop-doctor/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: clean,
          language: apiLang,
          voiceDialect: targetDialect,
          district: districtName,
          crops: cropNames,
          history: recentHistory,
          appContext,
        }),
      });
      const data = (await res.json()) as { answer?: string; message?: string };
      if (!res.ok || !data.answer) {
        setErrorMsg(data.message || t.voiceAssistant.genericError);
        return;
      }

      const nextList = saveAdviceEntry({
        source: "voice_assistant",
        dialect: targetDialect,
        question: clean,
        answer: data.answer,
        cropId: profile.crops[0],
      });
      setSavedAdvice(nextList);
      setQuestionInput("");

      const latest = nextList[0];
      if (latest && !unmountedRef.current) {
        handlePlayAudio(latest.id, latest.answer, latest.dialect);
      }
    } catch {
      setErrorMsg(t.voiceAssistant.genericError);
    } finally {
      if (!unmountedRef.current) {
        setAsking(false);
      }
    }
  }

  async function handleStartRecording() {
    setErrorMsg("");
    if (!isOnline) {
      setErrorMsg(t.voiceAssistant.offlineError);
      return;
    }
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setErrorMsg(t.voiceAssistant.micDeniedError);
      return;
    }

    stopSpeaking();
    setSpeakingId(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (unmountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      micStreamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        if (micStreamRef.current) {
          micStreamRef.current.getTracks().forEach((track) => track.stop());
          micStreamRef.current = null;
        }
        if (unmountedRef.current) return;

        setRecording(false);
        setRecordSeconds(0);

        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 400) return;

        setTranscribing(true);
        try {
          const base64 = await blobToBase64(blob);
          const apiLang = dialect === "pa" ? "ur" : dialect;
          const res = await fetch("/api/crop-doctor/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType,
              language: apiLang,
              voiceDialect: dialect,
            }),
          });
          const data = (await res.json()) as {
            transcript?: string;
            message?: string;
          };
          if (!res.ok) {
            setErrorMsg(data.message || t.voiceAssistant.genericError);
            return;
          }
          const text = (data.transcript || "").trim();
          if (text) {
            setQuestionInput(text);
            await askQuestion(text, dialect);
          }
        } catch {
          setErrorMsg(t.voiceAssistant.genericError);
        } finally {
          if (!unmountedRef.current) {
            setTranscribing(false);
          }
        }
      };

      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrorMsg(t.voiceAssistant.micDeniedError);
    }
  }

  function handleStopRecording() {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  }

  function handlePlayAudio(id: string, text: string, targetDialect: VoiceDialect) {
    if (speakingId === id || audioLoadingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      setAudioLoadingId(null);
      return;
    }
    void speakText(text, targetDialect, {
      onLoading: () => {
        setAudioLoadingId(id);
        setSpeakingId(null);
      },
      onPlay: () => {
        setAudioLoadingId(null);
        setSpeakingId(id);
      },
      onEnd: () => {
        setAudioLoadingId(null);
        setSpeakingId(null);
      },
    });
  }

  const dialectButtons: Array<{ code: VoiceDialect; label: string }> = [
    { code: "ur", label: t.voiceAssistant.dialects.ur },
    { code: "pa", label: t.voiceAssistant.dialects.pa },
    { code: "ps", label: t.voiceAssistant.dialects.ps },
    { code: "en", label: t.voiceAssistant.dialects.en },
  ];

  const isDialectRtl = dialect === "ur" || dialect === "pa" || dialect === "ps";

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C15]">
          {t.voiceAssistant.title}
        </h1>
        <p className="text-sm sm:text-base text-[#425449]">
          {t.voiceAssistant.subtitle}
        </p>
      </div>

      {/* Offline Info Strip */}
      <div className="rounded-2xl bg-[#EDF5F0] border border-[#C7DEC9] px-4 py-3 text-xs sm:text-sm font-semibold text-[#1B5E3A] flex items-center gap-2.5">
        {!isOnline && <WifiOff className="w-4 h-4 shrink-0 text-[#B45309]" aria-hidden="true" />}
        <span>{t.voiceAssistant.savedOfflineBanner}</span>
      </div>

      {/* Dialect Selector + Large Voice Mic Card */}
      <section className="kd-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <div className="text-sm font-extrabold text-[#111C15]">
            {t.voiceAssistant.dialectLabel}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {dialectButtons.map((btn) => {
              const active = dialect === btn.code;
              return (
                <button
                  key={btn.code}
                  type="button"
                  onClick={() => setDialect(btn.code)}
                  aria-pressed={active}
                  className={`min-h-[48px] px-3 rounded-2xl border-2 font-extrabold text-sm sm:text-base transition-colors ${
                    active
                      ? "border-[#1B5E3A] bg-[#EDF5F0] text-[#1B5E3A]"
                      : "border-[#DCE2D7] bg-white text-[#111C15] hover:bg-[#F7F8F5]"
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Big Tap-to-Speak Button (56px+) */}
        <div className="flex flex-col items-center gap-3 pt-1">
          <button
            type="button"
            disabled={transcribing || asking}
            onClick={() =>
              recording
                ? handleStopRecording()
                : void handleStartRecording()
            }
            className={`w-full min-h-[60px] px-6 py-4 rounded-2xl font-extrabold text-base sm:text-lg flex items-center justify-center gap-3 shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 ${
              recording
                ? "bg-[#991B1B] hover:bg-[#7F1D1D] text-white"
                : "bg-[#1B5E3A] hover:bg-[#13462A] text-white"
            }`}
          >
            {transcribing || asking ? (
              <Loader2 className="w-6 h-6 animate-spin shrink-0" aria-hidden="true" />
            ) : recording ? (
              <Square className="w-5 h-5 shrink-0 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="w-6 h-6 shrink-0" aria-hidden="true" />
            )}
            <span>
              {transcribing
                ? t.voiceAssistant.processingVoice
                : asking
                  ? t.voiceAssistant.thinkingAnswer
                  : recording
                    ? `${t.voiceAssistant.listeningNow} (${recordSeconds}s)`
                    : t.voiceAssistant.tapToSpeak}
            </span>
          </button>

          {/* Animated Wave Bars while Recording */}
          {recording && (
            <div className="flex items-center justify-center gap-1.5 h-6" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  style={{ animationDelay: `${bar * 120}ms` }}
                  className="kd-wave-bar w-1.5 h-5 rounded-full bg-[#991B1B]"
                />
              ))}
            </div>
          )}
        </div>

        {/* Text Input Fallback */}
        <div className="space-y-2 pt-2 border-t border-[#EAEFEA]">
          <label
            htmlFor="voice-question-input"
            className="block text-xs sm:text-sm font-bold text-[#425449]"
          >
            {t.voiceAssistant.typeHint}
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askQuestion(questionInput, dialect);
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              id="voice-question-input"
              type="text"
              dir={isDialectRtl ? "rtl" : "ltr"}
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder={t.voiceAssistant.inputPlaceholder}
              className="flex-1 min-h-[50px] px-4 rounded-2xl border border-[#C7D1C0] bg-[#F8FAF7] text-base text-[#111C15] placeholder:text-[#5B6D62]"
            />
            <button
              type="submit"
              disabled={!questionInput.trim() || asking || transcribing}
              className="min-h-[50px] px-6 rounded-2xl bg-[#111C15] hover:bg-[#1B5E3A] disabled:opacity-45 text-white font-extrabold text-base inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{t.voiceAssistant.askBtn}</span>
            </button>
          </form>
        </div>

        {/* Quick Urdu / Punjabi Sample Prompts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {t.voiceAssistant.quickPrompts.map((promptText, idx) => (
            <button
              key={idx}
              type="button"
              disabled={asking || transcribing}
              dir="rtl"
              onClick={() => {
                const chosenDialect: VoiceDialect = idx === 1 ? "pa" : "ur";
                setDialect(chosenDialect);
                setQuestionInput(promptText);
                void askQuestion(promptText, chosenDialect);
              }}
              className="min-h-[48px] px-3.5 py-2.5 rounded-2xl border border-[#DCE2D7] bg-[#F7F9F5] hover:bg-[#EDF5F0] text-xs sm:text-sm font-bold text-[#111C15] text-start transition-colors"
            >
              {promptText}
            </button>
          ))}
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm font-bold text-[#991B1B]"
          >
            {errorMsg}
          </p>
        )}
      </section>

      {/* Saved Voice & Offline Advice History */}
      <section className="space-y-3">
        <h2 className="text-lg sm:text-xl font-extrabold text-[#111C15]">
          {t.voiceAssistant.historyTitle}
        </h2>

        {asking && (
          <div className="kd-card rounded-3xl p-5 space-y-3 animate-pulse" aria-busy="true">
            <div className="h-4 w-2/3 rounded bg-[#E3EAE0]" />
            <div className="h-3.5 w-full rounded bg-[#EDF2EA]" />
            <div className="h-3.5 w-5/6 rounded bg-[#EDF2EA]" />
          </div>
        )}

        {savedAdvice.length === 0 ? (
          <div className="kd-card rounded-3xl p-5 text-sm text-[#425449]">
            {t.voiceAssistant.emptyHistory}
          </div>
        ) : (
          <div className="space-y-3">
            {savedAdvice.map((entry) => {
              const isRtlEntry =
                entry.dialect === "ur" ||
                entry.dialect === "pa" ||
                entry.dialect === "ps";
              const isPlaying = speakingId === entry.id;
              const isAudioLoading = audioLoadingId === entry.id;
              const dialectLabel =
                t.voiceAssistant.dialects[entry.dialect] || entry.dialect;

              return (
                <article
                  key={entry.id}
                  className="kd-card rounded-3xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#425449]">
                    <span className="font-bold text-[#1B5E3A]">{dialectLabel}</span>
                    <span className="tabular-nums">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p
                    dir={isRtlEntry ? "rtl" : "ltr"}
                    className="text-sm sm:text-base font-extrabold text-[#111C15]"
                  >
                    {entry.question}
                  </p>

                  <p
                    dir={isRtlEntry ? "rtl" : "ltr"}
                    className="text-sm sm:text-base text-[#2E4035] leading-relaxed whitespace-pre-line"
                  >
                    {entry.answer}
                  </p>

                  <div className="pt-2 border-t border-[#EAEFEA] flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handlePlayAudio(entry.id, entry.answer, entry.dialect)
                      }
                      className={`min-h-[48px] px-4 rounded-xl font-extrabold text-sm inline-flex items-center gap-2 transition-colors ${
                        isPlaying
                          ? "bg-[#991B1B] text-white"
                          : "bg-[#EDF5F0] hover:bg-[#DFEDE4] text-[#1B5E3A]"
                      }`}
                    >
                      {isAudioLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : isPlaying ? (
                        <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>
                        {isAudioLoading
                          ? t.voiceAssistant.loadingAudio
                          : isPlaying
                            ? t.voiceAssistant.stopAudio
                            : t.voiceAssistant.listenAnswer}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSavedAdvice(deleteSavedAdviceEntry(entry.id))}
                      className="min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-bold text-[#991B1B] hover:bg-[#FEF2F2] inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>{t.offlineLibrary.deleteBtn}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
