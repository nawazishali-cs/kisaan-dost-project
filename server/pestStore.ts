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
  // Punjab
  ["multan", { name: "Multan", lat: 30.1575, lon: 71.5249 }],
  ["bahawalpur", { name: "Bahawalpur", lat: 29.3956, lon: 71.6836 }],
  ["faisalabad", { name: "Faisalabad", lat: 31.4504, lon: 73.135 }],
  ["sahiwal", { name: "Sahiwal", lat: 30.6682, lon: 73.1114 }],
  ["sargodha", { name: "Sargodha", lat: 32.0836, lon: 72.6711 }],
  ["gujranwala", { name: "Gujranwala", lat: 32.1877, lon: 74.1945 }],
  ["rahim_yar_khan", { name: "Rahim Yar Khan", lat: 28.4212, lon: 70.2989 }],
  ["okara", { name: "Okara", lat: 30.8081, lon: 73.4458 }],
  ["lahore", { name: "Lahore", lat: 31.5204, lon: 74.3587 }],
  ["attock", { name: "Attock", lat: 33.766, lon: 72.3609 }],
  ["bahawalnagar", { name: "Bahawalnagar", lat: 29.9987, lon: 73.2536 }],
  ["bhakkar", { name: "Bhakkar", lat: 31.6253, lon: 71.0657 }],
  ["chakwal", { name: "Chakwal", lat: 32.9328, lon: 72.863 }],
  ["chiniot", { name: "Chiniot", lat: 31.72, lon: 72.9789 }],
  ["dera_ghazi_khan", { name: "Dera Ghazi Khan", lat: 30.0489, lon: 70.6455 }],
  ["gujrat", { name: "Gujrat", lat: 32.5731, lon: 74.075 }],
  ["hafizabad", { name: "Hafizabad", lat: 32.0709, lon: 73.688 }],
  ["jhang", { name: "Jhang", lat: 31.2781, lon: 72.3317 }],
  ["jhelum", { name: "Jhelum", lat: 32.9425, lon: 73.7257 }],
  ["kasur", { name: "Kasur", lat: 31.1179, lon: 74.4408 }],
  ["khanewal", { name: "Khanewal", lat: 30.3017, lon: 71.9321 }],
  ["khushab", { name: "Khushab", lat: 32.2967, lon: 72.3525 }],
  ["kot_addu", { name: "Kot Addu", lat: 30.4691, lon: 70.967 }],
  ["layyah", { name: "Layyah", lat: 30.9613, lon: 70.939 }],
  ["lodhran", { name: "Lodhran", lat: 29.5405, lon: 71.6336 }],
  ["mandi_bahauddin", { name: "Mandi Bahauddin", lat: 32.5862, lon: 73.4917 }],
  ["mianwali", { name: "Mianwali", lat: 32.5839, lon: 71.537 }],
  ["murree", { name: "Murree", lat: 33.907, lon: 73.3943 }],
  ["muzaffargarh", { name: "Muzaffargarh", lat: 30.0736, lon: 71.1805 }],
  ["nankana_sahib", { name: "Nankana Sahib", lat: 31.4492, lon: 73.7125 }],
  ["narowal", { name: "Narowal", lat: 32.1014, lon: 74.873 }],
  ["pakpattan", { name: "Pakpattan", lat: 30.3431, lon: 73.3894 }],
  ["rajanpur", { name: "Rajanpur", lat: 29.1041, lon: 70.3297 }],
  ["rawalpindi", { name: "Rawalpindi", lat: 33.5651, lon: 73.0169 }],
  ["sheikhupura", { name: "Sheikhupura", lat: 31.7167, lon: 73.985 }],
  ["sialkot", { name: "Sialkot", lat: 32.4945, lon: 74.5229 }],
  ["talagang", { name: "Talagang", lat: 32.9297, lon: 72.4158 }],
  ["taunsa", { name: "Taunsa", lat: 30.7036, lon: 70.6505 }],
  ["toba_tek_singh", { name: "Toba Tek Singh", lat: 30.971, lon: 72.4827 }],
  ["vehari", { name: "Vehari", lat: 30.0452, lon: 72.3489 }],
  ["wazirabad", { name: "Wazirabad", lat: 32.4432, lon: 74.12 }],
  // Sindh
  ["sukkur", { name: "Sukkur", lat: 27.7052, lon: 68.8574 }],
  ["larkana", { name: "Larkana", lat: 27.559, lon: 68.212 }],
  ["hyderabad", { name: "Hyderabad", lat: 25.396, lon: 68.3578 }],
  ["mirpurkhas", { name: "Mirpurkhas", lat: 25.5276, lon: 69.0159 }],
  ["shaheed_benazirabad", { name: "Nawabshah (SBA)", lat: 26.2442, lon: 68.41 }],
  ["badin", { name: "Badin", lat: 24.6559, lon: 68.8383 }],
  ["dadu", { name: "Dadu", lat: 26.7319, lon: 67.775 }],
  ["ghotki", { name: "Ghotki", lat: 28.006, lon: 69.3161 }],
  ["jacobabad", { name: "Jacobabad", lat: 28.2819, lon: 68.4376 }],
  ["jamshoro", { name: "Jamshoro", lat: 25.4361, lon: 68.2802 }],
  ["kamber_shahdadkot", { name: "Kamber Shahdadkot", lat: 27.5875, lon: 68.0006 }],
  ["karachi", { name: "Karachi", lat: 24.8607, lon: 67.0011 }],
  ["kashmore", { name: "Kashmore", lat: 28.4326, lon: 69.5836 }],
  ["khairpur", { name: "Khairpur", lat: 27.5295, lon: 68.7592 }],
  ["matiari", { name: "Matiari", lat: 25.5971, lon: 68.4467 }],
  ["naushahro_feroze", { name: "Naushahro Feroze", lat: 26.8401, lon: 68.1227 }],
  ["sanghar", { name: "Sanghar", lat: 26.0466, lon: 68.9481 }],
  ["shikarpur", { name: "Shikarpur", lat: 27.9556, lon: 68.6382 }],
  ["sujawal", { name: "Sujawal", lat: 24.6064, lon: 68.0719 }],
  ["tando_allahyar", { name: "Tando Allahyar", lat: 25.4605, lon: 68.7174 }],
  ["tando_muhammad_khan", { name: "Tando Muhammad Khan", lat: 25.1239, lon: 68.5367 }],
  ["tharparkar", { name: "Tharparkar (Mithi)", lat: 24.7417, lon: 69.796 }],
  ["thatta", { name: "Thatta", lat: 24.7475, lon: 67.9235 }],
  ["umerkot", { name: "Umerkot", lat: 25.3616, lon: 69.7362 }],
  // KP
  ["peshawar", { name: "Peshawar", lat: 34.0151, lon: 71.5249 }],
  ["mardan", { name: "Mardan", lat: 34.1986, lon: 72.0404 }],
  ["swat", { name: "Swat", lat: 35.2227, lon: 72.4258 }],
  ["charsadda", { name: "Charsadda", lat: 34.1453, lon: 71.7308 }],
  ["di_khan", { name: "D.I. Khan", lat: 31.8326, lon: 70.9024 }],
  ["swabi", { name: "Swabi", lat: 34.1202, lon: 72.4698 }],
  ["abbottabad", { name: "Abbottabad", lat: 34.1688, lon: 73.2215 }],
  ["bajaur", { name: "Bajaur", lat: 34.7865, lon: 71.5249 }],
  ["bannu", { name: "Bannu", lat: 32.9889, lon: 70.6056 }],
  ["battagram", { name: "Battagram", lat: 34.6796, lon: 73.0263 }],
  ["buner", { name: "Buner", lat: 34.3943, lon: 72.6151 }],
  ["chitral", { name: "Chitral", lat: 35.8518, lon: 71.7864 }],
  ["hangu", { name: "Hangu", lat: 33.532, lon: 71.0595 }],
  ["haripur", { name: "Haripur", lat: 33.9946, lon: 72.9341 }],
  ["karak", { name: "Karak", lat: 33.1163, lon: 71.0935 }],
  ["khyber", { name: "Khyber", lat: 34.0259, lon: 71.1455 }],
  ["kohat", { name: "Kohat", lat: 33.5889, lon: 71.4429 }],
  ["kurram", { name: "Kurram", lat: 33.8979, lon: 70.1008 }],
  ["lakki_marwat", { name: "Lakki Marwat", lat: 32.6079, lon: 70.9114 }],
  ["lower_dir", { name: "Lower Dir", lat: 34.8442, lon: 71.8414 }],
  ["malakand", { name: "Malakand", lat: 34.5656, lon: 71.9304 }],
  ["mansehra", { name: "Mansehra", lat: 34.3313, lon: 73.198 }],
  ["nowshera", { name: "Nowshera", lat: 34.0158, lon: 71.9747 }],
  ["shangla", { name: "Shangla", lat: 34.8872, lon: 72.757 }],
  ["tank", { name: "Tank", lat: 32.217, lon: 70.3831 }],
  ["upper_dir", { name: "Upper Dir", lat: 35.2074, lon: 71.8768 }],
  // Balochistan
  ["quetta", { name: "Quetta", lat: 30.1798, lon: 66.975 }],
  ["nasirabad", { name: "Nasirabad", lat: 28.5753, lon: 68.1818 }],
  ["jaffarabad", { name: "Jaffarabad", lat: 28.431, lon: 68.1419 }],
  ["jhal_magsi", { name: "Jhal Magsi", lat: 28.55, lon: 67.4833 }],
  ["kalat", { name: "Kalat", lat: 29.0266, lon: 66.5936 }],
  ["khuzdar", { name: "Khuzdar", lat: 27.8, lon: 66.6167 }],
  ["killa_abdullah", { name: "Killa Abdullah", lat: 30.728, lon: 66.6611 }],
  ["lasbela", { name: "Lasbela", lat: 25.87, lon: 66.6219 }],
  ["loralai", { name: "Loralai", lat: 30.3705, lon: 68.5979 }],
  ["mastung", { name: "Mastung", lat: 29.7997, lon: 66.8455 }],
  ["panjgur", { name: "Panjgur", lat: 26.9719, lon: 64.0946 }],
  ["pishin", { name: "Pishin", lat: 30.5803, lon: 66.9961 }],
  ["sibi", { name: "Sibi", lat: 29.543, lon: 67.8773 }],
  ["sohbatpur", { name: "Sohbatpur", lat: 28.52, lon: 68.543 }],
  ["turbat", { name: "Turbat (Kech)", lat: 26.0023, lon: 63.044 }],
  ["zhob", { name: "Zhob", lat: 31.3417, lon: 69.4486 }],
  ["ziarat", { name: "Ziarat", lat: 30.3824, lon: 67.7256 }],
  // Islamabad, AJK & GB
  ["islamabad", { name: "Islamabad", lat: 33.6844, lon: 73.0479 }],
  ["muzaffarabad", { name: "Muzaffarabad", lat: 34.37, lon: 73.4711 }],
  ["mirpur_ajk", { name: "Mirpur (AJK)", lat: 33.1484, lon: 73.7518 }],
  ["kotli", { name: "Kotli", lat: 33.5184, lon: 73.9022 }],
  ["bagh", { name: "Bagh", lat: 33.9803, lon: 73.7747 }],
  ["rawalakot", { name: "Rawalakot (Poonch)", lat: 33.8578, lon: 73.7604 }],
  ["gilgit", { name: "Gilgit", lat: 35.9208, lon: 74.3144 }],
  ["skardu", { name: "Skardu", lat: 35.2971, lon: 75.6333 }],
  ["hunza", { name: "Hunza", lat: 36.3167, lon: 74.65 }],
  ["diamer", { name: "Diamer (Chilas)", lat: 35.42, lon: 74.1 }],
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
