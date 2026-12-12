import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Calculator,
  CalendarDays,
  CheckCircle2,
  Circle,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  Droplets,
  MapPin,
  Mic,
  ScanLine,
  ShieldAlert,
  Sprout,
  Sun,
  TrendingUp,
  Wind,
} from "lucide-react";
import { MAIN_CROPS, PAKISTAN_DISTRICTS } from "../data/pakistanData";
import { getCropCalendar } from "../data/agronomyData";
import type {
  CurrentWeatherData,
  DailyTaskItem,
  FarmerProfile,
  FeatureKey,
  MarketRate,
  PestAlertReport,
  SavedScan,
  ScreenId,
  WaterPlannerData,
} from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";
import {
  getCachedWeatherSummary,
  getTodayTaskCompletionMap,
  saveCachedWeatherSummary,
  toggleTodayTaskCompletion,
} from "../utils/offlineStore";

interface HomeScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  isOnline: boolean;
  onNavigate: (screen: ScreenId) => void;
}

const HERO_IMG = "/src/assets/images/hero_farmland_pakistan_1796988163274.jpg";

const CARD_IMAGES: Record<FeatureKey, string> = {
  crop_doctor: "/src/assets/images/crop_doctor_leaf_1796988164379.jpg",
  water_planner: "/src/assets/images/irrigation_canal_field_1796988163853.jpg",
  market_prices: "/src/assets/images/pakistani_mandi_harvest_1796988165672.jpg",
  pest_alerts: "/src/assets/images/pest_field_scouting_1796988181873.jpg",
};

function readLocalJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function getWeatherMeta(
  code: number,
  t: TranslationBundle
): { label: string; Icon: typeof Sun } {
  if (code >= 95) return { label: t.home.weatherCodes.storm, Icon: CloudLightning };
  if (code >= 51) return { label: t.home.weatherCodes.rain, Icon: CloudDrizzle };
  if (code === 45 || code === 48) return { label: t.home.weatherCodes.fog, Icon: CloudFog };
  if (code >= 1 && code <= 3) return { label: t.home.weatherCodes.cloudy, Icon: Cloud };
  return { label: t.home.weatherCodes.clear, Icon: Sun };
}

