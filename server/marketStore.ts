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

const KNOWN_MANDIS = new Map<string, { id: string; name: string }>([
  ["lahore", { id: "lahore", name: "Lahore" }],
  ["multan", { id: "multan", name: "Multan" }],
  ["faisalabad", { id: "faisalabad", name: "Faisalabad" }],
  ["gujranwala", { id: "gujranwala", name: "Gujranwala" }],
  ["bahawalpur", { id: "bahawalpur", name: "Bahawalpur" }],
  ["bahawalnagar", { id: "bahawalnagar", name: "Bahawalnagar" }],
  ["bahawal_nagar", { id: "bahawalnagar", name: "Bahawalnagar" }],
  ["sahiwal", { id: "sahiwal", name: "Sahiwal" }],
  ["okara", { id: "okara", name: "Okara" }],
  ["sargodha", { id: "sargodha", name: "Sargodha" }],
  ["rahim_yar_khan", { id: "rahim_yar_khan", name: "Rahim Yar Khan" }],
  ["rahimyarkhan", { id: "rahim_yar_khan", name: "Rahim Yar Khan" }],
  ["dera_ghazi_khan", { id: "dera_ghazi_khan", name: "Dera Ghazi Khan" }],
  ["d_g_khan", { id: "dera_ghazi_khan", name: "Dera Ghazi Khan" }],
  ["dgkhan", { id: "dera_ghazi_khan", name: "Dera Ghazi Khan" }],
  ["vehari", { id: "vehari", name: "Vehari" }],
  ["khanewal", { id: "khanewal", name: "Khanewal" }],
  ["lodhran", { id: "lodhran", name: "Lodhran" }],
  ["muzaffargarh", { id: "muzaffargarh", name: "Muzaffargarh" }],
  ["layyah", { id: "layyah", name: "Layyah" }],
  ["bhakkar", { id: "bhakkar", name: "Bhakkar" }],
  ["bhakhar", { id: "bhakkar", name: "Bhakkar" }],
  ["rajanpur", { id: "rajanpur", name: "Rajanpur" }],
  ["rajan_pur", { id: "rajanpur", name: "Rajanpur" }],
  ["jhang", { id: "jhang", name: "Jhang" }],
  ["chiniot", { id: "chiniot", name: "Chiniot" }],
  ["toba_tek_singh", { id: "toba_tek_singh", name: "Toba Tek Singh" }],
  ["tobateksingh", { id: "toba_tek_singh", name: "Toba Tek Singh" }],
  ["kasur", { id: "kasur", name: "Kasur" }],
  ["sheikhupura", { id: "sheikhupura", name: "Sheikhupura" }],
  ["nankana_sahib", { id: "nankana_sahib", name: "Nankana Sahib" }],
  ["nankanasahib", { id: "nankana_sahib", name: "Nankana Sahib" }],
  ["hafizabad", { id: "hafizabad", name: "Hafizabad" }],
  ["sialkot", { id: "sialkot", name: "Sialkot" }],
  ["narowal", { id: "narowal", name: "Narowal" }],
  ["gujrat", { id: "gujrat", name: "Gujrat" }],
  ["mandi_bahauddin", { id: "mandi_bahauddin", name: "Mandi Bahauddin" }],
  ["mandibahauddin", { id: "mandi_bahauddin", name: "Mandi Bahauddin" }],
  ["pakpattan", { id: "pakpattan", name: "Pakpattan" }],
  ["pak_pattan", { id: "pakpattan", name: "Pakpattan" }],
  ["rawalpindi", { id: "rawalpindi", name: "Rawalpindi" }],
  ["attock", { id: "attock", name: "Attock" }],
  ["chakwal", { id: "chakwal", name: "Chakwal" }],
  ["jhelum", { id: "jhelum", name: "Jhelum" }],
  ["mianwali", { id: "mianwali", name: "Mianwali" }],
  ["khushab", { id: "khushab", name: "Khushab" }],
  ["talagang", { id: "talagang", name: "Talagang" }],
  ["taunsa", { id: "taunsa", name: "Taunsa" }],
  ["kot_addu", { id: "kot_addu", name: "Kot Addu" }],
  ["kotaddu", { id: "kot_addu", name: "Kot Addu" }],
  ["wazirabad", { id: "wazirabad", name: "Wazirabad" }],
  ["murree", { id: "murree", name: "Murree" }],
  ["islamabad", { id: "islamabad", name: "Islamabad" }],
  ["sukkur", { id: "sukkur", name: "Sukkur" }],
  ["larkana", { id: "larkana", name: "Larkana" }],
  ["hyderabad", { id: "hyderabad", name: "Hyderabad" }],
  ["mirpurkhas", { id: "mirpurkhas", name: "Mirpurkhas" }],
  ["shaheed_benazirabad", { id: "shaheed_benazirabad", name: "Nawabshah (SBA)" }],
  ["nawabshah", { id: "shaheed_benazirabad", name: "Nawabshah (SBA)" }],
  ["nawabshah_sba", { id: "shaheed_benazirabad", name: "Nawabshah (SBA)" }],
  ["ghotki", { id: "ghotki", name: "Ghotki" }],
  ["khairpur", { id: "khairpur", name: "Khairpur" }],
  ["jacobabad", { id: "jacobabad", name: "Jacobabad" }],
  ["sanghar", { id: "sanghar", name: "Sanghar" }],
  ["badin", { id: "badin", name: "Badin" }],
  ["thatta", { id: "thatta", name: "Thatta" }],
  ["karachi", { id: "karachi", name: "Karachi" }],
  ["peshawar", { id: "peshawar", name: "Peshawar" }],
  ["mardan", { id: "mardan", name: "Mardan" }],
  ["charsadda", { id: "charsadda", name: "Charsadda" }],
  ["swabi", { id: "swabi", name: "Swabi" }],
  ["nowshera", { id: "nowshera", name: "Nowshera" }],
  ["swat", { id: "swat", name: "Swat" }],
  ["di_khan", { id: "di_khan", name: "D.I. Khan" }],
  ["d_i_khan", { id: "di_khan", name: "D.I. Khan" }],
  ["dikhan", { id: "di_khan", name: "D.I. Khan" }],
  ["dera_ismail_khan", { id: "di_khan", name: "D.I. Khan" }],
  ["bannu", { id: "bannu", name: "Bannu" }],
  ["kohat", { id: "kohat", name: "Kohat" }],
  ["haripur", { id: "haripur", name: "Haripur" }],
  ["mansehra", { id: "mansehra", name: "Mansehra" }],
  ["abbottabad", { id: "abbottabad", name: "Abbottabad" }],
  ["quetta", { id: "quetta", name: "Quetta" }],
  ["nasirabad", { id: "nasirabad", name: "Nasirabad" }],
  ["jaffarabad", { id: "jaffarabad", name: "Jaffarabad" }],
  ["sibi", { id: "sibi", name: "Sibi" }],
  ["turbat", { id: "turbat", name: "Turbat (Kech)" }],
  ["turbat_kech", { id: "turbat", name: "Turbat (Kech)" }],
  ["muzaffarabad", { id: "muzaffarabad", name: "Muzaffarabad" }],
  ["mirpur_ajk", { id: "mirpur_ajk", name: "Mirpur (AJK)" }],
  ["gilgit", { id: "gilgit", name: "Gilgit" }],
  ["skardu", { id: "skardu", name: "Skardu" }],
  ["abdul_hakim", { id: "abdul_hakim", name: "Abdul Hakim" }],
  ["abdulhakim", { id: "abdul_hakim", name: "Abdul Hakim" }],
  ["ahmad_pur_east", { id: "ahmad_pur_east", name: "Ahmad Pur East" }],
  ["ahmadpureast", { id: "ahmad_pur_east", name: "Ahmad Pur East" }],
  ["arifwala", { id: "arifwala", name: "Arifwala" }],
  ["arif_wala", { id: "arifwala", name: "Arifwala" }],
  ["burewala", { id: "burewala", name: "Burewala" }],
  ["bure_wala", { id: "burewala", name: "Burewala" }],
  ["chishtian", { id: "chishtian", name: "Chishtian" }],
  ["depalpur", { id: "depalpur", name: "Depalpur" }],
  ["hasilpur", { id: "hasilpur", name: "Hasilpur" }],
  ["hasil_pur", { id: "hasilpur", name: "Hasilpur" }],
  ["jampur", { id: "jampur", name: "Jampur" }],
  ["jam_pur", { id: "jampur", name: "Jampur" }],
  ["khanpur", { id: "khanpur", name: "Khanpur" }],
  ["khan_pur", { id: "khanpur", name: "Khanpur" }],
  ["mian_channu", { id: "mian_channu", name: "Mian Channu" }],
  ["mianchannu", { id: "mian_channu", name: "Mian Channu" }],
  ["pattoki", { id: "pattoki", name: "Pattoki" }],
  ["pir_mahal", { id: "pir_mahal", name: "Pir Mahal" }],
  ["pirmahal", { id: "pir_mahal", name: "Pir Mahal" }],
  ["sadiqabad", { id: "sadiqabad", name: "Sadiqabad" }],
  ["sadiq_abad", { id: "sadiqabad", name: "Sadiqabad" }],
  ["gujar_khan", { id: "gujar_khan", name: "Gujar Khan" }],
  ["gujarkhan", { id: "gujar_khan", name: "Gujar Khan" }],
  ["kahror_pacca", { id: "kahror_pacca", name: "Kahror Pacca" }],
  ["kahrorpacca", { id: "kahror_pacca", name: "Kahror Pacca" }],
  ["phool_nagar", { id: "phool_nagar", name: "Phool Nagar" }],
  ["phoolnagar", { id: "phool_nagar", name: "Phool Nagar" }],
  ["kalur_kot", { id: "kalur_kot", name: "Kalur Kot" }],
  ["kalurkot", { id: "kalur_kot", name: "Kalur Kot" }],
  ["renala_khurd", { id: "renala_khurd", name: "Renala Khurd" }],
  ["renalakhurd", { id: "renala_khurd", name: "Renala Khurd" }],
  ["kabirwala", { id: "kabirwala", name: "Kabirwala" }],
  ["kabir_wala", { id: "kabirwala", name: "Kabirwala" }],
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
  const rawMandiSlug = mandiRaw
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  const knownMandi = KNOWN_MANDIS.get(rawMandiSlug);
  const mandiKey = knownMandi?.id ?? (rawMandiSlug.length >= 2 ? rawMandiSlug : "mandi");
  const mandiName = knownMandi?.name ?? mandiRaw;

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
