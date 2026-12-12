import {
  CROP_FERTILIZER_SPECS,
  calculateFertilizerPlan,
  getCropCalendar,
} from "../data/agronomyData";
import { MAIN_CROPS, PAKISTAN_DISTRICTS } from "../data/pakistanData";
import type {
  CurrentWeatherData,
  DiseaseReferenceEntry,
  FarmerProfile,
  MarketRate,
  PestAlertReport,
  SavedScan,
  WaterPlannerData,
} from "../types/kisan";
import {
  getCachedWeatherSummary,
  getSavedFertilizerPlans,
  getTodayTaskCompletionMap,
} from "./offlineStore";

function safeReadLocalJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export interface AssistantAppContext {
  todayDate: string;
  farmProfile: {
    districtId: string;
    districtName: string;
    province: string;
    lat: number;
    lon: number;
    cultivatedAreaAcres: number;
    primarySowingDate?: string;
    activeCrops: Array<{ id: string; name: string }>;
    currentGrowthStage: string;
    nextIrrigationDate?: string;
  };
  weatherNow: CurrentWeatherData | null;
  waterPlan: {
    cropId: string;
    soilType: string;
    sowingDate: string;
    growthStage: string;
    days: Array<{
      date: string;
      tempMax: number;
      tempMin: number;
      rainMm: number;
      rainProb: number;
      irrigate: boolean;
      reasonKey: string;
    }>;
  } | null;
  todayTasks: Array<{
    id: string;
    title: string;
    status: "pending" | "done";
  }>;
  fertilizerRecommendations: Array<{
    cropId: string;
    cropName: string;
    perAcreBags: { dap: number; urea: number; sop: number };
    forFarmAreaBags: { dap: number; urea: number; sop: number };
    splitsSummary: string;
  }>;
  savedFertilizerPlans: Array<{
    cropId: string;
    areaAcres: number;
    dapBags: number;
    ureaBags: number;
    sopBags: number;
  }>;
  cropCalendars: Array<{
    cropId: string;
    cropName: string;
    season: string;
    durationDays: number;
    recommendedSowingWindow: string;
    stages: Array<{ stage: string; windowDays: string; action: string }>;
  }>;
  cachedMarketRates: Array<{
    cropId: string;
    cropName: string;
    city: string;
    pricePer40Kg: number;
    minPrice: number;
    maxPrice: number;
    date: string;
    source: string;
  }>;
  cachedPestAlerts: Array<{
    cropId: string;
    districtName: string;
    status: string;
    description: string;
  }>;
  recentLeafScans: Array<{
    cropName: string;
    diseaseName: string;
    isHealthy: boolean;
    severity: string;
    summary: string;
  }>;
  cachedDiseaseReference: Array<{
    cropId: string;
    diseaseName: string;
    symptoms: string;
    guidance: string;
    status: string;
  }>;
}

