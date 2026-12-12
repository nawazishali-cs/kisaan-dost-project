export type Language = "en" | "ur" | "ps";
export type VoiceDialect = "en" | "ur" | "pa" | "ps";

export type ScreenId =
  | "home"
  | "crop_doctor"
  | "water_planner"
  | "market_prices"
  | "pest_alerts"
  | "disease_reference"
  | "voice_assistant"
  | "crop_calendar"
  | "fertilizer_calculator"
  | "offline_library"
  | "farm";

export type SoilType = "sandy" | "loamy" | "clay";
export type SoilNutrientLevel = "low" | "medium" | "high" | "unknown";

export interface WaterPlanDay {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  rainMm: number;
  rainProb: number;
  et0Mm: number;
  cropNeedMm: number;
  irrigate: boolean;
  reasonKey:
    | "rain_expected"
    | "heavy_rain"
    | "high_evap_dry"
    | "soil_moisture_ok"
    | "sandy_dry"
    | "clay_holds"
    | "harvest_stage";
}

export interface WaterPlannerData {
  districtId: string;
  districtName: string;
  cropId: string;
  soilType: SoilType;
  sowingDate: string;
  fetchedAt: number;
  growthStage: "early" | "vegetative" | "flowering" | "maturity";
  days: WaterPlanDay[];
}

export interface CurrentWeatherData {
  districtId: string;
  districtName: string;
  temperatureC: number;
  weatherCode: number;
  rainProb: number;
  humidityPct: number;
  windSpeedKmh: number;
  fetchedAt: number;
}

export type FeatureKey =
  | "crop_doctor"
  | "water_planner"
  | "market_prices"
  | "pest_alerts";

export interface FarmerProfile {
  language: Language;
  districtId: string;
  customDistrict?: string;
  crops: string[];
  onboardingDone: boolean;
  cultivatedAreaAcres?: number;
  primarySowingDate?: string;
}

export interface DailyTaskItem {
  id: string;
  title: string;
  description: string;
  status: "pending" | "done";
  actionScreen?: ScreenId;
  priority?: "normal" | "warning";
}

export interface SavedAdviceEntry {
  id: string;
  source: "voice_assistant" | "crop_doctor";
  dialect: VoiceDialect;
  question: string;
  answer: string;
  cropId?: string;
  createdAt: number;
}

export interface SavedFertilizerPlan {
  id: string;
  cropId: string;
  areaAcres: number;
  areaUnit: "acre" | "kanal";
  soilN: SoilNutrientLevel;
  soilP: SoilNutrientLevel;
  soilK: SoilNutrientLevel;
  dapBags: number;
  ureaBags: number;
  sopBags: number;
  totalNitrogenKg: number;
  totalPhosphorusKg: number;
  totalPotashKg: number;
  createdAt: number;
}

export type DiagnosisStatus = "ok" | "blurry" | "not_plant" | "low_confidence";
export type ConfidenceLevel = "High" | "Medium" | "Low";
export type SeverityLevel = "None" | "Mild" | "Moderate" | "Severe";

export interface DiagnosisResult {
  status: DiagnosisStatus;
  qualityReason: string;
  cropName: string;
  diseaseName: string;
  isHealthy: boolean;
  confidence: ConfidenceLevel;
  severity: SeverityLevel;
  summary: string;
  treatmentSteps: string[];
  preventionSteps: string[];
  pesticideSafetyNote: string;
  canonicalCropId?: string;
  canonicalDiseaseEnglish?: string;
  referenceMatch?: DiseaseReferenceMatch;
}

export interface FollowUpMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: number;
}

export interface SavedScan {
  id: string;
  createdAt: number;
  imageDataUrl: string;
  language: Language;
  result: DiagnosisResult;
}

export interface DistrictOption {
  id: string;
  province: "punjab" | "sindh" | "kp" | "balochistan" | "north";
  lat: number;
  lon: number;
  names: Record<Language, string>;
}

export interface CropOption {
  id: string;
  names: Record<Language, string>;
}

export interface MandiOption {
  id: string;
  names: Record<Language, string>;
}

export interface MarketRate {
  id: string;
  cropId: string;
  cropName?: string;
  mandiId: string;
  mandiName: string;
  city?: string;
  pricePer40Kg?: number;
  minPrice: number;
  maxPrice: number;
  unit: "40 kg" | "100 kg";
  source: string;
  sourceKey?: "amis" | "mandioye" | "admin";
  date: string; // YYYY-MM-DD
  isDemo: boolean;
  isOutdated?: boolean;
  isCloudDoc?: boolean;
  createdAt: number;
}

export interface PestAlertReport {
  id: string;
  cropId: string;
  districtId: string;
  districtName: string;
  approxLat: number;
  approxLon: number;
  description: string;
  photoDataUrl: string;
  status: "unverified" | "verified";
  isDemo: boolean;
  createdAt: number;
}

export type DiseaseReferenceCropId =
  | "wheat"
  | "maize"
  | "rice"
  | "tomato"
  | "potato";

export interface DiseaseReferenceEntry {
  id: string;
  cropId: DiseaseReferenceCropId;
  diseaseName: string;
  aliases: string;
  symptoms: string;
  guidance: string;
  status: "needs_review" | "confirmed";
  updatedAt: number;
  confirmedAt?: number;
}

export interface DiseaseReferenceMatch {
  matchStatus: "verified" | "needs_review" | "not_in_list";
  matchedEntry?: {
    id: string;
    cropId: DiseaseReferenceCropId;
    diseaseName: string;
    guidance: string;
  };
}