export function HomeScreen({
  profile,
  t,
  isOnline,
  onNavigate,
}: HomeScreenProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCardImgs, setFailedCardImgs] = useState<Record<string, boolean>>({});
  const [weather, setWeather] = useState<CurrentWeatherData | null>(() =>
    getCachedWeatherSummary(profile.districtId)
  );
  const [weatherLoading, setWeatherLoading] = useState<boolean>(
    () => isOnline && !getCachedWeatherSummary(profile.districtId)
  );
  const [weatherError, setWeatherError] = useState<boolean>(false);
  const [taskDoneMap, setTaskDoneMap] = useState<Record<string, boolean>>(() =>
    getTodayTaskCompletionMap()
  );

  const lang = profile.language;
  const isRtl = lang === "ur" || lang === "ps";

  const districtObj = (() => {
    const byId = PAKISTAN_DISTRICTS.find((d) => d.id === profile.districtId);
    if (byId) return byId;
    const customQ = profile.customDistrict?.trim().toLowerCase();
    if (customQ) {
      const byName = PAKISTAN_DISTRICTS.find(
        (d) =>
          d.names.en.toLowerCase() === customQ ||
          d.names.ur === profile.customDistrict?.trim() ||
          d.names.ps === profile.customDistrict?.trim()
      );
      if (byName) return byName;
    }
    return PAKISTAN_DISTRICTS[0];
  })();

  const districtLabel = (() => {
    if (profile.customDistrict?.trim()) return profile.customDistrict.trim();
    return districtObj.names[lang];
  })();

  useEffect(() => {
    const cached = getCachedWeatherSummary(profile.districtId);
    setWeather(cached ?? null);

    if (!isOnline) {
      setWeatherLoading(false);
      return;
    }

    // Re-fetch if missing or older than 25 minutes
    if (cached && Date.now() - cached.fetchedAt < 25 * 60 * 1000) {
      setWeatherLoading(false);
      return;
    }

    let active = true;
    if (!cached) {
      setWeatherLoading(true);
    }
    setWeatherError(false);

    const url = new URL("/api/weather/summary", window.location.origin);
    url.searchParams.set("lat", String(districtObj.lat));
    url.searchParams.set("lon", String(districtObj.lon));
    url.searchParams.set("districtId", districtObj.id);
    url.searchParams.set("districtName", districtLabel);

    fetch(url.toString())
      .then(async (res) => {
        if (!res.ok) throw new Error("Weather failed");
        return (await res.json()) as CurrentWeatherData;
      })
      .then((data) => {
        if (!active) return;
        setWeather(data);
        saveCachedWeatherSummary(data);
        setWeatherError(false);
      })
      .catch(() => {
        if (!active) return;
        if (!cached) setWeatherError(true);
      })
      .finally(() => {
        if (active) setWeatherLoading(false);
      });

    return () => {
      active = false;
    };
  }, [districtLabel, districtObj.id, districtObj.lat, districtObj.lon, isOnline, profile.districtId]);

  const cropLabels = profile.crops
    .map((id) => MAIN_CROPS.find((c) => c.id === id)?.names[lang])
    .filter((v): v is string => Boolean(v));

  const primaryCropId = profile.crops[0] || "wheat";
  const secondaryCropId = profile.crops[1] || primaryCropId;
  const primaryCropLabel =
    MAIN_CROPS.find((c) => c.id === primaryCropId)?.names[lang] || primaryCropId;
  const secondaryCropLabel =
    MAIN_CROPS.find((c) => c.id === secondaryCropId)?.names[lang] ||
    secondaryCropId;

  const waterCache = useMemo(
    () => readLocalJson<WaterPlannerData>("kisan_dost_water_last_v1"),
    []
  );

  // Determine growth stage & next irrigation date for My Farm Overview
  const farmOverview = useMemo(() => {
    let stageLabel = t.water.stages.vegetative;
    if (waterCache?.growthStage) {
      stageLabel = t.water.stages[waterCache.growthStage];
    } else if (profile.primarySowingDate) {
      const sownMs = Date.parse(`${profile.primarySowingDate}T00:00:00Z`);
      if (Number.isFinite(sownMs)) {
        const cal = getCropCalendar(primaryCropId);
        const ratio = Math.max(0, (Date.now() - sownMs) / 86400000) / cal.durationDays;
        if (ratio < 0.2) stageLabel = t.water.stages.early;
        else if (ratio < 0.5) stageLabel = t.water.stages.vegetative;
        else if (ratio < 0.82) stageLabel = t.water.stages.flowering;
        else stageLabel = t.water.stages.maturity;
      }
    }

    let nextIrrigationText = t.home.checkWaterPlan;
    if (waterCache && Array.isArray(waterCache.days)) {
      const nextDay = waterCache.days.find((d) => d.irrigate);
      if (nextDay) {
        const todayStr = new Date().toISOString().slice(0, 10);
        if (nextDay.date === todayStr) {
          nextIrrigationText = t.home.irrigateToday;
        } else {
          const dt = new Date(`${nextDay.date}T00:00:00Z`);
          const locale = lang === "ur" ? "ur-PK" : lang === "ps" ? "ps-AF" : "en-PK";
          nextIrrigationText = Number.isNaN(dt.getTime())
            ? nextDay.date
            : dt.toLocaleDateString(locale, {
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              });
        }
      } else {
        nextIrrigationText = t.water.summaryNoWaterDays;
      }
    }

    return { stageLabel, nextIrrigationText };
  }, [
    lang,
    primaryCropId,
    profile.primarySowingDate,
    t.home.checkWaterPlan,
    t.home.irrigateToday,
    t.water.stages,
    t.water.summaryNoWaterDays,
    waterCache,
  ]);

  const dailyTasks: DailyTaskItem[] = useMemo(() => {
    const irrigationTitle = t.home.taskTemplates.irrigationTitle.replace(
      "{crop}",
      primaryCropLabel
    );
    const irrigationDesc = t.home.taskTemplates.irrigationDesc.replace(
      "{crop}",
      primaryCropLabel
    );
    const inspectTitle = t.home.taskTemplates.inspectTitle.replace(
      "{crop}",
      secondaryCropLabel
    );
    const inspectDesc = t.home.taskTemplates.inspectDesc.replace(
      "{crop}",
      secondaryCropLabel
    );

    return [
      {
        id: "task_irrigation",
        title: irrigationTitle,
        description: irrigationDesc,
        status: taskDoneMap.task_irrigation ? "done" : "pending",
        actionScreen: "water_planner",
        priority: "warning",
      },
      {
        id: "task_inspect",
        title: inspectTitle,
        description: inspectDesc,
        status: taskDoneMap.task_inspect ? "done" : "pending",
        actionScreen: "crop_doctor",
      },
      {
        id: "task_schedule",
        title: t.home.taskTemplates.scheduleTitle,
        description: t.home.taskTemplates.scheduleDesc,
        status: taskDoneMap.task_schedule ? "done" : "pending",
        actionScreen: "crop_calendar",
      },
    ];
  }, [
    primaryCropLabel,
    secondaryCropLabel,
    t.home.taskTemplates,
    taskDoneMap,
  ]);

  const liveMeta = useMemo(() => {
    const scans = readLocalJson<SavedScan[]>("kisan_dost_scans_v1");
    const prices = readLocalJson<{ rates?: MarketRate[] }>("kisan_dost_prices_last_v2");
    const pests = readLocalJson<{ reports?: PestAlertReport[] }>("kisan_dost_pests_last_v1");

    const scanMeta =
      Array.isArray(scans) && scans.length > 0
        ? `${scans.length} ${scans[0].result?.cropName || ""}`.trim()
        : null;

    const waterDays =
      waterCache && Array.isArray(waterCache.days)
        ? waterCache.days.filter((d) => d.irrigate).length
        : null;
    const waterMeta =
      waterDays !== null ? `${waterDays} / 7 ${t.water.irrigateBadge}` : null;

    const matchingRate =
      prices && Array.isArray(prices.rates)
        ? prices.rates.find((r) => r.cropId === primaryCropId) || prices.rates[0]
        : null;
    const priceMeta = matchingRate
      ? matchingRate.minPrice === matchingRate.maxPrice
        ? `${t.market.pkrUnit} ${(matchingRate.pricePer40Kg ?? matchingRate.minPrice).toLocaleString()} / 40 kg`
        : `${t.market.pkrUnit} ${matchingRate.minPrice.toLocaleString()}–${matchingRate.maxPrice.toLocaleString()}`
      : null;

    const pestMeta =
      pests && Array.isArray(pests.reports) && pests.reports.length > 0
        ? `${pests.reports.length} ${t.pest.reportsListTitle}`
        : null;

    return {
      crop_doctor: scanMeta,
      water_planner: waterMeta,
      market_prices: priceMeta,
      pest_alerts: pestMeta,
    };
  }, [
    primaryCropId,
    t.market.pkrUnit,
    t.pest.reportsListTitle,
    t.water.irrigateBadge,
    waterCache,
  ]);

  const featureCards: Array<{
    key: FeatureKey;
    screen: ScreenId;
    title: string;
    subtitle: string;
    status: string;
    liveInfo: string | null;
    Icon: typeof ScanLine;
    accentBg: string;
    fallbackGrad: string;
  }> = [
    {
      key: "crop_doctor",
      screen: "crop_doctor",
      title: t.home.cards.crop_doctor.title,
      subtitle: t.home.cards.crop_doctor.subtitle,
      status: t.home.cards.crop_doctor.status,
      liveInfo: liveMeta.crop_doctor,
      Icon: ScanLine,
      accentBg: "bg-[#1B5E3A]",
      fallbackGrad: "from-[#1B5E3A] to-[#2E7D52]",
    },
    {
      key: "water_planner",
      screen: "water_planner",
      title: t.home.cards.water_planner.title,
      subtitle: t.home.cards.water_planner.subtitle,
      status: t.home.cards.water_planner.status,
      liveInfo: liveMeta.water_planner,
      Icon: Droplets,
      accentBg: "bg-[#155E75]",
      fallbackGrad: "from-[#155E75] to-[#1B5E3A]",
    },
    {
      key: "market_prices",
      screen: "market_prices",
      title: t.home.cards.market_prices.title,
      subtitle: t.home.cards.market_prices.subtitle,
      status: t.home.cards.market_prices.status,
      liveInfo: liveMeta.market_prices,
      Icon: TrendingUp,
      accentBg: "bg-[#92400E]",
      fallbackGrad: "from-[#78350F] to-[#B45309]",
    },
    {
      key: "pest_alerts",
      screen: "pest_alerts",
      title: t.home.cards.pest_alerts.title,
      subtitle: t.home.cards.pest_alerts.subtitle,
      status: t.home.cards.pest_alerts.status,
      liveInfo: liveMeta.pest_alerts,
      Icon: ShieldAlert,
      accentBg: "bg-[#991B1B]",
      fallbackGrad: "from-[#7F1D1D] to-[#B45309]",
    },
  ];

  const extraTools: Array<{
    screen: ScreenId;
    title: string;
    subtitle: string;
    badge: string;
    Icon: typeof Mic;
    iconBg: string;
  }> = [
    {
      screen: "voice_assistant",
      title: t.home.extraTools.voice_assistant.title,
      subtitle: t.home.extraTools.voice_assistant.subtitle,
      badge: t.home.extraTools.voice_assistant.badge,
      Icon: Mic,
      iconBg: "bg-[#1B5E3A] text-white",
    },
    {
      screen: "crop_calendar",
      title: t.home.extraTools.crop_calendar.title,
      subtitle: t.home.extraTools.crop_calendar.subtitle,
      badge: t.home.extraTools.crop_calendar.badge,
      Icon: CalendarDays,
      iconBg: "bg-[#155E75] text-white",
    },
    {
      screen: "fertilizer_calculator",
      title: t.home.extraTools.fertilizer_calculator.title,
      subtitle: t.home.extraTools.fertilizer_calculator.subtitle,
      badge: t.home.extraTools.fertilizer_calculator.badge,
      Icon: Calculator,
      iconBg: "bg-[#92400E] text-white",
    },
    {
      screen: "offline_library",
      title: t.home.extraTools.offline_library.title,
      subtitle: t.home.extraTools.offline_library.subtitle,
      badge: t.home.extraTools.offline_library.badge,
      Icon: BookMarked,
      iconBg: "bg-[#2E4035] text-white",
    },
  ];

  const weatherMeta = weather ? getWeatherMeta(weather.weatherCode, t) : null;
  const WeatherIcon = weatherMeta?.Icon ?? Sun;
  const pendingCount = dailyTasks.filter((item) => item.status === "pending").length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-6">
      {/* Farmer Context Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-sm text-[#425449]">
          <MapPin className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
          {districtLabel ? (
            <span className="font-extrabold text-[#111C15]">{districtLabel}</span>
          ) : (
            <span>{t.home.farmContextEmpty}</span>
          )}
          {cropLabels.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#2E4035]">
                {cropLabels.slice(0, 3).join(" / ")}
                {cropLabels.length > 3 ? ` +${cropLabels.length - 3}` : ""}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigate("farm")}
          className="min-h-[44px] px-3.5 rounded-xl text-sm font-bold text-[#1B5E3A] hover:bg-[#E4EFE8] transition-colors whitespace-nowrap shrink-0"
        >
          {t.home.editFarm}
        </button>
      </div>

      {/* Realistic Photographic Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#1B5E3A] to-[#112A1C] text-white shadow-sm min-h-[220px] sm:min-h-[250px] flex items-end">
        {!heroImgFailed && (
          <img
            src={HERO_IMG}
            alt={t.appName}
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0A1E13]/94 via-[#0F2C1B]/74 to-[#0F2C1B]/30"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-5 sm:p-7 md:p-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#CDE8D6]">
              <Sprout className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.tagline}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-tight text-balance">
              {t.home.primaryTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#E9F3EC] leading-relaxed">
              {t.home.primarySubtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("crop_doctor")}
              className="min-h-[54px] px-5 py-3 rounded-2xl bg-white text-[#111C15] hover:bg-[#EDF5F0] font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md transition-transform active:scale-[0.98] whitespace-nowrap"
            >
              <ScanLine className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
              <span>{t.home.openDoctorBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("voice_assistant")}
              className="min-h-[54px] px-5 py-3 rounded-2xl bg-[#1B5E3A] hover:bg-[#237549] border border-white/30 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md transition-transform active:scale-[0.98] whitespace-nowrap"
            >
              <Mic className="w-5 h-5" aria-hidden="true" />
              <span>{t.home.openVoiceBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Dashboard Row: Weather at a Glance + My Farm Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Weather at a Glance */}
        <section className="kd-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
              {t.home.weatherAtGlanceTitle}
            </h2>
            {!isOnline && weather && (
              <span className="text-xs font-bold text-[#B45309]">
                {t.home.weatherOfflineLabel}
              </span>
            )}
          </div>

          {weatherLoading ? (
            <div className="space-y-3 animate-pulse" aria-busy="true">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#E3EAE0]" />
                <div className="space-y-2 flex-1">
                  <div className="h-6 w-24 rounded bg-[#E3EAE0]" />
                  <div className="h-4 w-36 rounded bg-[#EDF2EA]" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="h-14 rounded-2xl bg-[#EDF2EA]" />
                <div className="h-14 rounded-2xl bg-[#EDF2EA]" />
                <div className="h-14 rounded-2xl bg-[#EDF2EA]" />
              </div>
            </div>
          ) : weather && weatherMeta ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <span className="w-13 h-13 rounded-2xl bg-[#EDF5F0] text-[#1B5E3A] flex items-center justify-center shrink-0">
                    <WeatherIcon className="w-7 h-7" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-3xl font-extrabold text-[#111C15] tabular-nums">
                      {weather.temperatureC}°C
                    </div>
                    <div className="text-sm font-bold text-[#425449]">
                      {weatherMeta.label} · {districtLabel}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[#EAEFEA]">
                <div className="rounded-2xl bg-[#F6F8F4] p-3 space-y-0.5">
                  <div className="text-[11px] font-bold text-[#425449] flex items-center gap-1">
                    <CloudDrizzle className="w-3.5 h-3.5 text-[#155E75]" aria-hidden="true" />
                    <span>{t.home.rainProbLabel}</span>
                  </div>
                  <div className="text-base font-extrabold text-[#111C15] tabular-nums">
                    {weather.rainProb}%
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6F8F4] p-3 space-y-0.5">
                  <div className="text-[11px] font-bold text-[#425449] flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-[#1B5E3A]" aria-hidden="true" />
                    <span>{t.home.humidityLabel}</span>
                  </div>
                  <div className="text-base font-extrabold text-[#111C15] tabular-nums">
                    {weather.humidityPct}%
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6F8F4] p-3 space-y-0.5">
                  <div className="text-[11px] font-bold text-[#425449] flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5 text-[#425449]" aria-hidden="true" />
                    <span>{t.home.windLabel}</span>
                  </div>
                  <div className="text-base font-extrabold text-[#111C15] tabular-nums">
                    {weather.windSpeedKmh} km/h
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#425449] py-2">
              {weatherError ? t.home.weatherErrorLabel : t.water.offlineEmpty}
            </p>
          )}
        </section>

        {/* 2. My Farm Overview */}
        <section className="kd-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
              {t.home.farmOverviewTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("farm")}
              className="min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-extrabold text-[#1B5E3A] hover:bg-[#EDF5F0] transition-colors"
            >
              {t.home.editFarm}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#F6F8F4] p-3.5 space-y-1">
              <div className="text-xs font-bold text-[#425449]">
                {t.home.cultivatedAreaLabel}
              </div>
              <div className="text-base sm:text-lg font-extrabold text-[#111C15] tabular-nums">
                {profile.cultivatedAreaAcres
                  ? `${profile.cultivatedAreaAcres} ${t.home.acresUnit}`
                  : t.home.areaNotSet}
              </div>
            </div>

            <div className="rounded-2xl bg-[#F6F8F4] p-3.5 space-y-1">
              <div className="text-xs font-bold text-[#425449]">
                {t.home.activeCropsLabel}
              </div>
              <div className="text-sm sm:text-base font-extrabold text-[#111C15] truncate">
                {cropLabels.join(" · ")}
              </div>
            </div>

            <div className="rounded-2xl bg-[#F6F8F4] p-3.5 space-y-1">
              <div className="text-xs font-bold text-[#425449]">
                {t.home.growthStageLabel}
              </div>
              <div className="text-sm sm:text-base font-extrabold text-[#1B5E3A]">
                {farmOverview.stageLabel}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate("water_planner")}
              className="rounded-2xl bg-[#EDF5F0] hover:bg-[#E0EFE6] p-3.5 space-y-1 text-start transition-colors"
            >
              <div className="text-xs font-bold text-[#1B5E3A]">
                {t.home.nextIrrigationLabel}
              </div>
              <div className="text-sm sm:text-base font-extrabold text-[#111C15] flex items-center justify-between gap-1">
                <span className="truncate">{farmOverview.nextIrrigationText}</span>
                <ArrowUpRight className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* 3. Today's Farming Tasks */}
      <section className="kd-card rounded-3xl p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
            {t.home.todayTasksTitle}
          </h2>
          <span className="text-xs sm:text-sm font-extrabold text-[#425449] tabular-nums">
            {pendingCount > 0 ? pendingCount : dailyTasks.length} {t.home.tasksCountSuffix}
          </span>
        </div>

        <div className="divide-y divide-[#EAEFEA]">
          {dailyTasks.map((task) => {
            const isDone = task.status === "done";
            return (
              <div
                key={task.id}
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setTaskDoneMap(toggleTodayTaskCompletion(task.id))}
                  aria-pressed={isDone}
                  className="flex-1 min-h-[48px] flex items-start gap-3 text-start"
                >
                  {isDone ? (
                    <CheckCircle2
                      className="w-6 h-6 text-[#1B5E3A] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="w-6 h-6 text-[#9EB3A2] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div className="space-y-0.5">
                    <div
                      className={`text-sm sm:text-base font-extrabold ${
                        isDone ? "line-through text-[#6A7B70]" : "text-[#111C15]"
                      }`}
                    >
                      {task.title}
                    </div>
                    <p className="text-xs sm:text-sm text-[#425449]">
                      {task.description}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-extrabold ${
                      isDone
                        ? "text-[#1B5E3A]"
                        : task.priority === "warning"
                          ? "text-[#B45309]"
                          : "text-[#425449]"
                    }`}
                  >
                    {isDone ? t.home.doneBadge : t.home.pendingBadge}
                  </span>
                  {task.actionScreen && (
                    <button
                      type="button"
                      onClick={() => onNavigate(task.actionScreen!)}
                      aria-label={task.title}
                      className="w-10 h-10 rounded-xl bg-[#F4F5F0] hover:bg-[#E4EFE8] text-[#1B5E3A] flex items-center justify-center transition-colors"
                    >
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Voice, Planning & Offline Library Grid */}
      <section aria-labelledby="extra-tools-heading" className="space-y-3.5">
        <h2
          id="extra-tools-heading"
          className="text-lg sm:text-xl font-extrabold text-[#111C15]"
        >
          {t.home.extraToolsHeading}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {extraTools.map((tool) => {
            const Icon = tool.Icon;
            return (
              <button
                key={tool.screen}
                type="button"
                onClick={() => onNavigate(tool.screen)}
                className="kd-card-interactive rounded-3xl p-4 sm:p-5 text-start flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`w-12 h-12 rounded-2xl ${tool.iconBg} flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#425449]" aria-hidden="true" />
                </div>

                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#111C15] leading-snug">
                    {tool.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#425449]">
                    {tool.subtitle}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#EAEFEA] text-xs font-extrabold text-[#1B5E3A]">
                  {tool.badge}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Four Realistic Field Tool Cards */}
      <section aria-labelledby="farm-tools-heading" className="space-y-3.5">
        <h2
          id="farm-tools-heading"
          className="text-lg sm:text-xl font-extrabold text-[#111C15]"
        >
          {t.home.toolsHeading}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {featureCards.map((card) => {
            const Icon = card.Icon;
            const imgFailed = failedCardImgs[card.key];
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onNavigate(card.screen)}
                className="group kd-card-interactive rounded-3xl overflow-hidden text-start flex flex-col"
              >
                <div
                  className={`relative aspect-[16/9] sm:aspect-[16/8] w-full bg-gradient-to-br ${card.fallbackGrad} overflow-hidden`}
                >
                  {!imgFailed && (
                    <img
                      src={CARD_IMAGES[card.key]}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedCardImgs((prev) => ({ ...prev, [card.key]: true }))
                      }
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  )}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
                    aria-hidden="true"
                  />

                  <span
                    className={`absolute bottom-3 start-3.5 w-11 h-11 rounded-2xl ${card.accentBg} text-white flex items-center justify-center shadow-md`}
                  >
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>

                  <span className="absolute top-3 end-3 w-9 h-9 rounded-xl bg-white/90 text-[#111C15] flex items-center justify-center shadow-xs group-hover:bg-white transition-colors">
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3 w-full">
                  <div className="space-y-1">
                    <h3 className="text-lg sm:text-xl font-extrabold text-[#111C15] leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#425449] leading-relaxed">
                      {card.subtitle}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#EAEFEA] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#1B5E3A]">{card.status}</span>
                    {card.liveInfo && (
                      <span className="font-bold text-[#2E4035] tabular-nums">
                        {card.liveInfo}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Disease Reference Quick Access Strip */}
      <section className="kd-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="w-11 h-11 rounded-2xl bg-[#E4EFE8] text-[#1B5E3A] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="space-y-0.5">
            <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
              {t.farm.diseaseRefTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#425449]">
              {t.farm.diseaseRefSubtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("disease_reference")}
          className="min-h-[48px] px-5 rounded-2xl bg-[#EDF5F0] hover:bg-[#DFEDE4] border border-[#C7DEC9] text-[#1B5E3A] font-extrabold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <span>{t.farm.diseaseRefButton}</span>
          {isRtl ? (
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </section>
    </div>
  );
}
