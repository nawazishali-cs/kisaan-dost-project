import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  Mic,
  RefreshCw,
  Send,
  ShieldCheck,
  Sprout,
  Square,
  Upload,
  Volume2,
  WifiOff,
  X,
} from "lucide-react";
import { MAIN_CROPS, PAKISTAN_DISTRICTS, SAMPLE_LEAVES } from "../data/pakistanData";
import {
  fetchDiseaseEntriesFromFirestore,
  getStarterDiseaseEntries,
  matchDiagnosisAgainstEntries,
} from "../services/firestoreData";
import type {
  DiagnosisResult,
  DiseaseReferenceEntry,
  FarmerProfile,
  FollowUpMessage,
  SavedScan,
} from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";
import {
  blobToBase64,
  createThumbnailDataUrl,
  prepareImageFile,
  prepareImageFromUrl,
  prepareImageFromVideo,
  type PreparedImage,
} from "../utils/imageUtils";
import { speakText, stopSpeaking } from "../utils/audioPlayer";
import { saveAdviceEntry } from "../utils/offlineStore";
import { buildAppContextForAssistant } from "../utils/appContextBuilder";

interface CropDoctorScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  isOnline: boolean;
  savedScans: SavedScan[];
  onSaveScan: (scan: SavedScan) => void;
  onOpenDiseaseRef?: () => void;
}

const LEAF_GUIDE_IMG = "/src/assets/images/crop_doctor_leaf_1796988164379.jpg";

