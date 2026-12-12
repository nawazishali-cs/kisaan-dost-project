import crypto from "crypto";

export interface StoredMarketRate {
  id: string;
  cropId: string;
  mandiId: string;
  mandiName: string;
  minPrice: number;
  maxPrice: number;
  unit: "40 kg" | "100 kg";
  source: string;
  date: string;
  isDemo: boolean;
  createdAt: number;
}

const VALID_CROPS = new Map<string, string>([
  ["wheat", "wheat"],
  ["cotton", "cotton"],
  ["rice", "rice"],
  ["sugarcane", "sugarcane"],
  ["maize", "maize"],
  ["mango", "mango"],
  ["potato", "potato"],
  ["tomato", "tomato"],
  ["onion", "onion"],
  ["chilli", "chilli"],
]);

const KNOWN_MANDIS = new Map<string, string>([
  ["lahore", "Lahore"],
  ["multan", "Multan"],
  ["faisalabad", "Faisalabad"],
  ["gujranwala", "Gujranwala"],
  ["bahawalpur", "Bahawalpur"],
  ["bahawalnagar", "Bahawalnagar"],
  ["sahiwal", "Sahiwal"],
  ["okara", "Okara"],
  ["sargodha", "Sargodha"],
  ["rahim_yar_khan", "Rahim Yar Khan"],
  ["dera_ghazi_khan", "Dera Ghazi Khan"],
  ["vehari", "Vehari"],
  ["khanewal", "Khanewal"],
  ["lodhran", "Lodhran"],
  ["muzaffargarh", "Muzaffargarh"],
  ["layyah", "Layyah"],
  ["bhakkar", "Bhakkar"],
  ["rajanpur", "Rajanpur"],
  ["jhang", "Jhang"],
  ["chiniot", "Chiniot"],
  ["toba_tek_singh", "Toba Tek Singh"],
  ["kasur", "Kasur"],
  ["sheikhupura", "Sheikhupura"],
  ["nankana_sahib", "Nankana Sahib"],
  ["hafizabad", "Hafizabad"],
  ["sialkot", "Sialkot"],
  ["narowal", "Narowal"],
  ["gujrat", "Gujrat"],
  ["mandi_bahauddin", "Mandi Bahauddin"],
  ["pakpattan", "Pakpattan"],
  ["rawalpindi", "Rawalpindi"],
  ["attock", "Attock"],
  ["chakwal", "Chakwal"],
  ["jhelum", "Jhelum"],
  ["mianwali", "Mianwali"],
  ["khushab", "Khushab"],
  ["islamabad", "Islamabad"],
  ["sukkur", "Sukkur"],
  ["larkana", "Larkana"],
  ["hyderabad", "Hyderabad"],
  ["mirpurkhas", "Mirpurkhas"],
  ["shaheed_benazirabad", "Nawabshah (SBA)"],
  ["nawabshah", "Nawabshah (SBA)"],
  ["ghotki", "Ghotki"],
  ["khairpur", "Khairpur"],
  ["jacobabad", "Jacobabad"],
  ["sanghar", "Sanghar"],
  ["badin", "Badin"],
  ["thatta", "Thatta"],
  ["karachi", "Karachi"],
  ["peshawar", "Peshawar"],
  ["mardan", "Mardan"],
  ["charsadda", "Charsadda"],
  ["swabi", "Swabi"],
  ["nowshera", "Nowshera"],
  ["swat", "Swat"],
  ["di_khan", "D.I. Khan"],
  ["bannu", "Bannu"],
  ["kohat", "Kohat"],
  ["haripur", "Haripur"],
  ["mansehra", "Mansehra"],
  ["abbottabad", "Abbottabad"],
  ["quetta", "Quetta"],
  ["nasirabad", "Nasirabad"],
  ["jaffarabad", "Jaffarabad"],
  ["sibi", "Sibi"],
  ["turbat", "Turbat (Kech)"],
  ["muzaffarabad", "Muzaffarabad"],
  ["mirpur_ajk", "Mirpur (AJK)"],
  ["gilgit", "Gilgit"],
  ["skardu", "Skardu"],
  ["arifwala", "Arifwala"],
  ["burewala", "Burewala"],
  ["chishtian", "Chishtian"],
  ["depalpur", "Depalpur"],
  ["hasilpur", "Hasilpur"],
  ["khanpur", "Khanpur"],
  ["mian_channu", "Mian Channu"],
  ["pattoki", "Pattoki"],
  ["sadiqabad", "Sadiqabad"],
]);

