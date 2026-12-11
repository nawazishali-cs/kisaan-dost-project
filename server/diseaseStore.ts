import crypto from "crypto";

export type DiseaseReferenceCropId =
  | "wheat"
  | "maize"
  | "rice"
  | "tomato"
  | "potato";

export interface StoredDiseaseEntry {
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

const VALID_REF_CROPS = new Set<DiseaseReferenceCropId>([
  "wheat",
  "maize",
  "rice",
  "tomato",
  "potato",
]);

const CROP_NAME_MAP: Array<{ cropId: DiseaseReferenceCropId; terms: string[] }> = [
  { cropId: "wheat", terms: ["wheat", "گندم", "غنم", "gandum"] },
  { cropId: "maize", terms: ["maize", "corn", "مکئی", "جوار", "makki"] },
  { cropId: "rice", terms: ["rice", "paddy", "چاول", "دھان", "وریجې", "chawal"] },
  { cropId: "tomato", terms: ["tomato", "ٹماٹر", "ټماټر", "tamatar"] },
  { cropId: "potato", terms: ["potato", "آلو", "الوګان", "aloo"] },
];

// Starter common diseases for Wheat, Maize, Rice, Tomato, and Potato.
// Every entry starts marked "needs_review" until a human reviewer/admin confirms it.
const now = Date.now();
const diseaseEntries: StoredDiseaseEntry[] = [
  {
    id: "ref-wheat-yellow-rust",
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
    id: "ref-wheat-leaf-rust",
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
    id: "ref-maize-leaf-blight",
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
    id: "ref-maize-stalk-rot",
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
    id: "ref-rice-blast",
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
    id: "ref-rice-blb",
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
    id: "ref-tomato-early-blight",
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
    id: "ref-tomato-leaf-curl",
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
    id: "ref-potato-late-blight",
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
    id: "ref-potato-early-blight",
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

export function listDiseaseEntries(): StoredDiseaseEntry[] {
  return [...diseaseEntries].sort(
    (a, b) =>
      a.cropId.localeCompare(b.cropId) ||
      b.updatedAt - a.updatedAt
  );
}

export interface DiseaseValidationResult {
  ok: boolean;
  error?: string;
  entryInput?: {
    cropId: DiseaseReferenceCropId;
    diseaseName: string;
    aliases: string;
    symptoms: string;
    guidance: string;
  };
}

export function validateDiseaseEntryInput(raw: {
  cropId?: unknown;
  diseaseName?: unknown;
  aliases?: unknown;
  symptoms?: unknown;
  guidance?: unknown;
}): DiseaseValidationResult {
  const cropRaw = String(raw.cropId ?? "").trim().toLowerCase() as DiseaseReferenceCropId;
  if (!VALID_REF_CROPS.has(cropRaw)) {
    return {
      ok: false,
      error: "Crop must be one of: wheat, maize, rice, tomato, potato.",
    };
  }

  const clean = (val: unknown) =>
    String(val ?? "")
      .replace(/[<>]/g, "")
      .trim();

  const diseaseName = clean(raw.diseaseName);
  if (diseaseName.length < 3 || diseaseName.length > 100) {
    return { ok: false, error: "Disease name must be 3 to 100 characters." };
  }

  const aliases = clean(raw.aliases).slice(0, 200);
  const symptoms = clean(raw.symptoms);
  if (symptoms.length < 5 || symptoms.length > 350) {
    return { ok: false, error: "Symptoms must be 5 to 350 characters." };
  }

  const guidance = clean(raw.guidance);
  if (guidance.length < 5 || guidance.length > 350) {
    return { ok: false, error: "Safe guidance must be 5 to 350 characters." };
  }

  return {
    ok: true,
    entryInput: {
      cropId: cropRaw,
      diseaseName,
      aliases,
      symptoms,
      guidance,
    },
  };
}

export function addDiseaseEntry(input: {
  cropId: DiseaseReferenceCropId;
  diseaseName: string;
  aliases: string;
  symptoms: string;
  guidance: string;
}): StoredDiseaseEntry {
  const entry: StoredDiseaseEntry = {
    ...input,
    id: `ref-${input.cropId}-${Date.now()}-${crypto.randomBytes(2).toString("hex")}`,
    status: "needs_review",
    updatedAt: Date.now(),
  };
  diseaseEntries.unshift(entry);
  return entry;
}

export function updateDiseaseEntry(
  id: string,
  input: {
    cropId: DiseaseReferenceCropId;
    diseaseName: string;
    aliases: string;
    symptoms: string;
    guidance: string;
  }
): StoredDiseaseEntry | null {
  const found = diseaseEntries.find((e) => e.id === id);
  if (!found) return null;
  found.cropId = input.cropId;
  found.diseaseName = input.diseaseName;
  found.aliases = input.aliases;
  found.symptoms = input.symptoms;
  found.guidance = input.guidance;
  // Any human edit resets verification until a person explicitly confirms it again
  found.status = "needs_review";
  found.confirmedAt = undefined;
  found.updatedAt = Date.now();
  return found;
}

export function confirmDiseaseEntry(id: string): StoredDiseaseEntry | null {
  const found = diseaseEntries.find((e) => e.id === id);
  if (!found) return null;
  found.status = "confirmed";
  found.confirmedAt = Date.now();
  found.updatedAt = Date.now();
  return found;
}

export function deleteDiseaseEntry(id: string): boolean {
  const idx = diseaseEntries.findIndex((e) => e.id === id);
  if (idx === -1) return false;
  diseaseEntries.splice(idx, 1);
  return true;
}

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/[()[\]{}.,/\\:;-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectReferenceCrop(
  canonicalCropId?: string,
  cropName?: string
): DiseaseReferenceCropId | null {
  const canon = String(canonicalCropId ?? "").trim().toLowerCase() as DiseaseReferenceCropId;
  if (VALID_REF_CROPS.has(canon)) return canon;

  const normCrop = normalizeText(cropName ?? "");
  if (!normCrop) return null;
  for (const item of CROP_NAME_MAP) {
    if (item.terms.some((term) => normCrop.includes(term))) {
      return item.cropId;
    }
  }
  return null;
}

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

function significantTokens(text: string): string[] {
  return normalizeText(text)
    .split(" ")
    .filter((tok) => tok.length >= 3 && !STOP_WORDS.has(tok));
}

export function matchDiagnosisWithReference(params: {
  cropName?: string;
  diseaseName?: string;
  canonicalCropId?: string;
  canonicalDiseaseEnglish?: string;
}): {
  matchStatus: "verified" | "needs_review" | "not_in_list";
  matchedEntry?: {
    id: string;
    cropId: DiseaseReferenceCropId;
    diseaseName: string;
    guidance: string;
  };
} {
  const refCrop = detectReferenceCrop(params.canonicalCropId, params.cropName);
  if (!refCrop) {
    return { matchStatus: "not_in_list" };
  }

  const candidateTexts = [
    normalizeText(params.canonicalDiseaseEnglish ?? ""),
    normalizeText(params.diseaseName ?? ""),
  ].filter(Boolean);

  if (candidateTexts.length === 0) {
    return { matchStatus: "not_in_list" };
  }

  const cropEntries = diseaseEntries.filter((e) => e.cropId === refCrop);
  let bestEntry: StoredDiseaseEntry | null = null;
  let bestScore = 0;

  for (const entry of cropEntries) {
    const refTerms = [
      entry.diseaseName,
      ...entry.aliases.split(",").map((s) => s.trim()),
    ]
      .map(normalizeText)
      .filter(Boolean);

    for (const cand of candidateTexts) {
      for (const term of refTerms) {
        if (cand === term || cand.includes(term) || term.includes(cand)) {
          const score = 100 + term.length;
          if (score > bestScore) {
            bestScore = score;
            bestEntry = entry;
          }
        }
      }

      const candTokens = significantTokens(cand);
      if (candTokens.length > 0) {
        const entryTokens = significantTokens(entry.diseaseName);
        if (entryTokens.length > 0) {
          const overlap = candTokens.filter((t) =>
            entryTokens.includes(t)
          ).length;
          const ratio = overlap / Math.max(candTokens.length, entryTokens.length);
          if (overlap >= 1 && ratio >= 0.5) {
            const score = Math.round(ratio * 80) + overlap;
            if (score > bestScore) {
              bestScore = score;
              bestEntry = entry;
            }
          }
        }
      }
    }
  }

  if (!bestEntry) {
    return { matchStatus: "not_in_list" };
  }

  return {
    matchStatus: bestEntry.status === "confirmed" ? "verified" : "needs_review",
    matchedEntry: {
      id: bestEntry.id,
      cropId: bestEntry.cropId,
      diseaseName: bestEntry.diseaseName,
      guidance: bestEntry.guidance,
    },
  };
}