export function CropDoctorScreen({
  profile,
  t,
  isOnline,
  savedScans,
  onSaveScan,
  onOpenDiseaseRef,
}: CropDoctorScreenProps) {
  const lang = profile.language;

  const [selectedImage, setSelectedImage] = useState<PreparedImage | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [guideImgFailed, setGuideImgFailed] = useState(false);
  const [failedSampleIds, setFailedSampleIds] = useState<Record<string, boolean>>({});
  const [failedScanIds, setFailedScanIds] = useState<Record<string, boolean>>({});

  // Camera modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraFileInputRef = useRef<HTMLInputElement | null>(null);

  // Audio playback state
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [audioLoadingId, setAudioLoadingId] = useState<string | null>(null);

  // Follow-up voice & text Q&A state
  const [messages, setMessages] = useState<FollowUpMessage[]>([]);
  const [questionInput, setQuestionInput] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [micDenied, setMicDenied] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef(false);
  const [refEntries, setRefEntries] = useState<DiseaseReferenceEntry[]>(() => {
    try {
      const raw = localStorage.getItem("kisan_dost_disease_ref_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as { entries?: DiseaseReferenceEntry[] };
        if (Array.isArray(parsed.entries) && parsed.entries.length > 0) {
          return parsed.entries;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return getStarterDiseaseEntries();
  });

  useEffect(() => {
    if (!isOnline) return;
    let active = true;
    fetchDiseaseEntriesFromFirestore()
      .then((res) => {
        if (!active) return;
        setRefEntries(res.entries);
        try {
          localStorage.setItem(
            "kisan_dost_disease_ref_v1",
            JSON.stringify({ entries: res.entries, fetchedAt: Date.now() })
          );
        } catch {
          // Ignore
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isOnline]);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      stopSpeaking();
      closeCameraStream();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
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

  useEffect(() => {
    if (!cameraOpen || !videoRef.current || !streamRef.current) {
      return;
    }
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    const handleReady = () => {
      if (video.videoWidth > 0 && video.readyState >= 2) {
        setCameraReady(true);
      }
    };
    video.addEventListener("loadeddata", handleReady);
    video.addEventListener("canplay", handleReady);
    video.play().catch(() => undefined);
    return () => {
      video.removeEventListener("loadeddata", handleReady);
      video.removeEventListener("canplay", handleReady);
      video.srcObject = null;
    };
  }, [cameraOpen]);

  // Reset active audio if language changes
  useEffect(() => {
    stopSpeaking();
    setSpeakingId(null);
    setAudioLoadingId(null);
  }, [lang]);

  const districtName = (() => {
    if (profile.customDistrict?.trim()) return profile.customDistrict.trim();
    const match = PAKISTAN_DISTRICTS.find((d) => d.id === profile.districtId);
    return match ? match.names.en : "";
  })();

  const cropNames = profile.crops
    .map((id) => MAIN_CROPS.find((c) => c.id === id)?.names.en)
    .filter((v): v is string => Boolean(v));

  function closeCameraStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }

  async function handleTakePhotoClick() {
    setCameraError("");
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      cameraFileInputRef.current?.click();
      return;
    }

    try {
      closeCameraStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (unmountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setCameraReady(false);
      setCameraOpen(true);
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError(t.doctor.cameraDenied);
      } else {
        cameraFileInputRef.current?.click();
      }
    }
  }

  function handleSnapFromCamera() {
    const video = videoRef.current;
    if (!video || !cameraReady || !video.videoWidth || video.readyState < 2) {
      return;
    }
    try {
      const prepared = prepareImageFromVideo(video);
      closeCameraStream();
      setCameraOpen(false);
      void runAnalysis(prepared);
    } catch {
      closeCameraStream();
      setCameraOpen(false);
      setAnalyzeError(t.doctor.errorGeneric);
    }
  }

  async function handleFileSelected(file: File | undefined) {
    if (!file) return;
    setCameraError("");
    try {
      const prepared = await prepareImageFile(file);
      await runAnalysis(prepared);
    } catch {
      setAnalyzeError(t.doctor.errorGeneric);
    }
  }

  async function handleSampleSelected(url: string) {
    setCameraError("");
    try {
      const prepared = await prepareImageFromUrl(url);
      await runAnalysis(prepared);
    } catch {
      setAnalyzeError(t.doctor.errorGeneric);
    }
  }

  async function runAnalysis(image: PreparedImage) {
    stopSpeaking();
    setSpeakingId(null);
    setAudioLoadingId(null);
    setSelectedImage(image);
    setDiagnosis(null);
    setMessages([]);
    setAskError("");
    setAnalyzeError("");

    if (!isOnline) {
      setAnalyzeError(t.doctor.errorOffline);
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetch("/api/crop-doctor/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: image.base64,
          mimeType: image.mimeType,
          language: lang,
          district: districtName,
          crops: cropNames,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAnalyzeError(data.message || t.doctor.errorGeneric);
        return;
      }

      const result = data as DiagnosisResult & {
        canonicalCropId?: string;
        canonicalDiseaseEnglish?: string;
      };
      if (result.status === "ok" && !result.isHealthy) {
        result.referenceMatch = matchDiagnosisAgainstEntries(result, refEntries);
      }
      setDiagnosis(result);

      if (result.status === "ok") {
        const thumbUrl = await createThumbnailDataUrl(image.dataUrl, 360, 0.65);
        onSaveScan({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: Date.now(),
          imageDataUrl: thumbUrl,
          language: lang,
          result,
        });
      }
    } catch {
      setAnalyzeError(isOnline ? t.doctor.errorGeneric : t.doctor.errorOffline);
    } finally {
      setAnalyzing(false);
    }
  }

  function buildSpeechSummary(res: DiagnosisResult): string {
    if (res.status !== "ok") {
      return `${t.doctor.poorQualityTitle}. ${res.qualityReason}`;
    }
    const parts = [
      `${res.cropName}. ${res.diseaseName}.`,
      res.summary,
      res.treatmentSteps.length > 0
        ? `${t.doctor.treatmentTitle}: ${res.treatmentSteps.join(". ")}`
        : "",
      res.pesticideSafetyNote,
    ];
    return parts.filter(Boolean).join(" ");
  }

  async function handleToggleSpeak(id: string, text: string) {
    if (speakingId === id || audioLoadingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      setAudioLoadingId(null);
      return;
    }

    await speakText(text, lang, {
      onLoading: () => {
        if (unmountedRef.current) return;
        setAudioLoadingId(id);
        setSpeakingId(null);
      },
      onPlay: () => {
        if (unmountedRef.current) return;
        setAudioLoadingId(null);
        setSpeakingId(id);
      },
      onEnd: () => {
        if (unmountedRef.current) return;
        setAudioLoadingId(null);
        setSpeakingId(null);
      },
    });
  }

  async function submitQuestion(text: string, autoSpeakReply: boolean) {
    const clean = text.trim();
    if (!clean || asking) return;
    if (!isOnline) {
      setAskError(t.doctor.errorOffline);
      return;
    }

    setAskError("");
    const userMsg: FollowUpMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: clean,
      createdAt: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setQuestionInput("");
    setAsking(true);

    try {
      const appContext = buildAppContextForAssistant(profile);
      const res = await fetch("/api/crop-doctor/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: clean,
          language: lang,
          diagnosisContext: diagnosis,
          district: districtName,
          crops: cropNames,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          appContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAskError(data.message || t.doctor.errorGeneric);
        return;
      }

      const answerText = (data.answer as string) || "";
      const botMsg: FollowUpMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: answerText,
        createdAt: Date.now(),
      };
      setMessages([...nextHistory, botMsg]);

      if (answerText) {
        saveAdviceEntry({
          source: "crop_doctor",
          dialect: lang,
          question: clean,
          answer: answerText,
          cropId: diagnosis?.canonicalCropId,
        });
      }

      if (autoSpeakReply && answerText) {
        void handleToggleSpeak(botMsg.id, answerText);
      }
    } catch {
      setAskError(t.doctor.errorGeneric);
    } finally {
      setAsking(false);
    }
  }

  async function toggleVoiceQuestion() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      return;
    }

    setMicDenied(false);
    setAskError("");
    if (!isOnline) {
      setAskError(t.doctor.errorOffline);
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setMicDenied(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (unmountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      micStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (micStreamRef.current === stream) {
          micStreamRef.current = null;
        }
        if (unmountedRef.current) return;
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (blob.size < 400) return;

        setTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const res = await fetch("/api/crop-doctor/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audioBase64, mimeType, language: lang }),
          });
          const data = await res.json();
          if (unmountedRef.current) return;
          if (!res.ok) {
            setAskError(data.message || t.doctor.errorGeneric);
            return;
          }
          const transcript = (data.transcript as string) || "";
          if (transcript.trim()) {
            await submitQuestion(transcript, true);
          }
        } catch {
          if (!unmountedRef.current) {
            setAskError(t.doctor.errorGeneric);
          }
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
      setMicDenied(true);
    }
  }

  function resetToCapture() {
    stopSpeaking();
    setSpeakingId(null);
    setAudioLoadingId(null);
    setSelectedImage(null);
    setDiagnosis(null);
    setAnalyzeError("");
    setMessages([]);
    setAskError("");
  }

  function openSavedScan(scan: SavedScan) {
    stopSpeaking();
    setSpeakingId(null);
    setAudioLoadingId(null);
    setSelectedImage({
      base64: "",
      mimeType: "image/jpeg",
      dataUrl: scan.imageDataUrl,
    });
    setDiagnosis(scan.result);
    setAnalyzeError("");
    setMessages([]);
    setAskError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const severityMeta = (sev: DiagnosisResult["severity"]) => {
    if (sev === "None") {
      return {
        bars: 1,
        color: "bg-[#1B5E3A]",
        textColor: "text-[#1B5E3A]",
        bg: "bg-[#EDF5F0]",
      };
    }
    if (sev === "Mild") {
      return {
        bars: 2,
        color: "bg-[#D97706]",
        textColor: "text-[#92400E]",
        bg: "bg-[#FEF7E6]",
      };
    }
    if (sev === "Moderate") {
      return {
        bars: 3,
        color: "bg-[#EA580C]",
        textColor: "text-[#9A3412]",
        bg: "bg-[#FFF1E6]",
      };
    }
    return {
      bars: 4,
      color: "bg-[#DC2626]",
      textColor: "text-[#991B1B]",
      bg: "bg-[#FEF2F2]",
    };
  };

  const confidenceBars = (conf: DiagnosisResult["confidence"]) => {
    if (conf === "High") return 3;
    if (conf === "Medium") return 2;
    return 1;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C15]">
            {t.doctor.title}
          </h1>
          <p className="text-sm sm:text-base text-[#425449] mt-0.5">
            {t.doctor.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenDiseaseRef && (
            <button
              type="button"
              onClick={onOpenDiseaseRef}
              className="min-h-[44px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white hover:bg-[#E7ECE3] text-[#111C15] text-sm font-bold flex items-center gap-2 whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
              <span>{t.doctor.openDiseaseRefBtn}</span>
            </button>
          )}
          {(selectedImage || diagnosis) && (
            <button
              type="button"
              onClick={resetToCapture}
              className="min-h-[44px] px-4 rounded-xl border border-[#C7D1C0] bg-white hover:bg-[#F0F4ED] text-[#111C15] text-sm font-bold flex items-center gap-2 whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
              <span>{t.doctor.analyzeAnother}</span>
            </button>
          )}
        </div>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleFileSelected(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraFileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handleFileSelected(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {/* Capture / Upload Zone */}
      {!selectedImage && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 kd-card rounded-3xl overflow-hidden">
            {/* Realistic Field Photo Guide Banner */}
            <div className="relative h-44 sm:h-52 bg-gradient-to-br from-[#1B5E3A] to-[#13462A] overflow-hidden">
              {!guideImgFailed && (
                <img
                  src={LEAF_GUIDE_IMG}
                  alt={t.doctor.title}
                  referrerPolicy="no-referrer"
                  onError={() => setGuideImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              )}
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0D2115]/85 via-[#0D2115]/30 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3 text-white">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-[#CBE6D4]">
                    {t.doctor.photoTipsTitle}
                  </div>
                  <div className="text-sm sm:text-base font-bold leading-snug">
                    {t.doctor.photoTips[0]}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={handleTakePhotoClick}
                  className="min-h-[76px] px-5 py-4 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-base sm:text-lg flex items-center justify-center gap-3 shadow-sm transition-transform active:scale-[0.98]"
                >
                  <Camera className="w-6 h-6 shrink-0" aria-hidden="true" />
                  <span>{t.doctor.takePhoto}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[76px] px-5 py-4 rounded-2xl border-2 border-[#1B5E3A] bg-[#EDF5F0] hover:bg-[#DFEDE4] text-[#111C15] font-extrabold text-base sm:text-lg flex items-center justify-center gap-3 transition-transform active:scale-[0.98]"
                >
                  <Upload className="w-6 h-6 text-[#1B5E3A] shrink-0" aria-hidden="true" />
                  <span>{t.doctor.uploadPhoto}</span>
                </button>
              </div>

              {cameraError && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-[#FEF7E6] border border-[#F3D79B] text-[#78350F] space-y-1"
                >
                  <div className="font-bold text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{cameraError}</span>
                  </div>
                  <p className="text-sm">{t.doctor.cameraDeniedHint}</p>
                </div>
              )}

              {/* Sample Leaves */}
              <div className="pt-3 border-t border-[#EAEFEA] space-y-2.5">
                <div className="text-sm font-bold text-[#425449]">
                  {t.doctor.samplesLabel}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {SAMPLE_LEAVES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => void handleSampleSelected(sample.src)}
                      className="group rounded-2xl border border-[#DCE2D7] bg-[#F7F8F5] hover:border-[#1B5E3A] overflow-hidden text-start transition-all active:scale-[0.98]"
                    >
                      <div className="aspect-4/3 bg-gradient-to-br from-[#DDECE2] to-[#C8DFCE] relative overflow-hidden flex items-center justify-center">
                        {!failedSampleIds[sample.id] && (
                          <img
                            src={sample.src}
                            alt={sample.labels[lang]}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                            onError={() =>
                              setFailedSampleIds((prev) => ({
                                ...prev,
                                [sample.id]: true,
                              }))
                            }
                          />
                        )}
                        {failedSampleIds[sample.id] && (
                          <Sprout
                            className="w-8 h-8 text-[#1B5E3A] opacity-55"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="p-2.5 text-xs sm:text-sm font-bold text-[#111C15] truncate">
                        {sample.labels[lang]}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Photo Tips Card */}
          <div className="lg:col-span-5 kd-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#EDF5F0] text-[#1B5E3A] flex items-center justify-center shrink-0">
                <Camera className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
                {t.doctor.photoTipsTitle}
              </h2>
            </div>

            <ul className="divide-y divide-[#EAEFEA] text-sm sm:text-base text-[#2E4035]">
              {t.doctor.photoTips.map((tip, idx) => (
                <li key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#E4EFE8] text-[#1B5E3A] font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-snug">{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Active Leaf Analysis & Results */}
      {selectedImage && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Selected Photo Preview + Listen Aloud Bar */}
          <div className="lg:col-span-5 kd-card rounded-3xl overflow-hidden lg:sticky lg:top-[68px]">
            <div className="aspect-4/3 bg-gradient-to-br from-[#DDECE2] to-[#C8DFCE] relative flex items-center justify-center">
              <img
                src={selectedImage.dataUrl}
                alt={t.doctor.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            {diagnosis && diagnosis.status === "ok" && (
              <div className="p-4 border-t border-[#EAEFEA] space-y-2.5">
                <button
                  type="button"
                  onClick={() =>
                    void handleToggleSpeak(
                      "main-diagnosis",
                      buildSpeechSummary(diagnosis)
                    )
                  }
                  className={`min-h-[52px] w-full px-5 rounded-2xl font-extrabold text-base flex items-center justify-center gap-3 transition-colors ${
                    speakingId === "main-diagnosis"
                      ? "bg-[#111C15] text-white"
                      : "bg-[#1B5E3A] hover:bg-[#13462A] text-white"
                  }`}
                >
                  {audioLoadingId === "main-diagnosis" ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                      <span>{t.doctor.loadingAudio}</span>
                    </>
                  ) : speakingId === "main-diagnosis" ? (
                    <>
                      <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>{t.doctor.stopListening}</span>
                      <span className="flex items-center gap-0.5 h-4 ms-1" aria-hidden="true">
                        <span className="w-1 h-full bg-[#8CE0B0] rounded-full kd-wave-bar" />
                        <span
                          className="w-1 h-full bg-[#8CE0B0] rounded-full kd-wave-bar"
                          style={{ animationDelay: "0.2s" }}
                        />
                        <span
                          className="w-1 h-full bg-[#8CE0B0] rounded-full kd-wave-bar"
                          style={{ animationDelay: "0.4s" }}
                        />
                      </span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-5 h-5" aria-hidden="true" />
                      <span>{t.doctor.listenResult}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="lg:col-span-7 space-y-5">
            {analyzing && (
              <div className="kd-card rounded-3xl p-7 sm:p-10 text-center space-y-3">
                <Loader2
                  className="w-10 h-10 text-[#1B5E3A] animate-spin mx-auto"
                  aria-hidden="true"
                />
                <h2 className="text-xl font-extrabold text-[#111C15]">
                  {t.doctor.analyzingTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#425449]">
                  {t.doctor.analyzingSubtitle}
                </p>
              </div>
            )}

            {!analyzing && analyzeError && (
              <div
                role="alert"
                className="bg-[#FEF2F2] border border-[#FECACA] rounded-3xl p-6 space-y-4"
              >
                <div className="flex items-start gap-3">
                  {!isOnline ? (
                    <WifiOff
                      className="w-6 h-6 text-[#991B1B] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="w-6 h-6 text-[#991B1B] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div className="space-y-1">
                    <h2 className="text-lg font-extrabold text-[#991B1B]">
                      {t.doctor.errorGeneric}
                    </h2>
                    <p className="text-sm sm:text-base text-[#7F1D1D]">
                      {analyzeError}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => void runAnalysis(selectedImage)}
                    className="min-h-[48px] px-5 rounded-2xl bg-[#991B1B] text-white font-bold text-sm sm:text-base flex items-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>{t.doctor.retryAction}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetToCapture}
                    className="min-h-[48px] px-5 rounded-2xl border border-[#FCA5A5] bg-white text-[#991B1B] font-bold text-sm sm:text-base"
                  >
                    {t.doctor.analyzeAnother}
                  </button>
                </div>
              </div>
            )}

            {/* Poor quality / Not a plant / Low confidence warning */}
            {!analyzing && diagnosis && diagnosis.status !== "ok" && (
              <div className="bg-[#FEF7E6] border border-[#F3D79B] rounded-3xl p-5 sm:p-6 space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#92400E]">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    <span>{t.doctor.poorQualityBadge[diagnosis.status]}</span>
                  </div>
                  <h2 className="text-xl font-extrabold text-[#111C15]">
                    {t.doctor.poorQualityTitle}
                  </h2>
                </div>

                <p className="text-base text-[#2E4035] leading-relaxed">
                  {diagnosis.qualityReason}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    void handleToggleSpeak(
                      "poor-quality",
                      buildSpeechSummary(diagnosis)
                    )
                  }
                  className="min-h-[48px] px-4 rounded-xl border border-[#E5BD68] bg-white text-[#111C15] font-bold text-sm inline-flex items-center gap-2"
                >
                  <Volume2 className="w-4 h-4 text-[#92400E]" aria-hidden="true" />
                  <span>
                    {speakingId === "poor-quality"
                      ? t.doctor.stopListening
                      : t.doctor.listenResult}
                  </span>
                </button>

                <div className="pt-3 border-t border-[#F3D79B] space-y-2">
                  <div className="text-sm font-extrabold text-[#78350F]">
                    {t.doctor.photoTipsTitle}
                  </div>
                  <ul className="space-y-1.5 text-sm text-[#78350F]">
                    {t.doctor.photoTips.map((tip, i) => (
                      <li key={i}>• {tip}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={resetToCapture}
                  className="min-h-[52px] w-full px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-base flex items-center justify-center gap-2"
                >
                  <Camera className="w-5 h-5" aria-hidden="true" />
                  <span>{t.doctor.retryPhoto}</span>
                </button>
              </div>
            )}

            {/* Clear Diagnosis Result (Single unified card separated by hairline dividers) */}
            {!analyzing && diagnosis && diagnosis.status === "ok" && (
              <div className="space-y-4">
                <div className="kd-card rounded-3xl p-5 sm:p-6 space-y-5">
                  {/* Crop & Confidence Unboxed Metadata */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#425449]">
                      <span className="font-extrabold text-[#1B5E3A]">
                        {t.doctor.cropLabel}: {diagnosis.cropName}
                      </span>

                      <div className="flex items-center gap-2">
                        <span>{t.doctor.confidenceLabel}:</span>
                        <strong className="text-[#111C15]">
                          {t.confidenceValues[diagnosis.confidence]}
                        </strong>
                        <span className="flex items-center gap-0.5" aria-hidden="true">
                          {[1, 2, 3].map((seg) => (
                            <span
                              key={seg}
                              className={`w-2.5 h-2 rounded-xs ${
                                seg <= confidenceBars(diagnosis.confidence)
                                  ? "bg-[#1B5E3A]"
                                  : "bg-[#DCE2D7]"
                              }`}
                            />
                          ))}
                        </span>
                      </div>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111C15] flex items-center gap-2.5">
                      {diagnosis.isHealthy ? (
                        <CheckCircle2
                          className="w-7 h-7 text-[#1B5E3A] shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="w-7 h-7 text-[#B45309] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {diagnosis.isHealthy
                          ? t.doctor.healthyStatus
                          : diagnosis.diseaseName}
                      </span>
                    </h2>
                  </div>

                  {/* Severity Meter Row (icon + text + 4-step meter) */}
                  {(() => {
                    const sev = severityMeta(diagnosis.severity);
                    return (
                      <div
                        className={`px-4 py-3 rounded-2xl ${sev.bg} flex flex-wrap items-center justify-between gap-3`}
                      >
                        <div className={`text-sm font-extrabold ${sev.textColor}`}>
                          {t.doctor.severityLabel}: {t.severityValues[diagnosis.severity]}
                        </div>
                        <div className="flex items-center gap-1" aria-hidden="true">
                          {[1, 2, 3, 4].map((stepIdx) => (
                            <span
                              key={stepIdx}
                              className={`w-5 h-2 rounded-full ${
                                stepIdx <= sev.bars ? sev.color : "bg-black/10"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Disease Reference Verification Check */}
                  {!diagnosis.isHealthy &&
                    (() => {
                      const match = diagnosis.referenceMatch;
                      const status = match?.matchStatus ?? "not_in_list";
                      if (status === "verified") {
                        return (
                          <div className="pt-4 border-t border-[#EAEFEA] flex items-start gap-3 text-sm text-[#14482C]">
                            <ShieldCheck
                              className="w-5 h-5 text-[#1B5E3A] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <div className="space-y-1">
                              <div className="font-extrabold">
                                {t.doctor.refVerifiedTitle}
                                {match?.matchedEntry?.diseaseName
                                  ? ` · ${match.matchedEntry.diseaseName}`
                                  : ""}
                              </div>
                              <p className="text-xs sm:text-sm text-[#2E4035]">
                                {t.doctor.refVerifiedBody}
                              </p>
                              {match?.matchedEntry?.guidance && (
                                <p className="text-xs sm:text-sm font-semibold text-[#14482C]">
                                  <strong>{t.doctor.refGuidanceLabel}:</strong>{" "}
                                  {match.matchedEntry.guidance}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      }
                      if (status === "needs_review") {
                        return (
                          <div className="pt-4 border-t border-[#EAEFEA] flex items-start gap-3 text-sm text-[#78350F]">
                            <Clock
                              className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <div className="space-y-1">
                              <div className="font-extrabold">
                                {t.doctor.refNeedsReviewTitle}
                                {match?.matchedEntry?.diseaseName
                                  ? ` · ${match.matchedEntry.diseaseName}`
                                  : ""}
                              </div>
                              <p className="text-xs sm:text-sm">
                                {t.doctor.refNeedsReviewBody}
                              </p>
                            </div>
                          </div>
                        );
                      }
                      return (
                        <div className="pt-4 border-t border-[#EAEFEA] flex items-start gap-3 text-sm text-[#78350F]">
                          <AlertTriangle
                            className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="space-y-1">
                            <div className="font-extrabold">
                              {t.doctor.refNotVerifiedTitle}
                            </div>
                            <p className="text-xs sm:text-sm">
                              {t.doctor.refNotVerifiedBody}
                            </p>
                          </div>
                        </div>
                      );
                    })()}

                  <p className="pt-4 border-t border-[#EAEFEA] text-base text-[#111C15] leading-relaxed">
                    {diagnosis.summary}
                  </p>

                  {/* Treatment Steps */}
                  {diagnosis.treatmentSteps.length > 0 && (
                    <div className="pt-4 border-t border-[#EAEFEA] space-y-3">
                      <h3 className="text-base font-extrabold text-[#111C15]">
                        {t.doctor.treatmentTitle}
                      </h3>
                      <ol className="space-y-2.5">
                        {diagnosis.treatmentSteps.map((stepText, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-3 text-sm sm:text-base text-[#2E4035]"
                          >
                            <span className="w-6 h-6 rounded-full bg-[#E4EFE8] text-[#1B5E3A] font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                              {idx + 1}
                            </span>
                            <span className="leading-snug">{stepText}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* Prevention Steps */}
                  {diagnosis.preventionSteps.length > 0 && (
                    <div className="pt-4 border-t border-[#EAEFEA] space-y-2.5">
                      <h3 className="text-base font-extrabold text-[#111C15]">
                        {t.doctor.preventionTitle}
                      </h3>
                      <ul className="space-y-2 text-sm sm:text-base text-[#2E4035]">
                        {diagnosis.preventionSteps.map((prevText, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 leading-snug">
                            <CheckCircle2
                              className="w-4 h-4 text-[#1B5E3A] shrink-0 mt-1"
                              aria-hidden="true"
                            />
                            <span>{prevText}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Mandatory Pesticide Safety Notice */}
                <div className="bg-[#FEF7E6] border border-[#F3D79B] rounded-2xl p-4 flex items-start gap-3">
                  <ShieldCheck
                    className="w-5 h-5 text-[#92400E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <div className="text-sm font-extrabold text-[#78350F]">
                      {t.doctor.safetyTitle}
                    </div>
                    <p className="text-sm text-[#78350F] leading-snug">
                      {diagnosis.pesticideSafetyNote}
                    </p>
                  </div>
                </div>

                {/* Voice & Text Follow-Up Q&A */}
                <section className="kd-card rounded-3xl p-5 sm:p-6 space-y-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-[#111C15]">
                      {t.doctor.askTitle}
                    </h3>
                    <p className="text-sm text-[#425449]">{t.doctor.askSubtitle}</p>
                  </div>

                  {/* Big Voice Question Button */}
                  <button
                    type="button"
                    onClick={() => void toggleVoiceQuestion()}
                    disabled={transcribing || asking}
                    className={`min-h-[56px] w-full px-5 rounded-2xl font-extrabold text-base flex items-center justify-center gap-3 transition-colors ${
                      recording
                        ? "bg-[#991B1B] text-white"
                        : "bg-[#EDF5F0] hover:bg-[#DFEDE4] border-2 border-[#1B5E3A] text-[#111C15]"
                    } disabled:opacity-60`}
                  >
                    {transcribing ? (
                      <>
                        <Loader2
                          className="w-5 h-5 animate-spin text-[#1B5E3A]"
                          aria-hidden="true"
                        />
                        <span>{t.doctor.transcribing}</span>
                      </>
                    ) : recording ? (
                      <>
                        <Square className="w-5 h-5 fill-current" aria-hidden="true" />
                        <span className="tabular-nums">
                          {t.doctor.stopRecording} ({recordSeconds}s)
                        </span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
                        <span>{t.doctor.recordVoice}</span>
                      </>
                    )}
                  </button>

                  {micDenied && (
                    <p
                      role="alert"
                      className="text-sm text-[#92400E] bg-[#FEF7E6] border border-[#F3D79B] rounded-xl p-3"
                    >
                      {t.doctor.micDenied}
                    </p>
                  )}

                  {/* Quick Question Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {t.doctor.quickQuestions.map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={asking}
                        onClick={() => void submitQuestion(q, false)}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#DCE2D7] bg-[#F7F8F5] hover:bg-[#E4EFE8] text-xs sm:text-sm font-bold text-[#111C15] text-start transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  {/* Conversation Thread */}
                  {messages.length > 0 && (
                    <div className="space-y-3 pt-3 border-t border-[#EAEFEA]">
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`p-4 rounded-2xl space-y-2 ${
                            msg.role === "user"
                              ? "bg-[#F4F5F0] text-[#111C15]"
                              : "bg-[#EDF5F0] text-[#111C15]"
                          }`}
                        >
                          <p className="text-sm sm:text-base leading-relaxed">
                            {msg.text}
                          </p>
                          {msg.role === "assistant" && (
                            <button
                              type="button"
                              onClick={() => void handleToggleSpeak(msg.id, msg.text)}
                              className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[#C7DEC9] text-[#1B5E3A] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
                            >
                              {audioLoadingId === msg.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                              ) : speakingId === msg.id ? (
                                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                              ) : (
                                <Volume2 className="w-4 h-4" aria-hidden="true" />
                              )}
                              <span>
                                {speakingId === msg.id
                                  ? t.doctor.stopListening
                                  : t.doctor.listenAnswer}
                              </span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {asking && (
                    <div className="flex items-center gap-2 text-sm font-bold text-[#1B5E3A]">
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>{t.doctor.thinkingAnswer}</span>
                    </div>
                  )}

                  {askError && (
                    <p role="alert" className="text-sm font-bold text-[#991B1B]">
                      {askError}
                    </p>
                  )}

                  {/* Text Follow-Up Form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitQuestion(questionInput, false);
                    }}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={questionInput}
                      onChange={(e) => setQuestionInput(e.target.value)}
                      placeholder={t.doctor.askPlaceholder}
                      className="flex-1 min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-sm sm:text-base text-[#111C15] placeholder:text-[#5B6D62]"
                    />
                    <button
                      type="submit"
                      disabled={asking || !questionInput.trim()}
                      aria-label={t.doctor.sendQuestion}
                      className="min-h-[48px] px-4 rounded-xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-50 text-white font-extrabold text-sm flex items-center gap-1.5 shrink-0"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>{t.doctor.sendQuestion}</span>
                    </button>
                  </form>
                </section>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Saved Leaf Checks */}
      <section className="space-y-3 pt-2">
        <h2 className="text-lg font-extrabold text-[#111C15]">
          {t.doctor.recentScansTitle}
        </h2>

        {savedScans.length === 0 ? (
          <div className="kd-card rounded-2xl p-4 text-sm text-[#425449]">
            {t.doctor.emptyScansHint}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedScans.map((scan) => (
              <button
                key={scan.id}
                type="button"
                onClick={() => openSavedScan(scan)}
                className="kd-card-interactive min-h-[78px] p-3 rounded-2xl flex items-center gap-3 text-start"
              >
                <div className="w-14 h-14 rounded-xl shrink-0 bg-gradient-to-br from-[#DDECE2] to-[#C8DFCE] overflow-hidden flex items-center justify-center">
                  {!failedScanIds[scan.id] ? (
                    <img
                      src={scan.imageDataUrl}
                      alt={scan.result.cropName}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedScanIds((prev) => ({ ...prev, [scan.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Sprout className="w-5 h-5 text-[#1B5E3A] opacity-60" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-[#111C15] truncate">
                    {scan.result.cropName}
                  </div>
                  <div className="text-xs font-medium text-[#425449] truncate">
                    {scan.result.isHealthy
                      ? t.doctor.healthyStatus
                      : scan.result.diseaseName}
                  </div>
                  <div className="text-xs text-[#64746A] mt-0.5 tabular-nums">
                    {new Date(scan.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Live Camera Viewfinder Modal with Leaf Framing Corners */}
      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 bg-black flex flex-col justify-between"
          role="dialog"
          aria-modal="true"
          aria-label={t.doctor.cameraCaptureTitle}
        >
          <div className="p-4 flex items-center justify-between text-white">
            <span className="text-base font-extrabold">
              {t.doctor.cameraCaptureTitle}
            </span>
            <button
              type="button"
              onClick={() => {
                closeCameraStream();
                setCameraOpen(false);
              }}
              className="min-h-[44px] px-3.5 rounded-xl bg-white/15 text-white font-bold text-sm flex items-center gap-1.5"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>{t.doctor.cameraCancel}</span>
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center overflow-hidden px-3">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full max-h-[72vh] rounded-2xl object-cover"
            />
            {/* Corner Framing Guides */}
            <div
              className="pointer-events-none absolute inset-8 sm:inset-16 max-w-sm max-h-80 m-auto"
              aria-hidden="true"
            >
              <span className="absolute top-0 start-0 w-7 h-7 border-t-4 border-s-4 border-white/85 rounded-tl-xl" />
              <span className="absolute top-0 end-0 w-7 h-7 border-t-4 border-e-4 border-white/85 rounded-tr-xl" />
              <span className="absolute bottom-0 start-0 w-7 h-7 border-b-4 border-s-4 border-white/85 rounded-bl-xl" />
              <span className="absolute bottom-0 end-0 w-7 h-7 border-b-4 border-e-4 border-white/85 rounded-br-xl" />
            </div>
          </div>

          <div className="p-5 flex items-center justify-center bg-black/85 pb-safe">
            <button
              type="button"
              disabled={!cameraReady}
              onClick={handleSnapFromCamera}
              className="min-h-[56px] px-8 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-50 text-white font-extrabold text-lg flex items-center gap-2.5 shadow-lg"
            >
              {cameraReady ? (
                <Camera className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
              )}
              <span>{t.doctor.cameraSnap}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
