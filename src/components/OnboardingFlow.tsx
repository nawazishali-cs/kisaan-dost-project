import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, MapPin, Search, Sprout } from "lucide-react";
import { MAIN_CROPS, PAKISTAN_DISTRICTS, PAKISTAN_MANDIS, PROVINCE_NAMES } from "../data/pakistanData";
import type { FarmerProfile, Language } from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";

interface OnboardingFlowProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  onChangeLanguage: (lang: Language) => void;
  onComplete: (updated: FarmerProfile) => void;
}

const HERO_FARMLAND_IMG = "/src/assets/images/hero_farmland_pakistan_1796988163274.jpg";

export function OnboardingFlow({
  profile,
  t,
  onChangeLanguage,
  onComplete,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [districtId, setDistrictId] = useState(profile.districtId);
  const [customDistrict, setCustomDistrict] = useState(profile.customDistrict || "");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCrops, setSelectedCrops] = useState<string[]>(profile.crops);
  const [errorMsg, setErrorMsg] = useState("");
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const lang = profile.language;
  const isRtl = lang === "ur" || lang === "ps";

  const filteredDistricts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return PAKISTAN_DISTRICTS;
    return PAKISTAN_DISTRICTS.filter(
      (d) =>
        d.names.en.toLowerCase().includes(q) ||
        d.names.ur.includes(q) ||
        d.names.ps.includes(q) ||
        PROVINCE_NAMES[d.province].en.toLowerCase().includes(q) ||
        PROVINCE_NAMES[d.province].ur.includes(q) ||
        PROVINCE_NAMES[d.province].ps.includes(q)
    );
  }, [searchTerm]);

  const toggleCrop = (cropId: string) => {
    setErrorMsg("");
    setSelectedCrops((prev) =>
      prev.includes(cropId) ? prev.filter((c) => c !== cropId) : [...prev, cropId]
    );
  };

  const handleNext = () => {
    setErrorMsg("");
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!districtId && !customDistrict.trim()) {
        setErrorMsg(t.onboarding.selectDistrictError);
        return;
      }
      setStep(3);
    }
  };

  const handleFinish = () => {
    setErrorMsg("");
    if (selectedCrops.length === 0) {
      setErrorMsg(t.onboarding.selectCropError);
      return;
    }
    onComplete({
      language: lang,
      districtId: customDistrict.trim() ? "custom" : districtId,
      customDistrict: customDistrict.trim(),
      crops: selectedCrops,
      onboardingDone: true,
    });
  };

  const languageCards: Array<{
    code: Language;
    native: string;
    sub: string;
    hint: string;
  }> = [
    { code: "en", native: "English", sub: "Easy English", hint: "LTR" },
    { code: "ur", native: "اردو", sub: "آسان اردو", hint: "RTL" },
    { code: "ps", native: "پښتو", sub: "اسانه پښتو", hint: "RTL" },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 sm:py-8">
      <div className="kd-card rounded-3xl overflow-hidden">
        {/* Realistic Pakistani Farmland Banner */}
        <div className="relative h-40 sm:h-48 bg-gradient-to-br from-[#1B5E3A] to-[#112E1D] overflow-hidden">
          {!heroImgFailed && (
            <img
              src={HERO_FARMLAND_IMG}
              alt={t.appName}
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0D2115]/92 via-[#0D2115]/55 to-[#0D2115]/20"
            aria-hidden="true"
          />

          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 flex flex-col gap-1.5 text-white">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#CBE6D4]">
                <Sprout className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.tagline}</span>
              </div>
              <span className="text-xs font-bold tabular-nums text-white/90">
                {t.onboarding.stepCount} {step} / 3
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight text-balance">
              {t.onboarding.welcomeTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#E4EFE8]">
              {t.onboarding.welcomeSubtitle}
            </p>
          </div>
        </div>

        {/* Step Progress Strip */}
        <div className="h-1.5 bg-[#E7ECE3] w-full" aria-hidden="true">
          <div
            className="h-full bg-[#1B5E3A] transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {step === 1 && (
            <div className="space-y-3.5">
              <h2 className="text-lg font-extrabold text-[#111C15]">
                {t.onboarding.stepLanguage}
              </h2>
              <div className="grid grid-cols-1 gap-3">
                {languageCards.map((item) => {
                  const selected = lang === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => onChangeLanguage(item.code)}
                      className={`min-h-[68px] w-full px-5 py-3.5 rounded-2xl border-2 flex items-center justify-between text-start transition-all active:scale-[0.99] ${
                        selected
                          ? "border-[#1B5E3A] bg-[#EDF5F0] text-[#111C15] shadow-xs"
                          : "border-[#DCE2D7] bg-white hover:bg-[#F7F8F5] text-[#111C15]"
                      }`}
                    >
                      <div>
                        <div className="text-xl font-extrabold">{item.native}</div>
                        <div className="text-sm text-[#425449] font-medium">
                          {item.sub}
                        </div>
                      </div>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          selected
                            ? "bg-[#1B5E3A] text-white"
                            : "border-2 border-[#C7D1C0] bg-white"
                        }`}
                      >
                        {selected && <Check className="w-4 h-4" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#111C15] flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
                <span>{t.onboarding.stepDistrict}</span>
              </h2>

              <div className="relative">
                <Search
                  className="w-5 h-5 text-[#425449] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t.onboarding.searchDistrictPlaceholder}
                  className="w-full min-h-[48px] ps-11 pe-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base text-[#111C15] placeholder:text-[#5B6D62]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[250px] overflow-y-auto pe-1">
                {filteredDistricts.map((d) => {
                  const selected = !customDistrict.trim() && districtId === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setDistrictId(d.id);
                        setCustomDistrict("");
                        setErrorMsg("");
                      }}
                      className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-sm sm:text-base font-bold text-start transition-colors flex items-center justify-between gap-2 ${
                        selected
                          ? "border-[#1B5E3A] bg-[#1B5E3A] text-white"
                          : "border-[#DCE2D7] bg-[#F8F9F6] text-[#111C15] hover:bg-[#E7ECE3]"
                      }`}
                    >
                      <span className="truncate">{d.names[lang]}</span>
                      {selected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#EAEFEA]">
                <label className="block text-sm font-bold text-[#425449] mb-1.5">
                  {t.onboarding.customDistrictLabel}
                </label>
                <input
                  type="text"
                  list="onboarding-district-suggestions"
                  value={customDistrict}
                  onChange={(e) => {
                    setCustomDistrict(e.target.value);
                    setErrorMsg("");
                  }}
                  placeholder={t.onboarding.customDistrictPlaceholder}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-white text-base text-[#111C15] placeholder:text-[#5B6D62]"
                />
                <datalist id="onboarding-district-suggestions">
                  {PAKISTAN_MANDIS.map((m) => (
                    <option key={m.id} value={m.names[lang]} />
                  ))}
                </datalist>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#111C15] flex items-center gap-2">
                  <Sprout className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
                  <span>{t.onboarding.stepCrops}</span>
                </h2>
                <p className="text-sm text-[#425449] mt-0.5">
                  {t.onboarding.selectCropsHint}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {MAIN_CROPS.map((crop) => {
                  const selected = selectedCrops.includes(crop.id);
                  return (
                    <button
                      key={crop.id}
                      type="button"
                      onClick={() => toggleCrop(crop.id)}
                      aria-pressed={selected}
                      className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border-2 flex items-center justify-between gap-2 text-start font-bold transition-all active:scale-[0.98] ${
                        selected
                          ? "border-[#1B5E3A] bg-[#EDF5F0] text-[#111C15]"
                          : "border-[#DCE2D7] bg-white text-[#111C15] hover:bg-[#F7F8F5]"
                      }`}
                    >
                      <span className="text-base">{crop.names[lang]}</span>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          selected
                            ? "bg-[#1B5E3A] text-white"
                            : "border border-[#C7D1C0] bg-[#F4F5F0]"
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm font-bold"
            >
              {errorMsg}
            </p>
          )}

          <div className="pt-2 flex items-center gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setStep((s) => (s === 3 ? 2 : 1));
                }}
                className="min-h-[52px] px-5 rounded-2xl border border-[#C7D1C0] bg-white text-[#111C15] font-bold hover:bg-[#F4F5F0] whitespace-nowrap inline-flex items-center gap-1.5"
              >
                {isRtl ? (
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{t.onboarding.backButton}</span>
              </button>
            )}
            <button
              type="button"
              onClick={step === 3 ? handleFinish : handleNext}
              className="min-h-[52px] flex-1 px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white text-base font-extrabold transition-all active:scale-[0.99] inline-flex items-center justify-center gap-2"
            >
              <span>
                {step === 3 ? t.onboarding.finishButton : t.onboarding.nextButton}
              </span>
              {step !== 3 &&
                (isRtl ? (
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                ))}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
