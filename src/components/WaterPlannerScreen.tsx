import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CloudRain,
  Droplets,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  Sprout,
  Sun,
  WifiOff,
} from "lucide-react";
import {
  MAIN_CROPS,
  PAKISTAN_DISTRICTS,
  PROVINCE_NAMES,
  PROVINCE_ORDER,
} from "../data/pakistanData";
import type { FarmerProfile, SoilType, WaterPlannerData } from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";

interface WaterPlannerScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  isOnline: boolean;
}

const WATER_CACHE_KEY = "kisan_dost_water_last_v1";
const WATER_HEADER_IMG = "/src/assets/images/irrigation_canal_field_1796988163853.jpg";

function localIsoDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function defaultSowingDate(): string {
  return localIsoDate(-35);
}

function loadCachedPlan(): WaterPlannerData | null {
  try {
    const raw = localStorage.getItem(WATER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WaterPlannerData;
    if (!parsed || !Array.isArray(parsed.days)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function SoilVisualIcon({ type }: { type: SoilType }) {
  if (type === "sandy") {
    return (
      <svg width="28" height="20" viewBox="0 0 28 20" fill="none" aria-hidden="true">
        <circle cx="5" cy="6" r="2.2" fill="#D97706" />
        <circle cx="14" cy="5" r="2" fill="#B45309" />
        <circle cx="22" cy="7" r="2.3" fill="#D97706" />
        <circle cx="9" cy="14" r="2.1" fill="#B45309" />
        <circle cx="19" cy="14" r="2.2" fill="#D97706" />
      </svg>
    );
  }
  if (type === "clay") {
    return (
      <svg width="28" height="20" viewBox="0 0 28 20" fill="none" aria-hidden="true">
        <rect x="2" y="3" width="24" height="4" rx="2" fill="#78350F" />
        <rect x="2" y="9" width="24" height="4" rx="2" fill="#92400E" />
        <rect x="2" y="15" width="24" height="3.5" rx="1.75" fill="#78350F" />
      </svg>
    );
  }
  return (
    <svg width="28" height="20" viewBox="0 0 28 20" fill="none" aria-hidden="true">
      <rect x="2" y="13" width="24" height="4" rx="2" fill="#1B5E3A" opacity="0.85" />
      <circle cx="7" cy="7" r="2.2" fill="#1B5E3A" />
      <circle cx="14" cy="5" r="2.5" fill="#155E75" />
      <circle cx="21" cy="7.5" r="2" fill="#1B5E3A" />
    </svg>
  );
}

export function WaterPlannerScreen({
  profile,
  t,
  isOnline,
}: WaterPlannerScreenProps) {
  const lang = profile.language;

  const initialDistrictId = useMemo(() => {
    const exists = PAKISTAN_DISTRICTS.find((d) => d.id === profile.districtId);
    if (exists) return exists.id;
    const customQ = profile.customDistrict?.trim().toLowerCase();
    if (customQ) {
      const matched = PAKISTAN_DISTRICTS.find(
        (d) =>
          d.names.en.toLowerCase() === customQ ||
          d.names.ur === profile.customDistrict?.trim() ||
          d.names.ps === profile.customDistrict?.trim()
      );
      if (matched) return matched.id;
    }
    return "multan";
  }, [profile.customDistrict, profile.districtId]);

  const [cropId, setCropId] = useState<string>(profile.crops[0] || "wheat");
  const [sowingDate, setSowingDate] = useState<string>(
    () => profile.primarySowingDate || defaultSowingDate()
  );
  const [soilType, setSoilType] = useState<SoilType>("loamy");
  const [districtId, setDistrictId] = useState<string>(initialDistrictId);
  const userEditedInputsRef = useRef(false);

  const [plan, setPlan] = useState<WaterPlannerData | null>(loadCachedPlan);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [usingSavedOffline, setUsingSavedOffline] = useState(false);
  const [selectedDayDate, setSelectedDayDate] = useState<string | null>(null);
  const [headerImgFailed, setHeaderImgFailed] = useState(false);
  const dayCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (userEditedInputsRef.current) return;
    if (profile.crops[0]) {
      setCropId(profile.crops[0]);
    }
    if (profile.primarySowingDate) {
      setSowingDate(profile.primarySowingDate);
    }
    setDistrictId(initialDistrictId);
  }, [profile.crops, profile.primarySowingDate, initialDistrictId]);

  const selectedDistrict = useMemo(() => {
    return (
      PAKISTAN_DISTRICTS.find((d) => d.id === districtId) ?? PAKISTAN_DISTRICTS[0]
    );
  }, [districtId]);

  const fetchPlan = useCallback(async () => {
    setErrorMsg("");

    if (!isOnline) {
      const cached = loadCachedPlan();
      if (cached) {
        setPlan(cached);
        setUsingSavedOffline(true);
      } else {
        setUsingSavedOffline(false);
        setErrorMsg(t.water.offlineEmpty);
      }
      return;
    }

    setUsingSavedOffline(false);
    setLoading(true);
    try {
      const res = await fetch("/api/water-planner/forecast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: selectedDistrict.lat,
          lon: selectedDistrict.lon,
          districtId: selectedDistrict.id,
          districtName: selectedDistrict.names[lang],
          cropId,
          soilType,
          sowingDate: sowingDate || defaultSowingDate(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || t.water.errorTitle);
        return;
      }

      const fresh = data as WaterPlannerData;
      setPlan(fresh);
      if (fresh.days.length > 0) {
        setSelectedDayDate(fresh.days[0].date);
      }
      try {
        localStorage.setItem(WATER_CACHE_KEY, JSON.stringify(fresh));
      } catch {
        // Ignore storage quota errors
      }
    } catch {
      const cached = loadCachedPlan();
      if (cached) {
        setPlan(cached);
        setUsingSavedOffline(true);
      } else {
        setErrorMsg(t.water.errorTitle);
      }
    } finally {
      setLoading(false);
    }
  }, [
    cropId,
    isOnline,
    lang,
    selectedDistrict.id,
    selectedDistrict.lat,
    selectedDistrict.lon,
    selectedDistrict.names,
    soilType,
    sowingDate,
    t.water.errorTitle,
    t.water.offlineEmpty,
  ]);

  useEffect(() => {
    void fetchPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const soilOptions: Array<{ id: SoilType; label: string; hint: string }> = [
    { id: "sandy", label: t.water.soils.sandy.label, hint: t.water.soils.sandy.hint },
    { id: "loamy", label: t.water.soils.loamy.label, hint: t.water.soils.loamy.hint },
    { id: "clay", label: t.water.soils.clay.label, hint: t.water.soils.clay.hint },
  ];

  const formatDateLabel = (dateStr: string) => {
    const parsed = new Date(`${dateStr}T00:00:00`);
    const locale = lang === "ur" ? "ur-PK" : lang === "ps" ? "ps-AF" : "en-PK";
    try {
      return parsed.toLocaleDateString(locale, {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatCompactDay = (dateStr: string) => {
    const parsed = new Date(`${dateStr}T00:00:00`);
    const locale = lang === "ur" ? "ur-PK" : lang === "ps" ? "ps-AF" : "en-PK";
    try {
      return {
        weekday: parsed.toLocaleDateString(locale, { weekday: "short" }),
        dayNum: parsed.toLocaleDateString(locale, { day: "numeric" }),
      };
    } catch {
      return { weekday: dateStr.slice(5), dayNum: "" };
    }
  };

  const irrigateDaysCount = plan
    ? plan.days.filter((d) => d.irrigate).length
    : 0;

  const displayedDistrictName = useMemo(() => {
    if (!plan) return selectedDistrict.names[lang];
    const match = PAKISTAN_DISTRICTS.find((d) => d.id === plan.districtId);
    return match ? match.names[lang] : plan.districtName;
  }, [lang, plan, selectedDistrict.names]);

  const displayedCropName = useMemo(() => {
    const id = plan?.cropId || cropId;
    return MAIN_CROPS.find((c) => c.id === id)?.names[lang] ?? id;
  }, [cropId, lang, plan?.cropId]);

  const handleSelectStripDay = (date: string) => {
    setSelectedDayDate(date);
    dayCardRefs.current[date]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-6">
      {/* Realistic Field Irrigation Header Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#155E75] to-[#1B5E3A] text-white min-h-[168px] flex items-end shadow-sm">
        {!headerImgFailed && (
          <img
            src={WATER_HEADER_IMG}
            alt={t.water.title}
            referrerPolicy="no-referrer"
            onError={() => setHeaderImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0A1F14]/92 via-[#0E2B1C]/68 to-[#0E2B1C]/30"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold">{t.water.title}</h1>
            <p className="text-sm sm:text-base text-[#E4EFE8]">{t.water.subtitle}</p>
          </div>

          <div className="flex items-start gap-2 text-xs sm:text-sm font-semibold text-[#E8F5EE] max-w-md bg-black/35 backdrop-blur-xs rounded-2xl px-3.5 py-2.5 border border-white/15">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9EE4BC]" aria-hidden="true" />
            <span>{t.water.estimateNote}</span>
          </div>
        </div>
      </section>

      {/* Inputs Card */}
      <section className="kd-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Crop */}
          <div className="space-y-1.5">
            <label
              htmlFor="water-crop"
              className="flex items-center gap-1.5 text-sm font-extrabold text-[#111C15]"
            >
              <Sprout className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
              <span>{t.water.cropLabel}</span>
            </label>
            <select
              id="water-crop"
              value={cropId}
              onChange={(e) => {
                userEditedInputsRef.current = true;
                setCropId(e.target.value);
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold text-[#111C15]"
            >
              {MAIN_CROPS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.names[lang]}
                </option>
              ))}
            </select>
          </div>

          {/* District */}
          <div className="space-y-1.5">
            <label
              htmlFor="water-district"
              className="flex items-center gap-1.5 text-sm font-extrabold text-[#111C15]"
            >
              <MapPin className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
              <span>{t.water.districtLabel}</span>
            </label>
            <select
              id="water-district"
              value={districtId}
              onChange={(e) => {
                userEditedInputsRef.current = true;
                setDistrictId(e.target.value);
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold text-[#111C15]"
            >
              {PROVINCE_ORDER.map((prov) => (
                <optgroup key={prov} label={PROVINCE_NAMES[prov][lang]}>
                  {PAKISTAN_DISTRICTS.filter((d) => d.province === prov).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.names[lang]}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Sowing Date */}
          <div className="space-y-1.5">
            <label
              htmlFor="water-sowing-date"
              className="flex items-center gap-1.5 text-sm font-extrabold text-[#111C15]"
            >
              <Calendar className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
              <span>{t.water.sowingDateLabel}</span>
            </label>
            <input
              id="water-sowing-date"
              type="date"
              max={localIsoDate(0)}
              value={sowingDate}
              onChange={(e) => {
                userEditedInputsRef.current = true;
                setSowingDate(e.target.value || defaultSowingDate());
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold text-[#111C15] tabular-nums"
            />
          </div>
        </div>

        {/* Soil Type Selector with Visual Cross-Section Icons */}
        <div className="space-y-2">
          <div className="text-sm font-extrabold text-[#111C15]">
            {t.water.soilTypeLabel}
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {soilOptions.map((soil) => {
              const active = soilType === soil.id;
              return (
                <button
                  key={soil.id}
                  type="button"
                  onClick={() => setSoilType(soil.id)}
                  aria-pressed={active}
                  className={`min-h-[76px] p-3 rounded-2xl border-2 text-start transition-all active:scale-[0.98] flex flex-col justify-between gap-2 ${
                    active
                      ? "border-[#1B5E3A] bg-[#EDF5F0] text-[#111C15]"
                      : "border-[#DCE2D7] bg-white text-[#111C15] hover:bg-[#F7F8F5]"
                  }`}
                >
                  <SoilVisualIcon type={soil.id} />
                  <div>
                    <div className="text-sm sm:text-base font-extrabold leading-tight">
                      {soil.label}
                    </div>
                    <div className="text-xs text-[#425449] mt-0.5 leading-snug">
                      {soil.hint}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void fetchPlan()}
          className="min-h-[52px] w-full sm:w-auto px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-60 text-white font-extrabold text-base flex items-center justify-center gap-2.5 transition-colors"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="w-5 h-5" aria-hidden="true" />
          )}
          <span>{plan ? t.water.refreshButton : t.water.getPlanButton}</span>
        </button>
      </section>

      {/* Offline Saved Banner */}
      {(!isOnline || usingSavedOffline) && plan && (
        <div
          role="status"
          className="bg-[#FEF7E6] border border-[#F3D79B] rounded-2xl p-4 flex items-center gap-3 text-[#78350F] text-sm font-bold"
        >
          <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.water.offlineSavedBanner}</span>
        </div>
      )}

      {/* Skeleton Loading State */}
      {loading && (
        <div className="space-y-4 animate-pulse" aria-busy="true" aria-label={t.water.loadingTitle}>
          <div className="kd-card rounded-3xl p-5 space-y-3">
            <div className="h-5 w-48 rounded bg-[#E3EAE0]" />
            <div className="h-4 w-72 rounded bg-[#EDF2EA]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="kd-card rounded-3xl p-4 space-y-3">
                <div className="flex justify-between">
                  <div className="h-4 w-24 rounded bg-[#E3EAE0]" />
                  <div className="h-4 w-16 rounded bg-[#E3EAE0]" />
                </div>
                <div className="h-8 w-32 rounded bg-[#EDF2EA]" />
                <div className="h-3.5 w-full rounded bg-[#EDF2EA]" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error / Offline Empty State */}
      {!loading && errorMsg && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-3xl p-6 space-y-3"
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
                {t.water.errorTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#7F1D1D]">{errorMsg}</p>
            </div>
          </div>

          {isOnline && (
            <button
              type="button"
              onClick={() => void fetchPlan()}
              className="min-h-[48px] px-5 rounded-2xl bg-[#991B1B] text-white font-bold text-sm inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>{t.water.retryButton}</span>
            </button>
          )}
        </div>
      )}

      {/* 7-Day Watering Calendar */}
      {!loading && plan && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-[#111C15]">
                {t.water.calendarTitle}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#425449] mt-1">
                <span className="font-extrabold text-[#111C15]">
                  {displayedDistrictName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold">{displayedCropName}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.water.stageLabel}: {t.water.stages[plan.growthStage]}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {t.water.lastUpdatedLabel}:{" "}
                  {new Date(plan.fetchedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>

            <div className="text-sm font-extrabold text-[#1B5E3A] tabular-nums">
              {irrigateDaysCount > 0
                ? `${t.water.summaryWaterDays}: ${irrigateDaysCount} / 7`
                : t.water.summaryNoWaterDays}
            </div>
          </div>

          {/* 1-Second At-a-Glance 7-Day Strip */}
          <div className="flex sm:grid sm:grid-cols-7 gap-2 overflow-x-auto no-scrollbar pb-1">
            {plan.days.map((day) => {
              const compact = formatCompactDay(day.date);
              const active = selectedDayDate === day.date;
              const shouldWater = day.irrigate;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => handleSelectStripDay(day.date)}
                  className={`min-w-[78px] sm:min-w-0 min-h-[86px] p-2.5 rounded-2xl border flex flex-col items-center justify-between gap-1 text-center transition-all active:scale-[0.97] ${
                    shouldWater
                      ? active
                        ? "bg-[#1B5E3A] border-[#1B5E3A] text-white shadow-sm"
                        : "bg-[#EDF5F0] border-[#1B5E3A] text-[#111C15]"
                      : active
                      ? "bg-[#111C15] border-[#111C15] text-white shadow-sm"
                      : "bg-white border-[#DCE2D7] text-[#111C15] hover:bg-[#F7F8F5]"
                  }`}
                >
                  <span className="text-[11px] font-bold opacity-85">
                    {compact.weekday} {compact.dayNum}
                  </span>
                  {shouldWater ? (
                    <Droplets
                      className={`w-5 h-5 ${
                        active ? "text-white" : "text-[#1B5E3A]"
                      }`}
                      aria-hidden="true"
                    />
                  ) : day.rainMm >= 3 ? (
                    <CloudRain
                      className={`w-5 h-5 ${
                        active ? "text-[#9EE4BC]" : "text-[#155E75]"
                      }`}
                      aria-hidden="true"
                    />
                  ) : (
                    <Sun
                      className={`w-5 h-5 ${
                        active ? "text-[#FCD34D]" : "text-[#B45309]"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-[11px] font-extrabold tabular-nums">
                    {day.rainMm > 0 ? `${day.rainMm}mm` : `${day.tempMax}°`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detailed Daily Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {plan.days.map((day) => {
              const shouldWater = day.irrigate;
              const isSelected = selectedDayDate === day.date;
              return (
                <div
                  key={day.date}
                  ref={(el) => {
                    dayCardRefs.current[day.date] = el;
                  }}
                  className={`kd-card rounded-3xl p-4 sm:p-5 space-y-3 transition-all ${
                    shouldWater
                      ? "border-[#1B5E3A] ring-1 ring-[#1B5E3A]/20"
                      : isSelected
                      ? "border-[#425449]"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-base sm:text-lg font-extrabold text-[#111C15]">
                      {formatDateLabel(day.date)}
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold shrink-0 ${
                        shouldWater ? "text-[#1B5E3A]" : "text-[#425449]"
                      }`}
                    >
                      {shouldWater ? (
                        <Droplets className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
                      ) : day.rainMm >= 3 ? (
                        <CloudRain className="w-4 h-4 text-[#155E75]" aria-hidden="true" />
                      ) : (
                        <Sun className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                      )}
                      <span>
                        {shouldWater ? t.water.irrigateBadge : t.water.skipBadge}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-[#2E4035] leading-snug">
                    {t.water.reasons[day.reasonKey]}
                  </p>

                  {/* Weather & Evapotranspiration Metrics (tabular numerals) */}
                  <div className="pt-3 border-t border-[#EAEFEA] grid grid-cols-3 gap-2 text-xs sm:text-sm">
                    <div>
                      <div className="text-[#5B6D62]">{t.water.tempLabel}</div>
                      <div className="font-extrabold text-[#111C15] tabular-nums mt-0.5">
                        {day.tempMin}°–{day.tempMax}°C
                      </div>
                    </div>
                    <div>
                      <div className="text-[#5B6D62]">{t.water.rainLabel}</div>
                      <div className="font-extrabold text-[#111C15] tabular-nums mt-0.5">
                        {day.rainMm} mm ({day.rainProb}%)
                      </div>
                    </div>
                    <div>
                      <div className="text-[#5B6D62]">{t.water.evapLabel}</div>
                      <div className="font-extrabold text-[#111C15] tabular-nums mt-0.5">
                        {day.et0Mm} mm
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