export function buildAppContextForAssistant(
  profile: FarmerProfile
): AssistantAppContext {
  const todayDate = new Date().toISOString().slice(0, 10);

  const byId = PAKISTAN_DISTRICTS.find((d) => d.id === profile.districtId);
  const customClean = profile.customDistrict?.trim() || "";
  const byCustom = customClean
    ? PAKISTAN_DISTRICTS.find(
        (d) =>
          d.names.en.toLowerCase() === customClean.toLowerCase() ||
          d.names.ur === customClean ||
          d.names.ps === customClean
      )
    : undefined;
  const districtObj = byId || byCustom || PAKISTAN_DISTRICTS[0];
  const districtName = customClean || districtObj.names.en;
  const areaAcres = profile.cultivatedAreaAcres ?? 2;

  const weatherNow = getCachedWeatherSummary(profile.districtId);
  const waterCache = safeReadLocalJson<WaterPlannerData>(
    "kisan_dost_water_last_v1"
  );

  const primaryCropId = profile.crops[0] || "wheat";
  const secondaryCropId = profile.crops[1] || primaryCropId;

  let currentGrowthStage = waterCache?.growthStage || "vegetative";
  if (!waterCache?.growthStage && profile.primarySowingDate) {
    const sownMs = Date.parse(`${profile.primarySowingDate}T00:00:00Z`);
    if (Number.isFinite(sownMs)) {
      const cal = getCropCalendar(primaryCropId);
      const ratio =
        Math.max(0, (Date.now() - sownMs) / 86400000) / cal.durationDays;
      if (ratio < 0.2) currentGrowthStage = "early";
      else if (ratio < 0.5) currentGrowthStage = "vegetative";
      else if (ratio < 0.82) currentGrowthStage = "flowering";
      else currentGrowthStage = "maturity";
    }
  }

  const nextIrrigationDay = waterCache?.days?.find((d) => d.irrigate);

  const taskDoneMap = getTodayTaskCompletionMap();
  const todayTasks: AssistantAppContext["todayTasks"] = [
    {
      id: "task_irrigation",
      title: `Check ${primaryCropId} irrigation`,
      status: taskDoneMap.task_irrigation ? "done" : "pending",
    },
    {
      id: "task_inspect",
      title: `Inspect ${secondaryCropId} leaves for pests`,
      status: taskDoneMap.task_inspect ? "done" : "pending",
    },
    {
      id: "task_schedule",
      title: "Review crop calendar and farm schedule",
      status: taskDoneMap.task_schedule ? "done" : "pending",
    },
  ];

  // Include agronomic fertilizer recommendations for all 10 crops
  const fertilizerRecommendations = MAIN_CROPS.map((crop) => {
    const perAcre = calculateFertilizerPlan({
      cropId: crop.id,
      areaAcres: 1,
      soilN: "unknown",
      soilP: "unknown",
      soilK: "unknown",
    });
    const forArea = calculateFertilizerPlan({
      cropId: crop.id,
      areaAcres,
      soilN: "unknown",
      soilP: "unknown",
      soilK: "unknown",
    });
    const spec = CROP_FERTILIZER_SPECS[crop.id] ?? CROP_FERTILIZER_SPECS.wheat;
    const splitsSummary = spec.splits
      .map(
        (s) =>
          `${s.stage.en} (${s.timing.en}): DAP ${(forArea.dapBags * s.pShare).toFixed(1)}, Urea ${(forArea.ureaBags * s.nShare).toFixed(1)}, SOP ${(forArea.sopBags * s.kShare).toFixed(1)} bags`
      )
      .join("; ");
    return {
      cropId: crop.id,
      cropName: crop.names.en,
      perAcreBags: {
        dap: perAcre.dapBags,
        urea: perAcre.ureaBags,
        sop: perAcre.sopBags,
      },
      forFarmAreaBags: {
        dap: forArea.dapBags,
        urea: forArea.ureaBags,
        sop: forArea.sopBags,
      },
      splitsSummary,
    };
  });

  const savedFertilizerPlans = getSavedFertilizerPlans()
    .slice(0, 5)
    .map((p) => ({
      cropId: p.cropId,
      areaAcres: p.areaAcres,
      dapBags: p.dapBags,
      ureaBags: p.ureaBags,
      sopBags: p.sopBags,
    }));

  const coolIds = new Set([
    "swat",
    "chitral",
    "upper_dir",
    "lower_dir",
    "shangla",
    "buner",
    "abbottabad",
    "mansehra",
    "battagram",
    "murree",
    "quetta",
    "ziarat",
    "kalat",
    "mastung",
    "pishin",
    "gilgit",
    "skardu",
    "hunza",
    "muzaffarabad",
  ]);
  const warmIds = new Set([
    "multan",
    "bahawalpur",
    "bahawalnagar",
    "rahim_yar_khan",
    "dera_ghazi_khan",
    "muzaffargarh",
    "vehari",
    "khanewal",
    "sukkur",
    "larkana",
    "hyderabad",
    "mirpurkhas",
    "shaheed_benazirabad",
    "nasirabad",
    "jaffarabad",
    "di_khan",
  ]);

  const cropCalendars = MAIN_CROPS.map((crop) => {
    const cal = getCropCalendar(crop.id);
    const windowStr = coolIds.has(districtObj.id)
      ? cal.recommendedSowingWindow.coolHighlands.en
      : warmIds.has(districtObj.id) || districtObj.province === "sindh"
        ? cal.recommendedSowingWindow.warmPlains.en
        : cal.recommendedSowingWindow.centralPunjabKp.en;
    return {
      cropId: crop.id,
      cropName: crop.names.en,
      season: cal.seasonLabel.en,
      durationDays: cal.durationDays,
      recommendedSowingWindow: windowStr,
      stages: cal.stages.map((s) => ({
        stage: s.title.en,
        windowDays: s.windowDays,
        action: s.action.en,
      })),
    };
  });

  const pricesCache = safeReadLocalJson<{ rates?: MarketRate[] }>(
    "kisan_dost_prices_last_v2"
  );
  const cachedMarketRates = Array.isArray(pricesCache?.rates)
    ? pricesCache.rates.slice(0, 80).map((r) => ({
        cropId: r.cropId,
        cropName: r.cropName || r.cropId,
        city: r.city || r.mandiName,
        pricePer40Kg:
          typeof r.pricePer40Kg === "number"
            ? r.pricePer40Kg
            : Math.round((r.minPrice + r.maxPrice) / 2),
        minPrice: r.minPrice,
        maxPrice: r.maxPrice,
        date: r.date,
        source: r.source,
      }))
    : [];

  const pestsCache = safeReadLocalJson<{ reports?: PestAlertReport[] }>(
    "kisan_dost_pests_last_v1"
  );
  const cachedPestAlerts = Array.isArray(pestsCache?.reports)
    ? pestsCache.reports.slice(0, 12).map((p) => ({
        cropId: p.cropId,
        districtName: p.districtName,
        status: p.status,
        description: p.description.slice(0, 160),
      }))
    : [];

  const scansCache = safeReadLocalJson<SavedScan[]>("kisan_dost_scans_v1");
  const recentLeafScans = Array.isArray(scansCache)
    ? scansCache.slice(0, 5).map((s) => ({
        cropName: s.result.cropName,
        diseaseName: s.result.diseaseName,
        isHealthy: s.result.isHealthy,
        severity: s.result.severity,
        summary: s.result.summary.slice(0, 160),
      }))
    : [];

  const diseaseCache = safeReadLocalJson<{ entries?: DiseaseReferenceEntry[] }>(
    "kisan_dost_disease_ref_v1"
  );
  const cachedDiseaseReference = Array.isArray(diseaseCache?.entries)
    ? diseaseCache.entries.slice(0, 15).map((e) => ({
        cropId: e.cropId,
        diseaseName: e.diseaseName,
        symptoms: e.symptoms.slice(0, 140),
        guidance: e.guidance.slice(0, 140),
        status: e.status,
      }))
    : [];

  return {
    todayDate,
    farmProfile: {
      districtId: districtObj.id,
      districtName,
      province: districtObj.province,
      lat: districtObj.lat,
      lon: districtObj.lon,
      cultivatedAreaAcres: areaAcres,
      primarySowingDate: profile.primarySowingDate,
      activeCrops: profile.crops.map((id) => ({
        id,
        name: MAIN_CROPS.find((c) => c.id === id)?.names.en || id,
      })),
      currentGrowthStage,
      nextIrrigationDate: nextIrrigationDay?.date,
    },
    weatherNow,
    waterPlan: waterCache
      ? {
          cropId: waterCache.cropId,
          soilType: waterCache.soilType,
          sowingDate: waterCache.sowingDate,
          growthStage: waterCache.growthStage,
          days: (waterCache.days || []).slice(0, 7).map((d) => ({
            date: d.date,
            tempMax: d.tempMax,
            tempMin: d.tempMin,
            rainMm: d.rainMm,
            rainProb: d.rainProb,
            irrigate: d.irrigate,
            reasonKey: d.reasonKey,
          })),
        }
      : null,
    todayTasks,
    fertilizerRecommendations,
    savedFertilizerPlans,
    cropCalendars,
    cachedMarketRates,
    cachedPestAlerts,
    recentLeafScans,
    cachedDiseaseReference,
  };
}
