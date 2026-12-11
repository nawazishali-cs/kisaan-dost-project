export type Language = "en" | "ur" | "ps";

export type ScreenId =
  | "home"
  | "crop_doctor"
  | "water_planner"
  | "market_prices"
  | "pest_alerts"
  | "disease_reference"
  | "farm";

export type SoilType = "sandy" | "loamy" | "clay";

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
  mandiId: string;
  mandiName: string;
  minPrice: number;
  maxPrice: number;
  unit: "40 kg" | "100 kg";
  source: string;
  date: string; // YYYY-MM-DD
  isDemo: boolean;
  isOutdated?: boolean;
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
