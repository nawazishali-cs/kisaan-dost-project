import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MessageSquareText,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { MAIN_CROPS } from "../data/pakistanData";
import { OFFLINE_FARMING_GUIDES } from "../data/agronomyData";
import type {
  CurrentWeatherData,
  FarmerProfile,
  SavedAdviceEntry,
  SavedFertilizerPlan,
  SavedScan,
} from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";
import { speakText, stopSpeaking } from "../utils/audioPlayer";
import {
  deleteSavedAdviceEntry,
  deleteSavedFertilizerPlan,
  getCachedWeatherSummary,
  getSavedAdviceList,
  getSavedFertilizerPlans,
} from "../utils/offlineStore";

interface OfflineLibraryScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  savedScans: SavedScan[];
}

type OfflineTab = "guides" | "advice" | "records";

export function OfflineLibraryScreen({
  profile,
  t,
  savedScans,
}: OfflineLibraryScreenProps) {
  const lang = profile.language;
  const [tab, setTab] = useState<OfflineTab>("guides");
  const [adviceList, setAdviceList] = useState<SavedAdviceEntry[]>(() =>
    getSavedAdviceList()
  );
  const [fertPlans, setFertPlans] = useState<SavedFertilizerPlan[]>(() =>
    getSavedFertilizerPlans()
  );
  const [cachedWeather] = useState<CurrentWeatherData | null>(() =>
    getCachedWeatherSummary(profile.districtId)
  );

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [audioLoadingId, setAudioLoadingId] = useState<string | null>(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      stopSpeaking();
    };
  }, []);

  function handlePlay(id: string, text: string, voiceLang: FarmerProfile["language"] | "pa") {
    if (speakingId === id || audioLoadingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      setAudioLoadingId(null);
      return;
    }
    void speakText(text, voiceLang, {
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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C15]">
          {t.offlineLibrary.title}
        </h1>
        <p className="text-sm sm:text-base text-[#425449]">
          {t.offlineLibrary.subtitle}
        </p>
      </div>

      <div className="rounded-2xl bg-[#EDF5F0] border border-[#C7DEC9] px-4 py-3 text-xs sm:text-sm font-semibold text-[#1B5E3A] flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t.offlineLibrary.offlineReadyNote}</span>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { id: "guides" as const, label: t.offlineLibrary.tabGuides, Icon: BookOpen },
          { id: "advice" as const, label: t.offlineLibrary.tabAdvice, Icon: MessageSquareText },
          { id: "records" as const, label: t.offlineLibrary.tabRecords, Icon: ClipboardList },
        ].map((item) => {
          const Icon = item.Icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={active}
              className={`min-h-[48px] px-3 rounded-2xl border-2 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors ${
                active
                  ? "border-[#1B5E3A] bg-[#1B5E3A] text-white"
                  : "border-[#DCE2D7] bg-white text-[#111C15] hover:bg-[#F5F7F2]"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Offline Farming Guides */}
      {tab === "guides" && (
        <div className="space-y-4">
          {OFFLINE_FARMING_GUIDES.map((guide) => {
            const cropLabel =
              MAIN_CROPS.find((c) => c.id === guide.cropId)?.names[lang] ||
              guide.cropId;
            const speakBody = `${guide.title[lang]}. ${guide.steps[lang].join(" ")}`;
            const isPlaying = speakingId === guide.id;
            const isLoading = audioLoadingId === guide.id;

            return (
              <article
                key={guide.id}
                className="kd-card rounded-3xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#1B5E3A]">
                    {cropLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePlay(guide.id, speakBody, lang)}
                    className={`min-h-[42px] px-3.5 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 ${
                      isPlaying
                        ? "bg-[#991B1B] text-white"
                        : "bg-[#EDF5F0] text-[#1B5E3A]"
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : isPlaying ? (
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isPlaying
                        ? t.offlineLibrary.stopBtn
                        : t.offlineLibrary.listenBtn}
                    </span>
                  </button>
                </div>

                <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
                  {guide.title[lang]}
                </h2>
                <p className="text-xs sm:text-sm text-[#425449]">
                  {guide.summary[lang]}
                </p>

                <ul className="space-y-2 pt-2 border-t border-[#EAEFEA]">
                  {guide.steps[lang].map((step, i) => (
                    <li
                      key={i}
                      className="text-sm text-[#111C15] flex items-start gap-2.5"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#E4EFE8] text-[#1B5E3A] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      )}

      {/* Tab 2: Saved Voice & Crop Doctor Advice */}
      {tab === "advice" && (
        <div className="space-y-3">
          {adviceList.length === 0 ? (
            <div className="kd-card rounded-3xl p-5 text-sm text-[#425449]">
              {t.offlineLibrary.emptyAdvice}
            </div>
          ) : (
            adviceList.map((entry) => {
              const isRtlEntry =
                entry.dialect === "ur" ||
                entry.dialect === "pa" ||
                entry.dialect === "ps";
              const isPlaying = speakingId === entry.id;
              return (
                <article
                  key={entry.id}
                  className="kd-card rounded-3xl p-4 sm:p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs text-[#425449]">
                    <span className="font-bold text-[#1B5E3A]">
                      {t.voiceAssistant.dialects[entry.dialect] || entry.dialect}
                    </span>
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
                    className="text-sm text-[#2E4035] leading-relaxed"
                  >
                    {entry.answer}
                  </p>
                  <div className="pt-2 border-t border-[#EAEFEA] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        handlePlay(entry.id, entry.answer, entry.dialect)
                      }
                      className={`min-h-[42px] px-3.5 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 ${
                        isPlaying
                          ? "bg-[#991B1B] text-white"
                          : "bg-[#EDF5F0] text-[#1B5E3A]"
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isPlaying
                          ? t.offlineLibrary.stopBtn
                          : t.offlineLibrary.listenBtn}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAdviceList(deleteSavedAdviceEntry(entry.id))}
                      className="min-h-[42px] px-3 rounded-xl text-xs font-bold text-[#991B1B] hover:bg-[#FEF2F2] inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.offlineLibrary.deleteBtn}</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Tab 3: Saved Farm Records (Fertilizer Plans, Leaf Scans, Weather Cache) */}
      {tab === "records" && (
        <div className="space-y-4">
          {cachedWeather && (
            <section className="kd-card rounded-3xl p-4 sm:p-5 space-y-1.5">
              <div className="text-xs font-bold text-[#1B5E3A]">
                {t.offlineLibrary.savedWeatherLabel}
              </div>
              <div className="text-base font-extrabold text-[#111C15] tabular-nums">
                {cachedWeather.districtName} · {cachedWeather.temperatureC}°C ·{" "}
                {t.home.humidityLabel}: {cachedWeather.humidityPct}% ·{" "}
                {t.home.rainProbLabel}: {cachedWeather.rainProb}%
              </div>
            </section>
          )}

          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
              {t.offlineLibrary.savedFertPlansLabel}
            </h2>
            {fertPlans.length === 0 ? (
              <div className="kd-card rounded-3xl p-4 text-sm text-[#425449]">
                {t.offlineLibrary.emptyRecords}
              </div>
            ) : (
              fertPlans.map((p) => {
                const cropLabel =
                  MAIN_CROPS.find((c) => c.id === p.cropId)?.names[lang] ||
                  p.cropId;
                return (
                  <article
                    key={p.id}
                    className="kd-card rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-sm font-extrabold text-[#111C15]">
                        {cropLabel} ·{" "}
                        <span className="tabular-nums">
                          {p.areaAcres} {t.fertilizer.acreUnit}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-[#1B5E3A] tabular-nums">
                        DAP: {p.dapBags} {t.fertilizer.bagsUnit} · Urea:{" "}
                        {p.ureaBags} {t.fertilizer.bagsUnit} · SOP: {p.sopBags}{" "}
                        {t.fertilizer.bagsUnit}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFertPlans(deleteSavedFertilizerPlan(p.id))
                      }
                      className="min-h-[42px] px-3 rounded-xl text-xs font-bold text-[#991B1B] hover:bg-[#FEF2F2] inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.offlineLibrary.deleteBtn}</span>
                    </button>
                  </article>
                );
              })
            )}
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
              {t.offlineLibrary.savedScansLabel} ({savedScans.length})
            </h2>
            {savedScans.length === 0 ? (
              <div className="kd-card rounded-3xl p-4 text-sm text-[#425449]">
                {t.doctor.emptyScansHint}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedScans.map((scan) => (
                  <article
                    key={scan.id}
                    className="kd-card rounded-2xl p-3.5 flex items-start gap-3"
                  >
                    <img
                      src={scan.imageDataUrl}
                      alt={scan.result.cropName || "Leaf"}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#E4EFE8]"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="text-sm font-extrabold text-[#111C15] truncate">
                        {scan.result.cropName} — {scan.result.diseaseName}
                      </div>
                      <p className="text-xs text-[#425449] line-clamp-2">
                        {scan.result.summary}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
