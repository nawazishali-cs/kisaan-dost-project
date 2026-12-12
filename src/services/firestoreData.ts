import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { PAKISTAN_DISTRICTS } from "../data/pakistanData";
import type {
  DiseaseReferenceCropId,
  DiseaseReferenceEntry,
  DiseaseReferenceMatch,
  FarmerProfile,
  MarketRate,
  PestAlertReport,
} from "../types/kisan";

const ALL_MARKET_CROPS = [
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
] as const;

const DISEASE_REF_CROPS: DiseaseReferenceCropId[] = [
  "wheat",
  "maize",
  "rice",
  "tomato",
  "potato",
];

function daysAgoDate(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
}

export function isRateOutdated(dateStr: string): boolean {
  const ms = Date.parse(`${dateStr}T00:00:00Z`);
  if (!Number.isFinite(ms)) return true;
  const ageDays = (Date.now() - ms) / 86400000;
  return ageDays > 7;
}

function toMillis(ts: unknown, fallback = Date.now()): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === "number" && Number.isFinite(ts)) return ts;
  return fallback;
}

function cleanText(val: unknown, maxLen: number): string {
  return String(val ?? "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

function safeIdSlug(raw: string, fallback = "item"): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  return slug.length >= 2 ? slug : fallback;
}

// ---- Fallback Starter Data (shown as Demo data / Needs review without auto-writing on mount) ----
export function getDemoMarketRates(): MarketRate[] {
  const now = Date.now();
  return [
    { id: "demo_w_1", cropId: "wheat", mandiId: "lahore", mandiName: "Lahore", minPrice: 4450, maxPrice: 4720, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, isOutdated: false, createdAt: now - 100000 },
    { id: "demo_w_2", cropId: "wheat", mandiId: "multan", mandiName: "Multan", minPrice: 4280, maxPrice: 4520, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, isOutdated: false, createdAt: now - 110000 },
    { id: "demo_w_3", cropId: "wheat", mandiId: "faisalabad", mandiName: "Faisalabad", minPrice: 4320, maxPrice: 4580, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(2), isDemo: true, isOutdated: false, createdAt: now - 120000 },
    { id: "demo_w_4", cropId: "wheat", mandiId: "multan", mandiName: "Multan", minPrice: 4180, maxPrice: 4410, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(9), isDemo: true, isOutdated: true, createdAt: now - 130000 },
    { id: "demo_p_1", cropId: "potato", mandiId: "okara", mandiName: "Okara", minPrice: 2100, maxPrice: 2650, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, isOutdated: false, createdAt: now - 200000 },
    { id: "demo_p_2", cropId: "potato", mandiId: "lahore", mandiName: "Lahore", minPrice: 2450, maxPrice: 3100, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(1), isDemo: true, isOutdated: false, createdAt: now - 210000 },
    { id: "demo_t_1", cropId: "tomato", mandiId: "lahore", mandiName: "Lahore", minPrice: 2800, maxPrice: 3800, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, isOutdated: false, createdAt: now - 300000 },
    { id: "demo_t_2", cropId: "tomato", mandiId: "hyderabad", mandiName: "Hyderabad", minPrice: 2300, maxPrice: 3150, unit: "40 kg", source: "Sindh Market (Sample)", date: daysAgoDate(3), isDemo: true, isOutdated: false, createdAt: now - 310000 },
    { id: "demo_r_1", cropId: "rice", mandiId: "gujranwala", mandiName: "Gujranwala", minPrice: 9800, maxPrice: 12200, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, isOutdated: false, createdAt: now - 400000 },
    { id: "demo_c_1", cropId: "cotton", mandiId: "multan", mandiName: "Multan", minPrice: 7900, maxPrice: 8650, unit: "40 kg", source: "PCGA / Mandi (Sample)", date: daysAgoDate(1), isDemo: true, isOutdated: false, createdAt: now - 500000 },
  ];
}

export function getDemoPestAlerts(): PestAlertReport[] {
  const now = Date.now();
  return [
    {
      id: "demo_pest_1",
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
      createdAt: now - 18 * 3600 * 1000,
    },
    {
      id: "demo_pest_2",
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
      createdAt: now - 6 * 3600 * 1000,
    },
    {
      id: "demo_pest_3",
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
      createdAt: now - 36 * 3600 * 1000,
    },
  ];
}

export function getStarterDiseaseEntries(): DiseaseReferenceEntry[] {
  const now = Date.now();
  return [
    {
      id: "ref_wheat_yellow_rust",
      cropId: "wheat",
      diseaseName: "Wheat Yellow Rust (Stripe Rust)",
      aliases: "yellow rust, stripe rust, پیلی کنگی, زرد کنگی, زیړ زنګ",
      symptoms:
        "Bright yellow or orange-yellow powdery stripes arranged in parallel lines along wheat leaves.",
      guidance:
        "Inspect nearby plots early, avoid excess nitrogen fertilizer, and consult a local agriculture officer (Zarai Markaz) before any spray.",
      status: "needs_review",
      updatedAt: now - 100000,
    },
    {
      id: "ref_wheat_leaf_rust",
      cropId: "wheat",
      diseaseName: "Wheat Leaf Rust (Brown Rust)",
      aliases: "leaf rust, brown rust, بھوری کنگی, پتوں کی کنگی, نسواري زنګ",
      symptoms:
        "Small round orange-brown dusty pustules scattered across the upper surface of wheat leaves.",
      guidance:
        "Note field spread and ask your local agriculture extension officer about resistant seed varieties for next season and safe label-approved control.",
      status: "needs_review",
      updatedAt: now - 110000,
    },
    {
      id: "ref_maize_leaf_blight",
      cropId: "maize",
      diseaseName: "Maize Northern Leaf Blight",
      aliases: "northern corn leaf blight, leaf blight, مکئی کے پتوں کا جھلساؤ, د جوارو پاڼو سوځېدل",
      symptoms:
        "Long cigar-shaped greyish-green or tan dead lesions running lengthwise on maize leaves.",
      guidance:
        "Remove heavily blighted lower leaves if early, maintain field spacing, and consult an agriculture officer for resistant hybrids.",
      status: "needs_review",
      updatedAt: now - 120000,
    },
    {
      id: "ref_maize_stalk_rot",
      cropId: "maize",
      diseaseName: "Maize Charcoal / Stalk Rot",
      aliases: "stalk rot, stem rot, تنے کا سڑنا, د ډنډر ورستېدل",
      symptoms:
        "Lower stalks turn soft or discolored, leaves wilt prematurely, and plants lodge easily.",
      guidance:
        "Avoid waterlogging, rotate maize with legumes, and ask an agriculture officer to inspect affected stems.",
      status: "needs_review",
      updatedAt: now - 130000,
    },
    {
      id: "ref_rice_blast",
      cropId: "rice",
      diseaseName: "Rice Blast",
      aliases: "leaf blast, neck blast, بلاسٹ, دھان کا جھلساؤ, د وریجو بلاسټ",
      symptoms:
        "Diamond or spindle-shaped spots with gray centers and brown margins on rice leaves, or blackened panicle necks.",
      guidance:
        "Avoid over-applying urea, keep standing water balanced, and consult an agriculture officer immediately if panicle necks are affected.",
      status: "needs_review",
      updatedAt: now - 140000,
    },
    {
      id: "ref_rice_blb",
      cropId: "rice",
      diseaseName: "Rice Bacterial Leaf Blight",
      aliases: "bacterial blight, blb, جراثیمی جھلساؤ, د وریجو بکتریايي سوځېدل",
      symptoms:
        "Water-soaked yellow streaks starting along leaf tips and edges that turn dry white or straw-colored.",
      guidance:
        "Drain excess floodwater temporarily, clean weeds along bunds, and check with a local agriculture officer before applying any product.",
      status: "needs_review",
      updatedAt: now - 150000,
    },
    {
      id: "ref_tomato_early_blight",
      cropId: "tomato",
      diseaseName: "Tomato Early Blight",
      aliases: "early blight, alternaria, ٹماٹر کا اگیتا جھلساؤ, د ټماټرو وختي سوځېدل",
      symptoms:
        "Dark brown spots with target-like concentric rings on older lower tomato leaves, surrounded by yellowing.",
      guidance:
        "Prune heavily spotted lower leaves, water at soil level instead of overhead, and consult an agriculture officer for label-guided care.",
      status: "needs_review",
      updatedAt: now - 160000,
    },
    {
      id: "ref_tomato_leaf_curl",
      cropId: "tomato",
      diseaseName: "Tomato Leaf Curl Virus",
      aliases: "leaf curl, tylcv, پتا مڑوڑ وائرس, د پاڼو تاوېدل",
      symptoms:
        "Young leaves curl upward, shrink, wrinkle, and turn yellow along margins; plant growth becomes stunted.",
      guidance:
        "Control whitefly vectors early and remove severely infected young plants carefully; ask an agriculture officer about tolerant varieties.",
      status: "needs_review",
      updatedAt: now - 170000,
    },
    {
      id: "ref_potato_late_blight",
      cropId: "potato",
      diseaseName: "Potato Late Blight",
      aliases: "late blight, phytophthora, آلو کا پچھیتا جھلساؤ, د الوګانو ناوخته سوځېدل",
      symptoms:
        "Dark water-soaked blotches on leaf edges with white fuzzy mold underneath in cool damp mornings.",
      guidance:
        "Act quickly: inspect nearby plants in cool humid weather, avoid overhead watering, and consult your local agriculture officer right away.",
      status: "needs_review",
      updatedAt: now - 180000,
    },
    {
      id: "ref_potato_early_blight",
      cropId: "potato",
      diseaseName: "Potato Early Blight",
      aliases: "early blight, target spot, آلو کا اگیتا جھلساؤ, د الوګانو وختي سوځېدل",
      symptoms:
        "Small dark brown spots with concentric rings on older potato leaves causing gradual yellowing.",
      guidance:
        "Maintain balanced crop nutrition and irrigation, clear diseased plant debris after harvest, and seek local officer advice if spreading.",
      status: "needs_review",
      updatedAt: now - 190000,
    },
  ];
}

// ---- 1. Farmer Profile Sync ----
export async function fetchFarmerProfileFromFirestore(
  uid: string
): Promise<FarmerProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const areaVal = Number(d.cultivatedAreaAcres);
    const sowingVal = typeof d.primarySowingDate === "string" ? d.primarySowingDate : "";
    return {
      language:
        d.language === "ur" || d.language === "ps" || d.language === "en"
          ? d.language
          : "en",
      districtId: String(d.districtId || "multan"),
      customDistrict: String(d.customDistrict || ""),
      crops: Array.isArray(d.crops) && d.crops.length > 0 ? d.crops : ["wheat"],
      onboardingDone: Boolean(d.onboardingDone),
      cultivatedAreaAcres:
        Number.isFinite(areaVal) && areaVal >= 0.1 && areaVal <= 1000 ? areaVal : undefined,
      primarySowingDate: /^\d{4}-\d{2}-\d{2}$/.test(sowingVal) ? sowingVal : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveFarmerProfileToFirestore(
  uid: string,
  profile: FarmerProfile
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const safeCrops = (profile.crops.length > 0 ? profile.crops : ["wheat"])
      .slice(0, 10)
      .map((c) => safeIdSlug(c, "wheat").slice(0, 40));

    const payload: Record<string, unknown> = {
      uid,
      language: profile.language,
      districtId: safeIdSlug(profile.districtId || "multan", "multan").slice(0, 64),
      customDistrict: cleanText(profile.customDistrict ?? "", 80),
      crops: safeCrops,
      onboardingDone: Boolean(profile.onboardingDone),
      updatedAt: serverTimestamp(),
    };

    if (
      typeof profile.cultivatedAreaAcres === "number" &&
      Number.isFinite(profile.cultivatedAreaAcres) &&
      profile.cultivatedAreaAcres >= 0.1 &&
      profile.cultivatedAreaAcres <= 1000
    ) {
      payload.cultivatedAreaAcres = Number(profile.cultivatedAreaAcres.toFixed(2));
    }

    if (profile.primarySowingDate && /^\d{4}-\d{2}-\d{2}$/.test(profile.primarySowingDate)) {
      payload.primarySowingDate = profile.primarySowingDate;
    }

    await setDoc(doc(db, "users", uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- 2. Market Prices ----
function defaultCropName(cropId: string): string {
  return cropId.charAt(0).toUpperCase() + cropId.slice(1);
}

function computePricePer40Kg(
  minPrice: number,
  maxPrice: number,
  unit: "40 kg" | "100 kg",
  explicit?: unknown
): number {
  const n = Number(explicit);
  if (Number.isFinite(n) && n >= 50 && n <= 500000) {
    return Math.round(n);
  }
  const avg = Math.round((minPrice + maxPrice) / 2);
  return unit === "100 kg" ? Math.round(avg * 0.4) : avg;
}

export async function fetchMarketRatesFromFirestore(): Promise<{
  rates: MarketRate[];
  hasCloudDocs: boolean;
}> {
  const path = "market_prices";
  try {
    const q = query(
      collection(db, path),
      where("cropId", "in", [...ALL_MARKET_CROPS]),
      limit(1000)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return { rates: [], hasCloudDocs: false };
    }
    const items: MarketRate[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const dateStr = String(d.date || "");
      const cropId = String(d.cropId || "wheat");
      const unit: "40 kg" | "100 kg" = d.unit === "100 kg" ? "100 kg" : "40 kg";
      const minPrice = Number(d.minPrice || 0);
      const maxPrice = Number(d.maxPrice || minPrice);
      const mandiName = String(d.mandiName || d.city || "Multan");
      return {
        id: docSnap.id,
        cropId,
        cropName: String(d.cropName || defaultCropName(cropId)),
        mandiId: String(d.mandiId || "multan"),
        mandiName,
        city: String(d.city || mandiName),
        pricePer40Kg: computePricePer40Kg(minPrice, maxPrice, unit, d.pricePer40Kg),
        minPrice,
        maxPrice,
        unit,
        source: String(d.source || ""),
        date: dateStr,
        isDemo: Boolean(d.isDemo),
        isOutdated: isRateOutdated(dateStr),
        isCloudDoc: true,
        createdAt: toMillis(d.createdAt),
      };
    });
    items.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    return { rates: items, hasCloudDocs: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface ValidatedRatePayload {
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
  date: string;
}

export async function addMarketRateToFirestore(
  rate: ValidatedRatePayload,
  adminUid: string
): Promise<MarketRate> {
  const id = `rate_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `market_prices/${id}`;
  const cropName = cleanText(rate.cropName || defaultCropName(rate.cropId), 60);
  const city = cleanText(rate.city || rate.mandiName, 60);
  const pricePer40Kg = computePricePer40Kg(
    rate.minPrice,
    rate.maxPrice,
    rate.unit,
    rate.pricePer40Kg
  );

  try {
    await setDoc(doc(db, "market_prices", id), {
      cropId: rate.cropId,
      cropName,
      mandiId: safeIdSlug(rate.mandiId, "mandi"),
      mandiName: city,
      city,
      pricePer40Kg,
      minPrice: Math.round(rate.minPrice),
      maxPrice: Math.round(rate.maxPrice),
      unit: rate.unit,
      source: cleanText(rate.source, 80),
      date: rate.date,
      isDemo: false,
      updatedBy: adminUid,
      createdAt: serverTimestamp(),
    });
    return {
      ...rate,
      id,
      cropName,
      city,
      pricePer40Kg,
      isDemo: false,
      isCloudDoc: true,
      isOutdated: isRateOutdated(rate.date),
      createdAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMarketRateInFirestore(
  rateId: string,
  rate: ValidatedRatePayload,
  adminUid: string,
  isExistingCloudDoc: boolean
): Promise<void> {
  const safeId = safeIdSlug(rateId, `edit_${Date.now()}`);
  const path = `market_prices/${safeId}`;
  const cropName = cleanText(rate.cropName || defaultCropName(rate.cropId), 60);
  const city = cleanText(rate.city || rate.mandiName, 60);
  const mandiId = safeIdSlug(rate.mandiId || city, "mandi");
  const pricePer40Kg = computePricePer40Kg(
    rate.minPrice,
    rate.maxPrice,
    rate.unit,
    rate.pricePer40Kg
  );

  const fields = {
    cropId: rate.cropId,
    cropName,
    mandiId,
    mandiName: city,
    city,
    pricePer40Kg,
    minPrice: Math.round(rate.minPrice),
    maxPrice: Math.round(rate.maxPrice),
    unit: rate.unit,
    source: cleanText(rate.source, 80),
    date: rate.date,
    isDemo: false,
    updatedBy: adminUid,
  };

  try {
    if (isExistingCloudDoc) {
      await updateDoc(doc(db, "market_prices", safeId), fields);
    } else {
      await setDoc(doc(db, "market_prices", safeId), {
        ...fields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExistingCloudDoc ? OperationType.UPDATE : OperationType.WRITE,
      path
    );
  }
}

export async function syncLiveRatesToFirestore(
  liveRates: MarketRate[],
  adminUid: string,
  existingCloudIds: Set<string>
): Promise<number> {
  const path = "market_prices";
  const allowedCropSet = new Set<string>(ALL_MARKET_CROPS);

  const prepared = liveRates
    .map((r) => {
      const docId = safeIdSlug(
        r.id || `sync_${r.cropId}_${r.mandiId}_${r.date}`,
        `sync_${Date.now()}`
      );
      const cropId = String(r.cropId || "").trim().toLowerCase();
      const cropName = cleanText(r.cropName || defaultCropName(cropId), 60);
      const city = cleanText(r.city || r.mandiName, 60);
      const mandiId = safeIdSlug(r.mandiId || city, "mandi");
      const unit: "40 kg" | "100 kg" = r.unit === "100 kg" ? "100 kg" : "40 kg";
      const minPrice = Math.round(Number(r.minPrice || 0));
      const maxPrice = Math.round(Number(r.maxPrice || minPrice));
      const pricePer40Kg = computePricePer40Kg(
        minPrice,
        maxPrice,
        unit,
        r.pricePer40Kg
      );
      const source = cleanText(r.source || "amis.pk", 80);
      const date = String(r.date || "").trim();
      return {
        docId,
        cropId,
        cropName,
        mandiId,
        city,
        minPrice,
        maxPrice,
        pricePer40Kg,
        unit,
        source,
        date,
      };
    })
    .filter(
      (item) =>
        !existingCloudIds.has(item.docId) &&
        allowedCropSet.has(item.cropId) &&
        item.cropName.length >= 2 &&
        item.mandiId.length >= 2 &&
        item.city.length >= 2 &&
        item.source.length >= 2 &&
        /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
        Number.isFinite(item.minPrice) &&
        item.minPrice >= 50 &&
        item.minPrice <= 500000 &&
        Number.isFinite(item.maxPrice) &&
        item.maxPrice >= item.minPrice &&
        item.maxPrice <= 500000 &&
        Number.isFinite(item.pricePer40Kg) &&
        item.pricePer40Kg >= 50 &&
        item.pricePer40Kg <= 500000
    )
    .slice(0, 400);

  if (prepared.length === 0) return 0;

  try {
    for (let i = 0; i < prepared.length; i += 200) {
      const chunk = prepared.slice(i, i + 200);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.set(doc(db, path, item.docId), {
          cropId: item.cropId,
          cropName: item.cropName,
          mandiId: item.mandiId,
          mandiName: item.city,
          city: item.city,
          pricePer40Kg: item.pricePer40Kg,
          minPrice: item.minPrice,
          maxPrice: item.maxPrice,
          unit: item.unit,
          source: item.source,
          date: item.date,
          isDemo: false,
          updatedBy: adminUid,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
    return prepared.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function batchImportMarketRatesToFirestore(
  rates: ValidatedRatePayload[],
  adminUid: string
): Promise<void> {
  const path = "market_prices";
  try {
    const batch = writeBatch(db);
    for (const rate of rates.slice(0, 200)) {
      const id = `rate_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const cropName = cleanText(rate.cropName || defaultCropName(rate.cropId), 60);
      const city = cleanText(rate.city || rate.mandiName, 60);
      const pricePer40Kg = computePricePer40Kg(
        rate.minPrice,
        rate.maxPrice,
        rate.unit,
        rate.pricePer40Kg
      );
      batch.set(doc(db, path, id), {
        cropId: rate.cropId,
        cropName,
        mandiId: safeIdSlug(rate.mandiId, "mandi"),
        mandiName: city,
        city,
        pricePer40Kg,
        minPrice: Math.round(rate.minPrice),
        maxPrice: Math.round(rate.maxPrice),
        unit: rate.unit,
        source: cleanText(rate.source, 80),
        date: rate.date,
        isDemo: false,
        updatedBy: adminUid,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedDemoMarketRatesToFirestore(
  adminUid: string
): Promise<void> {
  const path = "market_prices";
  try {
    const demoRows = getDemoMarketRates().slice(0, 10);
    const batch = writeBatch(db);
    for (const row of demoRows) {
      const city = cleanText(row.mandiName, 60);
      const cropName = defaultCropName(row.cropId);
      const pricePer40Kg = computePricePer40Kg(row.minPrice, row.maxPrice, row.unit);
      batch.set(doc(db, path, row.id), {
        cropId: row.cropId,
        cropName,
        mandiId: safeIdSlug(row.mandiId, "mandi"),
        mandiName: city,
        city,
        pricePer40Kg,
        minPrice: row.minPrice,
        maxPrice: row.maxPrice,
        unit: row.unit,
        source: cleanText(row.source, 80),
        date: row.date,
        isDemo: true,
        updatedBy: adminUid,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMarketRateFromFirestore(id: string): Promise<void> {
  const path = `market_prices/${id}`;
  try {
    await deleteDoc(doc(db, "market_prices", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- 3. Pest Alerts ----
function obfuscateLocation(
  baseLat: number,
  baseLon: number
): { approxLat: number; approxLon: number } {
  const coarseLat = Math.round(baseLat * 20) / 20;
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

export async function fetchPestAlertsFromFirestore(): Promise<{
  reports: PestAlertReport[];
  hasCloudDocs: boolean;
}> {
  const path = "pest_alerts";
  try {
    const q = query(
      collection(db, path),
      where("status", "in", ["unverified", "verified"]),
      limit(80)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return { reports: getDemoPestAlerts(), hasCloudDocs: false };
    }
    const items: PestAlertReport[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        cropId: String(d.cropId || "wheat"),
        districtId: String(d.districtId || "multan"),
        districtName: String(d.districtName || "Multan"),
        approxLat: Number(d.approxLat || 30.15),
        approxLon: Number(d.approxLon || 71.52),
        description: String(d.description || ""),
        photoDataUrl: String(d.photoDataUrl || ""),
        status: d.status === "verified" ? "verified" : "unverified",
        isDemo: Boolean(d.isDemo),
        createdAt: toMillis(d.createdAt),
      };
    });
    items.sort((a, b) => b.createdAt - a.createdAt);
    return { reports: items, hasCloudDocs: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addPestAlertToFirestore(
  input: {
    cropId: string;
    districtId: string;
    description: string;
    photoDataUrl: string;
    lat?: number;
    lon?: number;
  },
  reporterUid: string
): Promise<PestAlertReport> {
  const district =
    PAKISTAN_DISTRICTS.find((d) => d.id === input.districtId) ||
    PAKISTAN_DISTRICTS[0];

  const baseLat =
    typeof input.lat === "number" &&
    Number.isFinite(input.lat) &&
    input.lat >= 23.5 &&
    input.lat <= 37.5
      ? input.lat
      : district.lat;
  const baseLon =
    typeof input.lon === "number" &&
    Number.isFinite(input.lon) &&
    input.lon >= 60.5 &&
    input.lon <= 77.8
      ? input.lon
      : district.lon;

  const { approxLat, approxLon } = obfuscateLocation(baseLat, baseLon);
  const id = `pest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `pest_alerts/${id}`;

  const cleanDesc = cleanText(input.description, 300);

  try {
    await setDoc(doc(db, "pest_alerts", id), {
      cropId: input.cropId,
      districtId: safeIdSlug(district.id, "multan"),
      districtName: cleanText(district.names.en, 60),
      approxLat,
      approxLon,
      description: cleanDesc,
      photoDataUrl: input.photoDataUrl,
      status: "unverified",
      isDemo: false,
      reporterUid,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      cropId: input.cropId,
      districtId: district.id,
      districtName: district.names.en,
      approxLat,
      approxLon,
      description: cleanDesc,
      photoDataUrl: input.photoDataUrl,
      status: "unverified",
      isDemo: false,
      createdAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function approvePestAlertInFirestore(id: string): Promise<void> {
  const path = `pest_alerts/${id}`;
  try {
    await updateDoc(doc(db, "pest_alerts", id), {
      status: "verified",
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePestAlertFromFirestore(id: string): Promise<void> {
  const path = `pest_alerts/${id}`;
  try {
    await deleteDoc(doc(db, "pest_alerts", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- 4. Disease Reference ----
export async function fetchDiseaseEntriesFromFirestore(): Promise<{
  entries: DiseaseReferenceEntry[];
  hasCloudDocs: boolean;
}> {
  const path = "disease_reference";
  try {
    const q = query(
      collection(db, path),
      where("cropId", "in", [...DISEASE_REF_CROPS]),
      limit(60)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return { entries: getStarterDiseaseEntries(), hasCloudDocs: false };
    }
    const items: DiseaseReferenceEntry[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        cropId: (DISEASE_REF_CROPS.includes(d.cropId)
          ? d.cropId
          : "wheat") as DiseaseReferenceCropId,
        diseaseName: String(d.diseaseName || ""),
        aliases: String(d.aliases || ""),
        symptoms: String(d.symptoms || ""),
        guidance: String(d.guidance || ""),
        status: d.status === "confirmed" ? "confirmed" : "needs_review",
        updatedAt: toMillis(d.updatedAt),
      };
    });
    items.sort(
      (a, b) => a.cropId.localeCompare(b.cropId) || b.updatedAt - a.updatedAt
    );
    return { entries: items, hasCloudDocs: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedStarterDiseasesInFirestore(
  adminUid: string
): Promise<void> {
  const path = "disease_reference";
  try {
    const starters = getStarterDiseaseEntries().slice(0, 10);
    const batch = writeBatch(db);
    for (const entry of starters) {
      batch.set(doc(db, path, entry.id), {
        cropId: entry.cropId,
        diseaseName: cleanText(entry.diseaseName, 100),
        aliases: cleanText(entry.aliases, 200),
        symptoms: cleanText(entry.symptoms, 350),
        guidance: cleanText(entry.guidance, 350),
        status: "needs_review",
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addDiseaseEntryInFirestore(
  input: {
    cropId: DiseaseReferenceCropId;
    diseaseName: string;
    aliases: string;
    symptoms: string;
    guidance: string;
  },
  adminUid: string
): Promise<DiseaseReferenceEntry> {
  const id = `ref_${input.cropId}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const path = `disease_reference/${id}`;
  const cleanPayload = {
    cropId: input.cropId,
    diseaseName: cleanText(input.diseaseName, 100),
    aliases: cleanText(input.aliases, 200),
    symptoms: cleanText(input.symptoms, 350),
    guidance: cleanText(input.guidance, 350),
    status: "needs_review" as const,
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, "disease_reference", id), cleanPayload);
    return {
      id,
      cropId: cleanPayload.cropId,
      diseaseName: cleanPayload.diseaseName,
      aliases: cleanPayload.aliases,
      symptoms: cleanPayload.symptoms,
      guidance: cleanPayload.guidance,
      status: "needs_review",
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDiseaseEntryInFirestore(
  id: string,
  input: {
    cropId: DiseaseReferenceCropId;
    diseaseName: string;
    aliases: string;
    symptoms: string;
    guidance: string;
  },
  adminUid: string
): Promise<DiseaseReferenceEntry> {
  const path = `disease_reference/${id}`;
  const cleanPayload = {
    cropId: input.cropId,
    diseaseName: cleanText(input.diseaseName, 100),
    aliases: cleanText(input.aliases, 200),
    symptoms: cleanText(input.symptoms, 350),
    guidance: cleanText(input.guidance, 350),
    status: "needs_review" as const,
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, "disease_reference", id), cleanPayload);
    return {
      id,
      cropId: cleanPayload.cropId,
      diseaseName: cleanPayload.diseaseName,
      aliases: cleanPayload.aliases,
      symptoms: cleanPayload.symptoms,
      guidance: cleanPayload.guidance,
      status: "needs_review",
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function confirmDiseaseEntryInFirestore(
  id: string,
  adminUid: string
): Promise<void> {
  const path = `disease_reference/${id}`;
  try {
    await updateDoc(doc(db, "disease_reference", id), {
      status: "confirmed",
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDiseaseEntryFromFirestore(id: string): Promise<void> {
  const path = `disease_reference/${id}`;
  try {
    await deleteDoc(doc(db, "disease_reference", id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Client-side Crop Doctor vs Live Firestore Reference Match ----
const CROP_NAME_MAP: Array<{ cropId: DiseaseReferenceCropId; terms: string[] }> = [
  { cropId: "wheat", terms: ["wheat", "گندم", "غنم", "gandum"] },
  { cropId: "maize", terms: ["maize", "corn", "مکئی", "جوار", "makki"] },
  { cropId: "rice", terms: ["rice", "paddy", "چاول", "دھان", "وریجې", "chawal"] },
  { cropId: "tomato", terms: ["tomato", "ٹماٹر", "ټماټر", "tamatar"] },
  { cropId: "potato", terms: ["potato", "آلو", "الوګان", "aloo"] },
];

const STOP_WORDS = new Set([
  "wheat",
  "maize",
  "corn",
  "rice",
  "paddy",
  "tomato",
  "potato",
  "crop",
  "leaf",
  "disease",
  "infection",
  "possible",
  "likely",
]);

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/[()[\]{}.,/\\:;-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchDiagnosisAgainstEntries(
  params: {
    cropName?: string;
    diseaseName?: string;
    canonicalCropId?: string;
    canonicalDiseaseEnglish?: string;
  },
  entries: DiseaseReferenceEntry[]
): DiseaseReferenceMatch {
  const canon = String(params.canonicalCropId ?? "").trim().toLowerCase() as DiseaseReferenceCropId;
  let refCrop: DiseaseReferenceCropId | null = DISEASE_REF_CROPS.includes(canon)
    ? canon
    : null;

  if (!refCrop) {
    const normCrop = normalizeText(params.cropName ?? "");
    for (const item of CROP_NAME_MAP) {
      if (item.terms.some((t) => normCrop.includes(t))) {
        refCrop = item.cropId;
        break;
      }
    }
  }

  if (!refCrop) return { matchStatus: "not_in_list" };

  const candidates = [
    normalizeText(params.canonicalDiseaseEnglish ?? ""),
    normalizeText(params.diseaseName ?? ""),
  ].filter(Boolean);

  if (candidates.length === 0) return { matchStatus: "not_in_list" };

  let best: DiseaseReferenceEntry | null = null;
  let bestScore = 0;

  for (const entry of entries.filter((e) => e.cropId === refCrop)) {
    const terms = [
      entry.diseaseName,
      ...entry.aliases.split(",").map((s) => s.trim()),
    ]
      .map(normalizeText)
      .filter(Boolean);

    for (const cand of candidates) {
      for (const term of terms) {
        if (cand === term || cand.includes(term) || term.includes(cand)) {
          const score = 100 + term.length;
          if (score > bestScore) {
            bestScore = score;
            best = entry;
          }
        }
      }

      const candTokens = normalizeText(cand)
        .split(" ")
        .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
      const entryTokens = normalizeText(entry.diseaseName)
        .split(" ")
        .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

      if (candTokens.length > 0 && entryTokens.length > 0) {
        const overlap = candTokens.filter((t) => entryTokens.includes(t)).length;
        const ratio = overlap / Math.max(candTokens.length, entryTokens.length);
        if (overlap >= 1 && ratio >= 0.5) {
          const score = Math.round(ratio * 80) + overlap;
          if (score > bestScore) {
            bestScore = score;
            best = entry;
          }
        }
      }
    }
  }

  if (!best) return { matchStatus: "not_in_list" };

  return {
    matchStatus: best.status === "confirmed" ? "verified" : "needs_review",
    matchedEntry: {
      id: best.id,
      cropId: best.cropId,
      diseaseName: best.diseaseName,
      guidance: best.guidance,
    },
  };
}
