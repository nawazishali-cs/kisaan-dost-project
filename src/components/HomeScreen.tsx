import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Droplets,
  MapPin,
  ScanLine,
  ShieldAlert,
  Sprout,
  TrendingUp,
} from "lucide-react";
import { MAIN_CROPS, PAKISTAN_DISTRICTS } from "../data/pakistanData";
import type {
  FarmerProfile,
  FeatureKey,
  MarketRate,
  PestAlertReport,
  SavedScan,
  ScreenId,
  WaterPlannerData,
} from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";

interface HomeScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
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

export function HomeScreen({ profile, t, onNavigate }: HomeScreenProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCardImgs, setFailedCardImgs] = useState<Record<string, boolean>>({});

  const lang = profile.language;
  const isRtl = lang === "ur" || lang === "ps";

  const districtLabel = (() => {
    if (profile.customDistrict?.trim()) return profile.customDistrict.trim();
    const match = PAKISTAN_DISTRICTS.find((d) => d.id === profile.districtId);
    return match ? match.names[lang] : "";
  })();

  const cropLabels = profile.crops
    .map((id) => MAIN_CROPS.find((c) => c.id === id)?.names[lang])
    .filter((v): v is string => Boolean(v));

  const liveMeta = useMemo(() => {
    const scans = readLocalJson<SavedScan[]>("kisan_dost_scans_v1");
    const water = readLocalJson<WaterPlannerData>("kisan_dost_water_last_v1");
    const prices = readLocalJson<{ rates?: MarketRate[] }>("kisan_dost_prices_last_v1");
    const pests = readLocalJson<{ reports?: PestAlertReport[] }>("kisan_dost_pests_last_v1");

    const scanMeta =
      Array.isArray(scans) && scans.length > 0
        ? `${scans.length} ${scans[0].result?.cropName || ""}`.trim()
        : null;

    const waterDays =
      water && Array.isArray(water.days)
        ? water.days.filter((d) => d.irrigate).length
        : null;
    const waterMeta =
      waterDays !== null ? `${waterDays} / 7 ${t.water.irrigateBadge}` : null;

    const primaryCrop = profile.crops[0] || "wheat";
    const matchingRate =
      prices && Array.isArray(prices.rates)
        ? prices.rates.find((r) => r.cropId === primaryCrop) || prices.rates[0]
        : null;
    const priceMeta = matchingRate
      ? `${t.market.pkrUnit} ${matchingRate.minPrice.toLocaleString()}–${matchingRate.maxPrice.toLocaleString()}`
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
  }, [profile.crops, t.market.pkrUnit, t.pest.reportsListTitle, t.water.irrigateBadge]);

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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-6">
      {/* Farmer Context Strip (unboxed clean metadata) */}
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
          className="min-h-[40px] px-3.5 rounded-xl text-sm font-bold text-[#1B5E3A] hover:bg-[#E4EFE8] transition-colors whitespace-nowrap shrink-0"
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
          className="absolute inset-0 bg-gradient-to-t from-[#0A1E13]/92 via-[#0F2C1B]/72 to-[#0F2C1B]/30"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-5 sm:p-7 md:p-8 flex flex-col md:flex-row md:items-end md:justify-between gap-5">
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

          <button
            type="button"
            onClick={() => onNavigate("crop_doctor")}
            className="min-h-[54px] px-6 py-3.5 rounded-2xl bg-white text-[#111C15] hover:bg-[#EDF5F0] font-extrabold text-base flex items-center justify-center gap-2.5 shadow-md transition-transform active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <ScanLine className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
            <span>{t.home.openDoctorBtn}</span>
          </button>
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
                {/* Photographic Thumbnail Strip */}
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

                {/* Card Copy & Live Unboxed Metadata */}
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
          className="min-h-[46px] px-5 rounded-2xl bg-[#EDF5F0] hover:bg-[#DFEDE4] border border-[#C7DEC9] text-[#1B5E3A] font-extrabold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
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