const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString("hex");

let claimedPasswordSalt: string | null = null;
let claimedPasswordHash: string | null = null;
const revokedTokens = new Set<string>();

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? "").trim();
}

export function getAdminAuthStatus(): {
  configured: boolean;
  viaEnv: boolean;
  claimed: boolean;
} {
  const envPass = getEnvAdminPassword();
  return {
    configured: Boolean(envPass || claimedPasswordHash),
    viaEnv: Boolean(envPass),
    claimed: Boolean(claimedPasswordHash),
  };
}

export function claimFirstRunPassword(password: string): {
  ok: boolean;
  error?: string;
  token?: string;
} {
  if (getEnvAdminPassword() || claimedPasswordHash) {
    return { ok: false, error: "Admin password is already configured." };
  }
  const clean = password.trim();
  if (clean.length < 6 || clean.length > 128) {
    return {
      ok: false,
      error: "Admin password must be between 6 and 128 characters.",
    };
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(clean, salt, 64).toString("hex");
  claimedPasswordSalt = salt;
  claimedPasswordHash = hash;
  return { ok: true, token: issueAdminToken() };
}

export function verifyAdminPassword(password: string): boolean {
  const candidate = password.trim();
  if (!candidate) return false;

  const envPass = getEnvAdminPassword();
  if (envPass) {
    const a = crypto.createHash("sha256").update(candidate).digest();
    const b = crypto.createHash("sha256").update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }

  if (!claimedPasswordSalt || !claimedPasswordHash) {
    return false;
  }

  const candidateHash = crypto.scryptSync(candidate, claimedPasswordSalt, 64);
  const storedBuf = Buffer.from(claimedPasswordHash, "hex");
  if (candidateHash.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(candidateHash, storedBuf);
}

export function issueAdminToken(): string {
  const payload = {
    role: "admin",
    exp: Date.now() + 4 * 60 * 60 * 1000,
    jti: crypto.randomBytes(12).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminBearerToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  if (!token || revokedTokens.has(token)) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as { role?: string; exp?: number };
    if (parsed.role !== "admin") return false;
    if (!parsed.exp || Date.now() > parsed.exp) return false;
    return true;
  } catch {
    return false;
  }
}

export function revokeAdminToken(authHeader: string | undefined): void {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return;
  const token = authHeader.slice(7).trim();
  if (token) revokedTokens.add(token);
}

function daysAgoDate(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
}

export function isRateOutdated(dateStr: string): boolean {
  const ms = Date.parse(`${dateStr}T00:00:00Z`);
  if (!Number.isFinite(ms)) return true;
  const ageDays = (Date.now() - ms) / 86400000;
  return ageDays > 7;
}

// Realistic Pakistan wholesale mandi sample rates grounded in AMIS Punjab published ranges.
// Explicitly flagged isDemo: true until replaced/supplemented by admin-entered verified rates.
const marketRates: StoredMarketRate[] = [
  // Wheat across mandis + trend dates
  { id: "demo-w-1", cropId: "wheat", mandiId: "lahore", mandiName: "Lahore", minPrice: 4450, maxPrice: 4720, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, createdAt: Date.now() - 100000 },
  { id: "demo-w-2", cropId: "wheat", mandiId: "multan", mandiName: "Multan", minPrice: 4280, maxPrice: 4520, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, createdAt: Date.now() - 110000 },
  { id: "demo-w-3", cropId: "wheat", mandiId: "faisalabad", mandiName: "Faisalabad", minPrice: 4320, maxPrice: 4580, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(1), isDemo: true, createdAt: Date.now() - 120000 },
  { id: "demo-w-4", cropId: "wheat", mandiId: "peshawar", mandiName: "Peshawar", minPrice: 4600, maxPrice: 4880, unit: "40 kg", source: "KP Mandi Report (Sample)", date: daysAgoDate(1), isDemo: true, createdAt: Date.now() - 130000 },
  { id: "demo-w-5", cropId: "wheat", mandiId: "multan", mandiName: "Multan", minPrice: 4220, maxPrice: 4460, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(4), isDemo: true, createdAt: Date.now() - 140000 },
  { id: "demo-w-6", cropId: "wheat", mandiId: "lahore", mandiName: "Lahore", minPrice: 4380, maxPrice: 4620, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(6), isDemo: true, createdAt: Date.now() - 150000 },
  { id: "demo-w-7", cropId: "wheat", mandiId: "multan", mandiName: "Multan", minPrice: 4100, maxPrice: 4350, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(11), isDemo: true, createdAt: Date.now() - 160000 },

  // Potato across mandis + trend dates
  { id: "demo-p-1", cropId: "potato", mandiId: "okara", mandiName: "Okara", minPrice: 2100, maxPrice: 2650, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, createdAt: Date.now() - 200000 },
  { id: "demo-p-2", cropId: "potato", mandiId: "lahore", mandiName: "Lahore", minPrice: 2450, maxPrice: 3100, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, createdAt: Date.now() - 210000 },
  { id: "demo-p-3", cropId: "potato", mandiId: "faisalabad", mandiName: "Faisalabad", minPrice: 2300, maxPrice: 2950, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(2), isDemo: true, createdAt: Date.now() - 220000 },
  { id: "demo-p-4", cropId: "potato", mandiId: "okara", mandiName: "Okara", minPrice: 2250, maxPrice: 2800, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(5), isDemo: true, createdAt: Date.now() - 230000 },
  { id: "demo-p-5", cropId: "potato", mandiId: "lahore", mandiName: "Lahore", minPrice: 2600, maxPrice: 3250, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(10), isDemo: true, createdAt: Date.now() - 240000 },

  // Tomato across mandis + trend dates
  { id: "demo-t-1", cropId: "tomato", mandiId: "lahore", mandiName: "Lahore", minPrice: 2800, maxPrice: 3800, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, createdAt: Date.now() - 300000 },
  { id: "demo-t-2", cropId: "tomato", mandiId: "multan", mandiName: "Multan", minPrice: 2500, maxPrice: 3400, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(1), isDemo: true, createdAt: Date.now() - 310000 },
  { id: "demo-t-3", cropId: "tomato", mandiId: "hyderabad", mandiName: "Hyderabad", minPrice: 2300, maxPrice: 3150, unit: "40 kg", source: "Sindh Market (Sample)", date: daysAgoDate(1), isDemo: true, createdAt: Date.now() - 320000 },
  { id: "demo-t-4", cropId: "tomato", mandiId: "lahore", mandiName: "Lahore", minPrice: 3200, maxPrice: 4300, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(5), isDemo: true, createdAt: Date.now() - 330000 },
  { id: "demo-t-5", cropId: "tomato", mandiId: "multan", mandiName: "Multan", minPrice: 3400, maxPrice: 4450, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(12), isDemo: true, createdAt: Date.now() - 340000 },

  // Onion
  { id: "demo-o-1", cropId: "onion", mandiId: "hyderabad", mandiName: "Hyderabad", minPrice: 3100, maxPrice: 3900, unit: "40 kg", source: "Sindh Market (Sample)", date: daysAgoDate(0), isDemo: true, createdAt: Date.now() - 400000 },
  { id: "demo-o-2", cropId: "onion", mandiId: "lahore", mandiName: "Lahore", minPrice: 3500, maxPrice: 4400, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(1), isDemo: true, createdAt: Date.now() - 410000 },
  { id: "demo-o-3", cropId: "onion", mandiId: "lahore", mandiName: "Lahore", minPrice: 3700, maxPrice: 4650, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(6), isDemo: true, createdAt: Date.now() - 420000 },

  // Rice & Cotton & Maize
  { id: "demo-r-1", cropId: "rice", mandiId: "gujranwala", mandiName: "Gujranwala", minPrice: 9800, maxPrice: 12200, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(0), isDemo: true, createdAt: Date.now() - 500000 },
  { id: "demo-r-2", cropId: "rice", mandiId: "sahiwal", mandiName: "Sahiwal", minPrice: 9400, maxPrice: 11600, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(2), isDemo: true, createdAt: Date.now() - 510000 },
  { id: "demo-r-3", cropId: "rice", mandiId: "gujranwala", mandiName: "Gujranwala", minPrice: 9500, maxPrice: 11900, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(9), isDemo: true, createdAt: Date.now() - 520000 },
  { id: "demo-c-1", cropId: "cotton", mandiId: "multan", mandiName: "Multan", minPrice: 7900, maxPrice: 8650, unit: "40 kg", source: "PCGA / Mandi (Sample)", date: daysAgoDate(1), isDemo: true, createdAt: Date.now() - 600000 },
  { id: "demo-c-2", cropId: "cotton", mandiId: "bahawalpur", mandiName: "Bahawalpur", minPrice: 7750, maxPrice: 8450, unit: "40 kg", source: "PCGA / Mandi (Sample)", date: daysAgoDate(1), isDemo: true, createdAt: Date.now() - 610000 },
  { id: "demo-m-1", cropId: "maize", mandiId: "sahiwal", mandiName: "Sahiwal", minPrice: 3250, maxPrice: 3750, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(2), isDemo: true, createdAt: Date.now() - 700000 },
  { id: "demo-m-2", cropId: "maize", mandiId: "faisalabad", mandiName: "Faisalabad", minPrice: 3350, maxPrice: 3850, unit: "40 kg", source: "AMIS Punjab (Sample)", date: daysAgoDate(9), isDemo: true, createdAt: Date.now() - 710000 },
];

export function listMarketRates() {
  return [...marketRates]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    .map((r) => ({
      ...r,
      isOutdated: isRateOutdated(r.date),
    }));
}

export interface RateValidationResult {
  ok: boolean;
  error?: string;
  rate?: Omit<StoredMarketRate, "id" | "createdAt" | "isDemo">;
}

export function validateRateInput(raw: {
  crop?: unknown;
  mandi?: unknown;
  minPrice?: unknown;
  maxPrice?: unknown;
  unit?: unknown;
  source?: unknown;
  date?: unknown;
}): RateValidationResult {
  const cropRaw = String(raw.crop ?? "").trim().toLowerCase();
  const cropId = VALID_CROPS.get(cropRaw);
  if (!cropId) {
    return {
      ok: false,
      error: `Invalid crop "${cropRaw}". Allowed: ${Array.from(VALID_CROPS.keys()).join(", ")}.`,
    };
  }

  const mandiRaw = String(raw.mandi ?? "").trim();
  if (mandiRaw.length < 2 || mandiRaw.length > 60) {
    return { ok: false, error: "Mandi name must be 2 to 60 characters." };
  }
  const mandiKey = mandiRaw.toLowerCase().replace(/\s+/g, "_");
  const mandiName = KNOWN_MANDIS.get(mandiKey) ?? mandiRaw;

  const minPrice = Number(raw.minPrice);
  const maxPrice = Number(raw.maxPrice);
  if (!Number.isFinite(minPrice) || minPrice < 50 || minPrice > 500000) {
    return { ok: false, error: "Min price must be between 50 and 500,000 Rs." };
  }
  if (!Number.isFinite(maxPrice) || maxPrice < minPrice || maxPrice > 500000) {
    return {
      ok: false,
      error: "Max price must be >= Min price and <= 500,000 Rs.",
    };
  }

  const unitRaw = String(raw.unit ?? "").trim().toLowerCase().replace(/\s+/g, "");
  let unit: "40 kg" | "100 kg";
  if (unitRaw === "40kg") {
    unit = "40 kg";
  } else if (unitRaw === "100kg") {
    unit = "100 kg";
  } else {
    return { ok: false, error: 'Unit must be "40 kg" or "100 kg".' };
  }

  const source = String(raw.source ?? "").trim();
  if (source.length < 2 || source.length > 80) {
    return { ok: false, error: "Source must be 2 to 80 characters." };
  }

  const date = String(raw.date ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: "Date must be in YYYY-MM-DD format." };
  }
  const parsedMs = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(parsedMs)) {
    return { ok: false, error: "Invalid calendar date." };
  }
  const maxFutureMs = Date.now() + 2 * 86400000;
  const minPastMs = Date.now() - 5 * 365 * 86400000;
  if (parsedMs > maxFutureMs || parsedMs < minPastMs) {
    return { ok: false, error: "Date is outside valid range." };
  }

  return {
    ok: true,
    rate: {
      cropId,
      mandiId: mandiKey,
      mandiName,
      minPrice: Math.round(minPrice),
      maxPrice: Math.round(maxPrice),
      unit,
      source,
      date,
    },
  };
}

