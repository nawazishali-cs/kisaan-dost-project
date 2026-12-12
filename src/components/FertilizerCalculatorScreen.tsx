import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookmarkCheck,
  Calculator,
  Loader2,
  Square,
  Volume2,
} from "lucide-react";
import { MAIN_CROPS } from "../data/pakistanData";
import {
  CROP_FERTILIZER_SPECS,
  calculateFertilizerPlan,
} from "../data/agronomyData";
import type { FarmerProfile, SoilNutrientLevel } from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";
import { speakText, stopSpeaking } from "../utils/audioPlayer";
import { saveFertilizerPlan } from "../utils/offlineStore";

interface FertilizerCalculatorScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
}

export function FertilizerCalculatorScreen({
  profile,
  t,
}: FertilizerCalculatorScreenProps) {
  const lang = profile.language;

  const [cropId, setCropId] = useState(profile.crops[0] || "wheat");
  const [areaInput, setAreaInput] = useState(() =>
    String(profile.cultivatedAreaAcres ?? 2)
  );
  const [areaUnit, setAreaUnit] = useState<"acre" | "kanal">("acre");
  const [soilN, setSoilN] = useState<SoilNutrientLevel>("unknown");
  const [soilP, setSoilP] = useState<SoilNutrientLevel>("unknown");
  const [soilK, setSoilK] = useState<SoilNutrientLevel>("unknown");
  const [savedToast, setSavedToast] = useState(false);

  const [audioLoading, setAudioLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      stopSpeaking();
    };
  }, []);

  const numericArea = useMemo(() => {
    const val = Number(areaInput);
    if (!Number.isFinite(val) || val <= 0) return 1;
    return Math.min(500, val);
  }, [areaInput]);

  const areaAcres = useMemo(
    () => (areaUnit === "kanal" ? numericArea / 8 : numericArea),
    [areaUnit, numericArea]
  );

  const plan = useMemo(
    () =>
      calculateFertilizerPlan({
        cropId,
        areaAcres,
        soilN,
        soilP,
        soilK,
      }),
    [areaAcres, cropId, soilK, soilN, soilP]
  );

  const spec = CROP_FERTILIZER_SPECS[cropId] ?? CROP_FERTILIZER_SPECS.wheat;
  const cropName =
    MAIN_CROPS.find((c) => c.id === cropId)?.names[lang] || cropId;

  function handleSaveRecord() {
    saveFertilizerPlan({
      cropId,
      areaAcres: Number(areaAcres.toFixed(2)),
      areaUnit,
      soilN,
      soilP,
      soilK,
      dapBags: plan.dapBags,
      ureaBags: plan.ureaBags,
      sopBags: plan.sopBags,
      totalNitrogenKg: plan.totalNKg,
      totalPhosphorusKg: plan.totalPKg,
      totalPotashKg: plan.totalKKg,
    });
    setSavedToast(true);
  }

  function handleListen() {
    if (speaking || audioLoading) {
      stopSpeaking();
      setSpeaking(false);
      setAudioLoading(false);
      return;
    }

    const summaryText =
      lang === "ur"
        ? `${cropName} کے لیے ${numericArea} ${areaUnit === "kanal" ? t.fertilizer.kanalUnit : t.fertilizer.acreUnit} رقبے پر تقریباً ${plan.dapBags} بوری ڈی اے پی، ${plan.ureaBags} بوری یوریا اور ${plan.sopBags} بوری پوٹاش درکار ہے۔`
        : lang === "ps"
          ? `د ${cropName} لپاره په ${numericArea} ${areaUnit === "kanal" ? t.fertilizer.kanalUnit : t.fertilizer.acreUnit} ځمکه کې شاوخوا ${plan.dapBags} بورۍ DAP، ${plan.ureaBags} بورۍ یوریا او ${plan.sopBags} بورۍ پوټاش پکار دي.`
          : `For ${cropName} on ${numericArea} ${areaUnit === "kanal" ? "kanals" : "acres"}, estimated fertilizer needed is ${plan.dapBags} bags of DAP, ${plan.ureaBags} bags of Urea, and ${plan.sopBags} bags of SOP potash.`;

    void speakText(summaryText, lang, {
      onLoading: () => {
        if (unmountedRef.current) return;
        setAudioLoading(true);
        setSpeaking(false);
      },
      onPlay: () => {
        if (unmountedRef.current) return;
        setAudioLoading(false);
        setSpeaking(true);
      },
      onEnd: () => {
        if (unmountedRef.current) return;
        setAudioLoading(false);
        setSpeaking(false);
      },
    });
  }

  const nutrientLevels: SoilNutrientLevel[] = [
    "unknown",
    "low",
    "medium",
    "high",
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C15]">
          {t.fertilizer.title}
        </h1>
        <p className="text-sm sm:text-base text-[#425449]">
          {t.fertilizer.subtitle}
        </p>
      </div>

      {/* Agronomic Disclaimer */}
      <div className="rounded-2xl bg-[#FEF7E6] border border-[#F3D79B] px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-[#78350F]">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
        <span>{t.fertilizer.disclaimer}</span>
      </div>

      {/* Inputs Card */}
      <section className="kd-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="fert-crop-select"
              className="block text-sm font-extrabold text-[#111C15]"
            >
              {t.fertilizer.cropLabel}
            </label>
            <select
              id="fert-crop-select"
              value={cropId}
              onChange={(e) => {
                setCropId(e.target.value);
                setSavedToast(false);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold text-[#111C15]"
            >
              {MAIN_CROPS.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {crop.names[lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="fert-area-input"
              className="block text-sm font-extrabold text-[#111C15]"
            >
              {t.fertilizer.areaLabel}
            </label>
            <input
              id="fert-area-input"
              type="number"
              min="0.25"
              step="0.25"
              max="500"
              value={areaInput}
              onChange={(e) => {
                setAreaInput(e.target.value);
                setSavedToast(false);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-white text-base font-bold text-[#111C15] tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="fert-unit-select"
              className="block text-sm font-extrabold text-[#111C15]"
            >
              {t.fertilizer.unitLabel}
            </label>
            <select
              id="fert-unit-select"
              value={areaUnit}
              onChange={(e) => {
                setAreaUnit(e.target.value === "kanal" ? "kanal" : "acre");
                setSavedToast(false);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold text-[#111C15]"
            >
              <option value="acre">{t.fertilizer.acreUnit}</option>
              <option value="kanal">{t.fertilizer.kanalUnit}</option>
            </select>
          </div>
        </div>

        {/* Soil Test Selector */}
        <div className="pt-4 border-t border-[#EAEFEA] space-y-3">
          <div className="text-sm font-extrabold text-[#111C15]">
            {t.fertilizer.soilTestTitle}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                label: t.fertilizer.nitrogenLabel,
                value: soilN,
                onChange: setSoilN,
              },
              {
                label: t.fertilizer.phosphorusLabel,
                value: soilP,
                onChange: setSoilP,
              },
              {
                label: t.fertilizer.potashLabel,
                value: soilK,
                onChange: setSoilK,
              },
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <label className="block text-xs font-bold text-[#425449]">
                  {field.label}
                </label>
                <select
                  value={field.value}
                  onChange={(e) => {
                    field.onChange(e.target.value as SoilNutrientLevel);
                    setSavedToast(false);
                  }}
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white text-sm font-bold text-[#111C15]"
                >
                  {nutrientLevels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {t.fertilizer.soilLevels[lvl]}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Output Summary Card (50 kg bags & kg totals) */}
      <section className="kd-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#111C15] flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
              <span>{t.fertilizer.bagsTitle}</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#425449]">
              {spec.sourceLabel[lang]}
            </p>
          </div>

          <button
            type="button"
            onClick={handleListen}
            className={`min-h-[48px] px-4 rounded-xl font-extrabold text-sm inline-flex items-center gap-2 ${
              speaking
                ? "bg-[#991B1B] text-white"
                : "bg-[#EDF5F0] hover:bg-[#DFEDE4] text-[#1B5E3A]"
            }`}
          >
            {audioLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : speaking ? (
              <Square className="w-4 h-4 fill-current" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {speaking
                ? t.fertilizer.stopAudioBtn
                : t.fertilizer.listenSummaryBtn}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#F4F7F3] border border-[#DCE6DA] p-4 space-y-1">
            <div className="text-xs font-bold text-[#425449]">
              {t.fertilizer.dapLabel}
            </div>
            <div className="text-2xl font-extrabold text-[#111C15] tabular-nums">
              {plan.dapBags} <span className="text-sm font-bold">{t.fertilizer.bagsUnit}</span>
            </div>
            <div className="text-xs font-semibold text-[#1B5E3A] tabular-nums">
              {plan.dapKg} {t.fertilizer.kgUnit}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F4F7F3] border border-[#DCE6DA] p-4 space-y-1">
            <div className="text-xs font-bold text-[#425449]">
              {t.fertilizer.ureaLabel}
            </div>
            <div className="text-2xl font-extrabold text-[#111C15] tabular-nums">
              {plan.ureaBags} <span className="text-sm font-bold">{t.fertilizer.bagsUnit}</span>
            </div>
            <div className="text-xs font-semibold text-[#1B5E3A] tabular-nums">
              {plan.ureaKg} {t.fertilizer.kgUnit}
            </div>
          </div>

          <div className="rounded-2xl bg-[#F4F7F3] border border-[#DCE6DA] p-4 space-y-1">
            <div className="text-xs font-bold text-[#425449]">
              {t.fertilizer.sopLabel}
            </div>
            <div className="text-2xl font-extrabold text-[#111C15] tabular-nums">
              {plan.sopBags} <span className="text-sm font-bold">{t.fertilizer.bagsUnit}</span>
            </div>
            <div className="text-xs font-semibold text-[#1B5E3A] tabular-nums">
              {plan.sopKg} {t.fertilizer.kgUnit}
            </div>
          </div>
        </div>

        {/* Nutrient Totals Strip */}
        <div className="pt-3 border-t border-[#EAEFEA] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#425449]">
          <span className="font-bold text-[#111C15]">
            {t.fertilizer.nutrientTotalsTitle}
          </span>
          <span className="font-extrabold tabular-nums text-[#111C15]">
            N: {plan.totalNKg} {t.fertilizer.kgUnit} · P₂O₅: {plan.totalPKg}{" "}
            {t.fertilizer.kgUnit} · K₂O: {plan.totalKKg} {t.fertilizer.kgUnit}
          </span>
        </div>

        {/* Split Application Schedule */}
        <div className="pt-3 border-t border-[#EAEFEA] space-y-3">
          <h3 className="text-base font-extrabold text-[#111C15]">
            {t.fertilizer.splitsTitle}
          </h3>
          <div className="space-y-2.5">
            {spec.splits.map((sp, idx) => {
              const splitDap = Number((plan.dapKg * sp.pShare).toFixed(1));
              const splitUrea = Number((plan.ureaKg * sp.nShare).toFixed(1));
              const splitSop = Number((plan.sopKg * sp.kShare).toFixed(1));
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-[#E2E8DF] bg-[#FAFBF8] p-4 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm sm:text-base font-extrabold text-[#111C15]">
                      {sp.stage[lang]}
                    </span>
                    <span className="text-xs font-bold text-[#1B5E3A]">
                      {sp.timing[lang]}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#111C15] tabular-nums">
                    {[
                      splitDap > 0 ? `DAP: ${splitDap} ${t.fertilizer.kgUnit}` : null,
                      splitUrea > 0 ? `Urea: ${splitUrea} ${t.fertilizer.kgUnit}` : null,
                      splitSop > 0 ? `SOP: ${splitSop} ${t.fertilizer.kgUnit}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                  <p className="text-xs sm:text-sm text-[#425449]">
                    {sp.tip[lang]}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {savedToast && (
          <p className="rounded-2xl bg-[#EDF5F0] border border-[#BBD8C5] px-4 py-3 text-sm font-extrabold text-[#1B5E3A]">
            {t.fertilizer.savedToast}
          </p>
        )}

        <button
          type="button"
          onClick={handleSaveRecord}
          className="min-h-[52px] w-full px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-base flex items-center justify-center gap-2 transition-colors"
        >
          <BookmarkCheck className="w-5 h-5" aria-hidden="true" />
          <span>{t.fertilizer.saveRecordBtn}</span>
        </button>
      </section>
    </div>
  );
}
