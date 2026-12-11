import crypto from "crypto";

export interface StoredPestReport {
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

const VALID_CROPS = new Set<string>([
  "wheat",
  "cotton",
  "rice",
  "sugarcane",
  "maize",
  "mango",
  "potato",
  "tomato",
  "onion",
  "chilli",
]);

const DISTRICT_COORDS = new Map<
  string,
  { name: string; lat: number; lon: number }
>([
  ["multan", { name: "Multan", lat: 30.1575, lon: 71.5249 }],
  ["bahawalpur", { name: "Bahawalpur", lat: 29.3956, lon: 71.6836 }],
  ["faisalabad", { name: "Faisalabad", lat: 31.4504, lon: 73.135 }],
  ["sahiwal", { name: "Sahiwal", lat: 30.6682, lon: 73.1114 }],
  ["sargodha", { name: "Sargodha", lat: 32.0836, lon: 72.6711 }],
  ["gujranwala", { name: "Gujranwala", lat: 32.1877, lon: 74.1945 }],
  ["rahim_yar_khan", { name: "Rahim Yar Khan", lat: 28.4212, lon: 70.2989 }],
  ["okara", { name: "Okara", lat: 30.8081, lon: 73.4458 }],
  ["lahore", { name: "Lahore", lat: 31.5204, lon: 74.3587 }],
  ["sukkur", { name: "Sukkur", lat: 27.7052, lon: 68.8574 }],
  ["larkana", { name: "Larkana", lat: 27.559, lon: 68.212 }],
  ["hyderabad", { name: "Hyderabad", lat: 25.396, lon: 68.3578 }],
  ["mirpurkhas", { name: "Mirpurkhas", lat: 25.5276, lon: 69.0159 }],
  ["shaheed_benazirabad", { name: "Nawabshah", lat: 26.2442, lon: 68.41 }],
  ["peshawar", { name: "Peshawar", lat: 34.0151, lon: 71.5249 }],
  ["mardan", { name: "Mardan", lat: 34.1986, lon: 72.0404 }],
  ["swat", { name: "Swat", lat: 35.2227, lon: 72.4258 }],
  ["charsadda", { name: "Charsadda", lat: 34.1453, lon: 71.7308 }],
  ["di_khan", { name: "D.I. Khan", lat: 31.8326, lon: 70.9024 }],
  ["swabi", { name: "Swabi", lat: 34.1202, lon: 72.4698 }],
  ["quetta", { name: "Quetta", lat: 30.1798, lon: 66.975 }],
  ["nasirabad", { name: "Nasirabad", lat: 28.5753, lon: 68.1818 }],
  ["jaffarabad", { name: "Jaffarabad", lat: 28.431, lon: 68.1419 }],
  ["gilgit", { name: "Gilgit", lat: 35.9208, lon: 74.3144 }],
  ["muzaffarabad", { name: "Muzaffarabad", lat: 34.37, lon: 73.4711 }],
]);

// Privacy safeguard: coerce any user-submitted location to an approximate ~5 km area.
// Exact coordinates are NEVER stored or returned.
function obfuscateLocation(
  baseLat: number,
  baseLon: number
): { approxLat: number; approxLon: number } {
  const coarseLat = Math.round(baseLat * 20) / 20; // ~5.5 km grid
  const coarseLon = Math.round(baseLon * 20) / 20;
  const signLat = Math.random() < 0.5 ? -1 : 1;
  const signLon = Math.random() < 0.5 ? -1 : 1;
  const jitterLat = signLat * (0.02 + Math.random() * 0.025);
  const jitterLon = signLon * (0.02 + Math.random() * 0.025);
  return {
    approxLat: Number((coarseLat + jitterLat).toFixed(2)),
    approxLon: Number((coarseLon + jitterLon).toFixed(2)),
  };
}

const pestReports: StoredPestReport[] = [
  {
    id: "demo-pest-1",
    cropId: "cotton",
    districtId: "multan",
    districtName: "Multan",
    approxLat: 30.18,
    approxLon: 71.49,
    description:
      "Whiteflies and sticky honeydew spotted on the underside of young cotton leaves in northern fields.",
    photoDataUrl: "/src/assets/images/sample_cotton_healthy_1796920672345.jpg",
    status: "verified",
    isDemo: true,
    createdAt: Date.now() - 18 * 3600 * 1000,
  },
  {
    id: "demo-pest-2",
    cropId: "wheat",
    districtId: "lahore",
    districtName: "Lahore",
    approxLat: 31.56,
    approxLon: 74.32,
    description:
      "Aphid clusters seen along wheat earheads and upper leaves near irrigation channels.",
    photoDataUrl: "/src/assets/images/sample_wheat_rust_1796920672100.jpg",
    status: "unverified",
    isDemo: true,
    createdAt: Date.now() - 6 * 3600 * 1000,
  },
  {
    id: "demo-pest-3",
    cropId: "maize",
    districtId: "mardan",
    districtName: "Mardan",
    approxLat: 34.23,
    approxLon: 72.07,
    description:
      "Fall armyworm feeding marks and frass noticed inside young maize plant whorls.",
    photoDataUrl: "/src/assets/images/sample_wheat_rust_1796920672100.jpg",
    status: "verified",
    isDemo: true,
    createdAt: Date.now() - 36 * 3600 * 1000,
  },
];

export function listPestReports(): StoredPestReport[] {
  return [...pestReports].sort((a, b) => b.createdAt - a.createdAt);
}

export interface PestReportValidationResult {
  ok: boolean;
  error?: string;
  reportInput?: Omit<
    StoredPestReport,
    "id" | "status" | "isDemo" | "createdAt"
  >;
}

export function validatePestReportInput(raw: {
  cropId?: unknown;
  districtId?: unknown;
  description?: unknown;
  photoDataUrl?: unknown;
  lat?: unknown;
  lon?: unknown;
}): PestReportValidationResult {
  const cropId = String(raw.cropId ?? "").trim().toLowerCase();
  if (!VALID_CROPS.has(cropId)) {
    return { ok: false, error: "Please select a valid crop." };
  }

  const districtId = String(raw.districtId ?? "").trim().toLowerCase();
  const district = DISTRICT_COORDS.get(districtId);
  if (!district) {
    return { ok: false, error: "Please select a valid district." };
  }

  const cleanDesc = String(raw.description ?? "")
    .replace(/[<>]/g, "")
    .trim();
  if (cleanDesc.length < 5 || cleanDesc.length > 300) {
    return {
      ok: false,
      error: "Description must be between 5 and 300 characters.",
    };
  }

  const photoDataUrl = String(raw.photoDataUrl ?? "").trim();
  const isDataImage = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(
    photoDataUrl
  );
  if (!isDataImage) {
    return {
      ok: false,
      error: "Please attach a valid JPEG, PNG, or WebP photo.",
    };
  }
  if (photoDataUrl.length > 2_500_000) {
    return {
      ok: false,
      error: "Photo is too large. Please use a smaller photo.",
    };
  }

  let baseLat = district.lat;
  let baseLon = district.lon;
  if (raw.lat !== undefined && raw.lon !== undefined && raw.lat !== null && raw.lon !== null) {
    const numLat = Number(raw.lat);
    const numLon = Number(raw.lon);
    if (
      Number.isFinite(numLat) &&
      Number.isFinite(numLon) &&
      numLat >= 23.5 &&
      numLat <= 37.5 &&
      numLon >= 60.5 &&
      numLon <= 77.8
    ) {
      baseLat = numLat;
      baseLon = numLon;
    }
  }

  const { approxLat, approxLon } = obfuscateLocation(baseLat, baseLon);

  return {
    ok: true,
    reportInput: {
      cropId,
      districtId,
      districtName: district.name,
      approxLat,
      approxLon,
      description: cleanDesc,
      photoDataUrl,
    },
  };
}

export function addPestReport(
  input: Omit<StoredPestReport, "id" | "status" | "isDemo" | "createdAt">
): StoredPestReport {
  const report: StoredPestReport = {
    ...input,
    id: `pest-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
    status: "unverified",
    isDemo: false,
    createdAt: Date.now(),
  };
  pestReports.unshift(report);
  if (pestReports.length > 100) {
    pestReports.length = 100;
  }
  return report;
}

export function approvePestReport(id: string): StoredPestReport | null {
  const found = pestReports.find((r) => r.id === id);
  if (!found) return null;
  found.status = "verified";
  return found;
}

export function deletePestReport(id: string): boolean {
  const idx = pestReports.findIndex((r) => r.id === id);
  if (idx === -1) return false;
  pestReports.splice(idx, 1);
  return true;
}