export function addMarketRate(
  rate: Omit<StoredMarketRate, "id" | "createdAt" | "isDemo">
) {
  const entry: StoredMarketRate = {
    ...rate,
    id: `rate-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
    isDemo: false,
    createdAt: Date.now(),
  };
  marketRates.unshift(entry);
  return { ...entry, isOutdated: isRateOutdated(entry.date) };
}

export function deleteMarketRate(id: string): boolean {
  const idx = marketRates.findIndex((r) => r.id === id);
  if (idx === -1) return false;
  marketRates.splice(idx, 1);
  return true;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseAndValidateCsv(csvText: string): {
  ok: boolean;
  errors?: string[];
  rates?: Array<Omit<StoredMarketRate, "id" | "createdAt" | "isDemo">>;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { ok: false, errors: ["CSV is empty."] };
  }
  if (lines.length > 201) {
    return { ok: false, errors: ["CSV cannot exceed 200 rows per upload."] };
  }

  const firstCells = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCells[0] === "crop" || firstCells[0] === "cropid";
  const startIndex = hasHeader ? 1 : 0;

  if (lines.length <= startIndex) {
    return { ok: false, errors: ["No data rows found in CSV."] };
  }

  const parsedRates: Array<Omit<StoredMarketRate, "id" | "createdAt" | "isDemo">> = [];
  const errors: string[] = [];

  for (let i = startIndex; i < lines.length; i += 1) {
    const lineNum = i + 1;
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 7) {
      errors.push(
        `Row ${lineNum}: Expected 7 columns (crop,mandi,minPrice,maxPrice,unit,source,date).`
      );
      continue;
    }
    const validation = validateRateInput({
      crop: cols[0],
      mandi: cols[1],
      minPrice: cols[2],
      maxPrice: cols[3],
      unit: cols[4],
      source: cols[5],
      date: cols[6],
    });
    if (!validation.ok || !validation.rate) {
      errors.push(`Row ${lineNum}: ${validation.error || "Invalid row."}`);
    } else {
      parsedRates.push(validation.rate);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors: errors.slice(0, 10) };
  }

  return { ok: true, rates: parsedRates };
}

export function parseAndImportCsv(csvText: string): {
  ok: boolean;
  errors?: string[];
  importedCount?: number;
} {
  const validated = parseAndValidateCsv(csvText);
  if (!validated.ok || !validated.rates) {
    return { ok: false, errors: validated.errors };
  }

  for (const r of validated.rates) {
    addMarketRate(r);
  }

  return { ok: true, importedCount: validated.rates.length };
}
