import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export interface ScrapedMandiRate {
  id: string;
  cropId: string;
  cropName: string;
  mandiId: string;
  mandiName: string;
  city: string;
  pricePer40Kg: number;
  minPrice: number;
  maxPrice: number;
  unit: "40 kg";
  source: string;
  sourceKey: "amis" | "mandioye";
  date: string; // YYYY-MM-DD (Asia/Karachi)
  isDemo: false;
  createdAt: number;
}

export interface MandiSyncStatus {
  todayDate: string;
  yesterdayDate: string;
  lastSyncAt: number | null;
  lastSyncStatus: "idle" | "ok" | "partial" | "error";
  lastError: string;
  nextScheduledAt: number;
  scheduleLabel: string;
  sourceCounts: {
    amis: number;
    mandioye: number;
  };
  rates: ScrapedMandiRate[];
}

const AMIS_COMMODITIES: Array<{
  commodityId: number;
  cropId: string;
  cropName: string;
}> = [
  { commodityId: 1, cropId: "wheat", cropName: "Wheat" },
  { commodityId: 49, cropId: "cotton", cropName: "Cotton" },
  { commodityId: 3, cropId: "rice", cropName: "Rice" },
  { commodityId: 17, cropId: "maize", cropName: "Maize" },
  { commodityId: 125, cropId: "sugarcane", cropName: "Sugarcane" },
  { commodityId: 21, cropId: "potato", cropName: "Potato" },
  { commodityId: 26, cropId: "tomato", cropName: "Tomato" },
  { commodityId: 23, cropId: "onion", cropName: "Onion" },
  { commodityId: 84, cropId: "chilli", cropName: "Chilli" },
  { commodityId: 48, cropId: "mango", cropName: "Mango" },
];

const MANDIOYE_QUERIES: Array<{
  query: string;
  cropId: string;
  cropName: string;
}> = [
  { query: "wheat", cropId: "wheat", cropName: "Wheat" },
  { query: "cotton", cropId: "cotton", cropName: "Cotton" },
  { query: "rice", cropId: "rice", cropName: "Rice" },
  { query: "maize", cropId: "maize", cropName: "Maize" },
  { query: "sugarcane", cropId: "sugarcane", cropName: "Sugarcane" },
  { query: "potato", cropId: "potato", cropName: "Potato" },
  { query: "tomato", cropId: "tomato", cropName: "Tomato" },
  { query: "onion", cropId: "onion", cropName: "Onion" },
  { query: "chilli", cropId: "chilli", cropName: "Chilli" },
];

export function getPktDateStr(offsetDays = 0): string {
  const targetMs = Date.now() + offsetDays * 86400000;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(targetMs));
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function getNext8AmPktTimestamp(): number {
  const now = new Date();
  const pktParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const getNum = (t: string) =>
    Number(pktParts.find((p) => p.type === t)?.value ?? 0);
  const y = getNum("year");
  const m = getNum("month");
  const d = getNum("day");
  const h = getNum("hour") % 24;
  const min = getNum("minute");
  const sec = getNum("second");

  // Asia/Karachi is fixed UTC+5 (no DST).
  // 08:00:00 PKT == 03:00:00 UTC of the same PKT calendar date.
  const today8AmUtcMs = Date.UTC(y, m - 1, d, 3, 0, 0, 0);
  const currentPktSecondsSinceMidnight = h * 3600 + min * 60 + sec;
  if (currentPktSecondsSinceMidnight < 8 * 3600) {
    return today8AmUtcMs;
  }
  return today8AmUtcMs + 86400000;
}

const CITY_ALIASES = new Map<string, { id: string; name: string }>([
  ["bahawalpur", { id: "bahawalpur", name: "Bahawalpur" }],
  ["bahawalnagar", { id: "bahawalnagar", name: "Bahawalnagar" }],
  ["bahawal_nagar", { id: "bahawalnagar", name: "Bahawalnagar" }],
  ["bhakhar", { id: "bhakkar", name: "Bhakkar" }],
  ["bhakkar", { id: "bhakkar", name: "Bhakkar" }],
  ["dgkhan", { id: "dera_ghazi_khan", name: "Dera Ghazi Khan" }],
  ["d_g_khan", { id: "dera_ghazi_khan", name: "Dera Ghazi Khan" }],
  ["deraghazikhan", { id: "dera_ghazi_khan", name: "Dera Ghazi Khan" }],
  ["dera_ghazi_khan", { id: "dera_ghazi_khan", name: "Dera Ghazi Khan" }],
  ["dikhan", { id: "di_khan", name: "D.I. Khan" }],
  ["d_i_khan", { id: "di_khan", name: "D.I. Khan" }],
  ["dera_ismail_khan", { id: "di_khan", name: "D.I. Khan" }],
  ["nawabshah", { id: "shaheed_benazirabad", name: "Nawabshah (SBA)" }],
  ["nawabshah_sba", { id: "shaheed_benazirabad", name: "Nawabshah (SBA)" }],
  ["shaheed_benazirabad", { id: "shaheed_benazirabad", name: "Nawabshah (SBA)" }],
  ["kotaddu", { id: "kot_addu", name: "Kot Addu" }],
  ["kot_addu", { id: "kot_addu", name: "Kot Addu" }],
  ["abdulhakim", { id: "abdul_hakim", name: "Abdul Hakim" }],
  ["abdul_hakim", { id: "abdul_hakim", name: "Abdul Hakim" }],
  ["ahmadpureast", { id: "ahmad_pur_east", name: "Ahmad Pur East" }],
  ["ahmedpureast", { id: "ahmad_pur_east", name: "Ahmad Pur East" }],
  ["ahmad_pur_east", { id: "ahmad_pur_east", name: "Ahmad Pur East" }],
  ["pirmahal", { id: "pir_mahal", name: "Pir Mahal" }],
  ["pir_mahal", { id: "pir_mahal", name: "Pir Mahal" }],
  ["mamunkanjan", { id: "mamu_kanjan", name: "Mamu Kanjan" }],
  ["mamu_kanjan", { id: "mamu_kanjan", name: "Mamu Kanjan" }],
  ["rahimyarkhan", { id: "rahim_yar_khan", name: "Rahim Yar Khan" }],
  ["rahim_yar_khan", { id: "rahim_yar_khan", name: "Rahim Yar Khan" }],
  ["rykhan", { id: "rahim_yar_khan", name: "Rahim Yar Khan" }],
  ["ttsingh", { id: "toba_tek_singh", name: "Toba Tek Singh" }],
  ["tobateksingh", { id: "toba_tek_singh", name: "Toba Tek Singh" }],
  ["toba_tek_singh", { id: "toba_tek_singh", name: "Toba Tek Singh" }],
  ["mbgdin", { id: "mandi_bahauddin", name: "Mandi Bahauddin" }],
  ["mandibahauddin", { id: "mandi_bahauddin", name: "Mandi Bahauddin" }],
  ["mandi_bahauddin", { id: "mandi_bahauddin", name: "Mandi Bahauddin" }],
  ["gujarkhan", { id: "gujar_khan", name: "Gujar Khan" }],
  ["gujar_khan", { id: "gujar_khan", name: "Gujar Khan" }],
  ["kahrorpacca", { id: "kahror_pacca", name: "Kahror Pacca" }],
  ["kahror_pacca", { id: "kahror_pacca", name: "Kahror Pacca" }],
  ["phoolnagar", { id: "phool_nagar", name: "Phool Nagar" }],
  ["phool_nagar", { id: "phool_nagar", name: "Phool Nagar" }],
  ["sadiqabad", { id: "sadiqabad", name: "Sadiqabad" }],
  ["sadiq_abad", { id: "sadiqabad", name: "Sadiqabad" }],
  ["kalurkot", { id: "kalur_kot", name: "Kalur Kot" }],
  ["kalur_kot", { id: "kalur_kot", name: "Kalur Kot" }],
  ["renalakhurd", { id: "renala_khurd", name: "Renala Khurd" }],
  ["renala_khurd", { id: "renala_khurd", name: "Renala Khurd" }],
  ["arifwala", { id: "arifwala", name: "Arifwala" }],
  ["arif_wala", { id: "arifwala", name: "Arifwala" }],
  ["burewala", { id: "burewala", name: "Burewala" }],
  ["bure_wala", { id: "burewala", name: "Burewala" }],
  ["jampur", { id: "jampur", name: "Jampur" }],
  ["jam_pur", { id: "jampur", name: "Jampur" }],
  ["pakpattan", { id: "pakpattan", name: "Pakpattan" }],
  ["pak_pattan", { id: "pakpattan", name: "Pakpattan" }],
  ["rajanpur", { id: "rajanpur", name: "Rajanpur" }],
  ["rajan_pur", { id: "rajanpur", name: "Rajanpur" }],
  ["talagang", { id: "talagang", name: "Talagang" }],
  ["kabirwala", { id: "kabirwala", name: "Kabirwala" }],
  ["kabir_wala", { id: "kabirwala", name: "Kabirwala" }],
  ["mianchannu", { id: "mian_channu", name: "Mian Channu" }],
  ["mian_channu", { id: "mian_channu", name: "Mian Channu" }],
  ["khanpur", { id: "khanpur", name: "Khanpur" }],
  ["khan_pur", { id: "khanpur", name: "Khanpur" }],
  ["hasilpur", { id: "hasilpur", name: "Hasilpur" }],
  ["hasil_pur", { id: "hasilpur", name: "Hasilpur" }],
  ["tandlianwala", { id: "tandlianwala", name: "Tandlianwala" }],
  ["tandlian_wala", { id: "tandlianwala", name: "Tandlianwala" }],
  ["nankanasahib", { id: "nankana_sahib", name: "Nankana Sahib" }],
  ["nankana_sahib", { id: "nankana_sahib", name: "Nankana Sahib" }],
  ["kotmomin", { id: "kot_momin", name: "Kot Momin" }],
  ["kot_momin", { id: "kot_momin", name: "Kot Momin" }],
  ["pinddadankhan", { id: "pind_dadan_khan", name: "Pind Dadan Khan" }],
  ["pind_dadan_khan", { id: "pind_dadan_khan", name: "Pind Dadan Khan" }],
  ["fatehjang", { id: "fateh_jang", name: "Fateh Jang" }],
  ["fateh_jang", { id: "fateh_jang", name: "Fateh Jang" }],
  ["fortabbas", { id: "fort_abbas", name: "Fort Abbas" }],
  ["fort_abbas", { id: "fort_abbas", name: "Fort Abbas" }],
  ["haroonabad", { id: "haroonabad", name: "Haroonabad" }],
  ["haroon_abad", { id: "haroonabad", name: "Haroonabad" }],
  ["liaquatpur", { id: "liaquatpur", name: "Liaquatpur" }],
  ["liaquat_pur", { id: "liaquatpur", name: "Liaquatpur" }],
  ["alipurchattha", { id: "alipur_chattha", name: "Alipur Chattha" }],
  ["alipur_chattha", { id: "alipur_chattha", name: "Alipur Chattha" }],
  ["sanglahill", { id: "sangla_hill", name: "Sangla Hill" }],
  ["sangla_hill", { id: "sangla_hill", name: "Sangla Hill" }],
  ["chakjhumra", { id: "chak_jhumra", name: "Chak Jhumra" }],
  ["chak_jhumra", { id: "chak_jhumra", name: "Chak Jhumra" }],
  ["pindibhattian", { id: "pindi_bhattian", name: "Pindi Bhattian" }],
  ["pindi_bhattian", { id: "pindi_bhattian", name: "Pindi Bhattian" }],
  ["hassanabdal", { id: "hassan_abdal", name: "Hassan Abdal" }],
  ["hassan_abdal", { id: "hassan_abdal", name: "Hassan Abdal" }],
  ["kallarkahar", { id: "kallar_kahar", name: "Kallar Kahar" }],
  ["kallar_kahar", { id: "kallar_kahar", name: "Kallar Kahar" }],
  ["taunsasharif", { id: "taunsa", name: "Taunsa" }],
  ["taunsa_sharif", { id: "taunsa", name: "Taunsa" }],
  ["taunsa", { id: "taunsa", name: "Taunsa" }],
  ["depalpur", { id: "depalpur", name: "Depalpur" }],
  ["dipalpur", { id: "depalpur", name: "Depalpur" }],
  ["sheikhupura", { id: "sheikhupura", name: "Sheikhupura" }],
  ["shaikhupura", { id: "sheikhupura", name: "Sheikhupura" }],
  ["dunyapur", { id: "dunyapur", name: "Dunyapur" }],
  ["duniyapur", { id: "dunyapur", name: "Dunyapur" }],
  ["mailsi", { id: "mailsi", name: "Mailsi" }],
  ["mailisi", { id: "mailsi", name: "Mailsi" }],
]);

function slugifyCity(raw: string): string {
  const clean = raw
    .trim()
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  const alias = CITY_ALIASES.get(clean);
  if (alias) return alias.id;
  return clean.length >= 2 ? clean : "mandi";
}

function toTitleCaseCity(str: string): string {
  return str
    .toLowerCase()
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function normalizeCityDisplay(raw: string): string {
  const cleaned = raw
    .replace(/&nbsp;?/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  if (!cleaned) return "Mandi";
  const key = cleaned
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  const mapped = CITY_ALIASES.get(key)?.name;
  if (mapped) return mapped;
  // Convert ALL-CAPS or all-lowercase names cleanly to Title Case
  if (cleaned === cleaned.toUpperCase() || cleaned === cleaned.toLowerCase()) {
    return toTitleCaseCity(cleaned);
  }
  return cleaned;
}

function convertTo40Kg(value: number, unitText: string): number {
  const normalizedUnit = unitText.toLowerCase().replace(/\s+/g, "");
  if (normalizedUnit.includes("40kg")) {
    return Math.round(value);
  }
  if (normalizedUnit.includes("50kg")) {
    return Math.round(value * 0.8);
  }
  // Both amis.pk and mandioye.com publish wholesale rates in Rs/100Kg by default
  return Math.round(value * 0.4);
}

function isReasonable40KgPrice(price: number): boolean {
  return Number.isFinite(price) && price >= 50 && price <= 500000;
}

async function fetchHtmlResilient(url: string, timeoutMs = 10000): Promise<string> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "User-Agent": "KisanDost/1.0 (+https://amis.pk)",
        Connection: "close",
      },
    });
    if (res.ok) {
      return await res.text();
    }
  } catch {
    // Fallback to curl when Node fetch hits proxy TLS mismatches
  }

  const maxSec = Math.max(5, Math.ceil(timeoutMs / 1000));
  const { stdout } = await execFileAsync(
    "curl",
    [
      "-fsSL",
      "--max-time",
      String(maxSec),
      "-L",
      "-H",
      "User-Agent: KisanDost/1.0",
      url,
    ],
    { timeout: timeoutMs + 2000, maxBuffer: 4 * 1024 * 1024 }
  );
  return stdout;
}

function parseAmisDatedStr(html: string): string {
  const m = html.match(/Dated\s*:\s*(\d{1,2})[-/](\d{1,2})[-/](\d{4})/i);
  if (m) {
    const dd = m[1].padStart(2, "0");
    const mm = m[2].padStart(2, "0");
    const yyyy = m[3];
    return `${yyyy}-${mm}-${dd}`;
  }
  return getPktDateStr(0);
}

function stripTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;?/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function parseNumberCell(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned || cleaned === "-" || cleaned === "N/A") return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

async function fetchFromAmisPk(): Promise<ScrapedMandiRate[]> {
  const results: ScrapedMandiRate[] = [];
  const seen = new Set<string>();

  await Promise.allSettled(
    AMIS_COMMODITIES.map(async (item) => {
      const url = `http://www.amis.pk/ViewPrices.aspx?searchType=0&commodityId=${item.commodityId}`;
      const html = await fetchHtmlResilient(url, 9000);
      const rateDate = parseAmisDatedStr(html);
      const unitHint = /Rs\/40\s*Kg/i.test(html) ? "Rs/40Kg" : "Rs/100Kg";

      const trList = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
      for (const tr of trList) {
        const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) =>
          stripTags(m[1])
        );
        if (tds.length < 5) continue;

        // AMIS ViewPrices puts "<rowNum>&nbsp <City>" in tds[0], "Graph" in tds[1], Min/Max/FQP in tds[2..4]
        const firstCell = tds[0].trim();
        if (!/^\d+\s+/.test(firstCell)) continue;

        const cityRaw = normalizeCityDisplay(firstCell.replace(/^\d+\s+/, ""));
        if (!cityRaw || cityRaw.length < 2 || cityRaw.toLowerCase() === "graph") {
          continue;
        }

        const isGraphCol1 = tds[1].toLowerCase().includes("graph");
        const minRaw = parseNumberCell(tds[isGraphCol1 ? 2 : 3] ?? "");
        const maxRaw = parseNumberCell(tds[isGraphCol1 ? 3 : 4] ?? "");
        const fqpRaw = parseNumberCell(tds[isGraphCol1 ? 4 : 5] ?? "");

        const baseMin = minRaw ?? fqpRaw ?? maxRaw;
        const baseMax = maxRaw ?? fqpRaw ?? minRaw;
        const baseAvg =
          fqpRaw ??
          (baseMin && baseMax ? (baseMin + baseMax) / 2 : baseMin ?? baseMax);

        if (!baseMin || !baseMax || !baseAvg) continue;

        const min40 = convertTo40Kg(Math.min(baseMin, baseMax), unitHint);
        const max40 = convertTo40Kg(Math.max(baseMin, baseMax), unitHint);
        const avg40 = convertTo40Kg(baseAvg, unitHint);

        if (
          !isReasonable40KgPrice(min40) ||
          !isReasonable40KgPrice(max40) ||
          !isReasonable40KgPrice(avg40)
        ) {
          continue;
        }

        const mandiId = slugifyCity(cityRaw);
        const dedupKey = `amis_${item.cropId}_${mandiId}_${rateDate}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);

        results.push({
          id: dedupKey,
          cropId: item.cropId,
          cropName: item.cropName,
          mandiId,
          mandiName: cityRaw,
          city: cityRaw,
          pricePer40Kg: avg40,
          minPrice: min40,
          maxPrice: Math.max(min40, max40),
          unit: "40 kg",
          source: "amis.pk (Punjab Govt)",
          sourceKey: "amis",
          date: rateDate,
          isDemo: false,
          createdAt: Date.now(),
        });
      }
    })
  );

  // Homepage quick bulletin fallback if ViewPrices failed
  if (results.length === 0) {
    try {
      const homeHtml = await fetchHtmlResilient("http://www.amis.pk/", 9000);
      const tableMatch = homeHtml.match(
        /id="ModulePrices_GridView1"[\s\S]*?<\/table>/i
      );
      if (tableMatch) {
        const rows = tableMatch[0].match(/<tr[\s\S]*?<\/tr>/gi) || [];
        const cities = ["Lahore", "Faisalabad", "Rawalpindi", "Multan", "Okara"];
        const today = getPktDateStr(0);
        const cropMap: Array<[RegExp, string, string]> = [
          [/potato/i, "potato", "Potato"],
          [/onion/i, "onion", "Onion"],
          [/tomato/i, "tomato", "Tomato"],
          [/chilli/i, "chilli", "Chilli"],
        ];

        for (const row of rows.slice(1)) {
          const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(
            (m) => stripTags(m[1])
          );
          if (cells.length < 6) continue;
          const matchedCrop = cropMap.find(([re]) => re.test(cells[0]));
          if (!matchedCrop) continue;

          const [, cropId, cropName] = matchedCrop;
          for (let i = 0; i < cities.length; i += 1) {
            const val = parseNumberCell(cells[i + 1]);
            if (!val) continue;
            const p40 = convertTo40Kg(val, "Rs/100Kg");
            if (!isReasonable40KgPrice(p40)) continue;
            const city = cities[i];
            const mandiId = slugifyCity(city);
            const id = `amis_${cropId}_${mandiId}_${today}`;
            if (seen.has(id)) continue;
            seen.add(id);
            results.push({
              id,
              cropId,
              cropName,
              mandiId,
              mandiName: city,
              city,
              pricePer40Kg: p40,
              minPrice: p40,
              maxPrice: p40,
              unit: "40 kg",
              source: "amis.pk (Punjab Govt)",
              sourceKey: "amis",
              date: today,
              isDemo: false,
              createdAt: Date.now(),
            });
          }
        }
      }
    } catch {
      // Handled by caller
    }
  }

  return results;
}

function mapMandioyeCommodity(
  slug: string,
  name: string,
  fallbackCropId: string,
  fallbackCropName: string
): { cropId: string; cropName: string } | null {
  const hay = `${slug} ${name}`.toLowerCase();
  if (hay.includes("straw") || hay.includes("sweet potato")) return null;
  if (hay.includes("wheat")) return { cropId: "wheat", cropName: "Wheat" };
  if (hay.includes("cotton") || hay.includes("phutti"))
    return { cropId: "cotton", cropName: "Cotton" };
  if (hay.includes("rice") || hay.includes("paddy"))
    return { cropId: "rice", cropName: "Rice" };
  if (hay.includes("maize")) return { cropId: "maize", cropName: "Maize" };
  if (hay.includes("sugarcane"))
    return { cropId: "sugarcane", cropName: "Sugarcane" };
  if (hay.includes("potato")) return { cropId: "potato", cropName: "Potato" };
  if (hay.includes("tomato")) return { cropId: "tomato", cropName: "Tomato" };
  if (hay.includes("onion")) return { cropId: "onion", cropName: "Onion" };
  if (hay.includes("chilli")) return { cropId: "chilli", cropName: "Chilli" };
  if (hay.includes("mango")) return { cropId: "mango", cropName: "Mango" };
  return { cropId: fallbackCropId, cropName: fallbackCropName };
}

function extractJsStringField(objChunk: string, field: string): string {
  const re = new RegExp(`${field}\\s*:\\s*"([^"]*)"`, "i");
  return objChunk.match(re)?.[1] ?? "";
}

function extractJsNumberField(objChunk: string, field: string): number | null {
  const re = new RegExp(`${field}\\s*:\\s*(\\d+(?:\\.\\d+)?)`, "i");
  const raw = objChunk.match(re)?.[1];
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

async function fetchFromMandioye(): Promise<ScrapedMandiRate[]> {
  const results: ScrapedMandiRate[] = [];
  const seen = new Set<string>();

  await Promise.allSettled(
    MANDIOYE_QUERIES.map(async (q) => {
      const url = `https://mandioye.com/amis?q=${encodeURIComponent(q.query)}`;
      const html = await fetchHtmlResilient(url, 10000);
      const itemsIdx = html.indexOf("items:[");
      if (itemsIdx === -1) return;

      const slice = html.slice(itemsIdx, itemsIdx + 65000);
      const endBracket = slice.indexOf("]");
      const itemsBlock = endBracket !== -1 ? slice.slice(0, endBracket + 1) : slice;

      const objMatches = itemsBlock.match(/\{[^{}]+\}/g) || [];
      for (const chunk of objMatches) {
        const commoditySlug = extractJsStringField(chunk, "commoditySlug");
        const commodityName = extractJsStringField(chunk, "commodityName");
        const cityNameRaw = extractJsStringField(chunk, "cityName");
        const priceDate = extractJsStringField(chunk, "priceDate");
        const unitStr = extractJsStringField(chunk, "unit") || "Rs/100Kg";

        if (!cityNameRaw || !/^\d{4}-\d{2}-\d{2}$/.test(priceDate)) continue;
        const mappedCrop = mapMandioyeCommodity(
          commoditySlug,
          commodityName,
          q.cropId,
          q.cropName
        );
        if (!mappedCrop) continue;

        const minRaw = extractJsNumberField(chunk, "min");
        const maxRaw = extractJsNumberField(chunk, "max");
        const fqpRaw = extractJsNumberField(chunk, "fqp");
        const avgRaw = extractJsNumberField(chunk, "avgPrice");

        const baseAvg = avgRaw ?? fqpRaw ?? maxRaw ?? minRaw;
        const baseMin = minRaw ?? baseAvg;
        const baseMax = maxRaw ?? baseAvg;
        if (!baseAvg || !baseMin || !baseMax) continue;

        const avg40 = convertTo40Kg(baseAvg, unitStr);
        const min40 = convertTo40Kg(Math.min(baseMin, baseMax), unitStr);
        const max40 = convertTo40Kg(Math.max(baseMin, baseMax), unitStr);

        if (
          !isReasonable40KgPrice(avg40) ||
          !isReasonable40KgPrice(min40) ||
          !isReasonable40KgPrice(max40)
        ) {
          continue;
        }

        const city = normalizeCityDisplay(cityNameRaw);
        const mandiId = slugifyCity(city);
        const id = `mandioye_${mappedCrop.cropId}_${mandiId}_${priceDate}`;
        if (seen.has(id)) continue;
        seen.add(id);

        results.push({
          id,
          cropId: mappedCrop.cropId,
          cropName: mappedCrop.cropName,
          mandiId,
          mandiName: city,
          city,
          pricePer40Kg: avg40,
          minPrice: min40,
          maxPrice: Math.max(min40, max40),
          unit: "40 kg",
          source: "mandioye.com",
          sourceKey: "mandioye",
          date: priceDate,
          isDemo: false,
          createdAt: Date.now(),
        });
      }
    })
  );

  return results;
}

class MandiRateSyncService {
  private historicalRates = new Map<string, ScrapedMandiRate>();
  private lastSyncAt: number | null = null;
  private lastSyncStatus: "idle" | "ok" | "partial" | "error" = "idle";
  private lastError = "";
  private sourceCounts = { amis: 0, mandioye: 0 };
  private schedulerTimer: ReturnType<typeof setTimeout> | null = null;
  private activeSyncPromise: Promise<MandiSyncStatus> | null = null;

  startDailyScheduler() {
    this.scheduleNext8AmPkt();
    // Warm up in background on server start so today's/yesterday's live rates are ready immediately
    void this.syncNow().catch(() => undefined);
  }

  private scheduleNext8AmPkt() {
    if (this.schedulerTimer) {
      clearTimeout(this.schedulerTimer);
    }
    const nextRunMs = getNext8AmPktTimestamp();
    const delayMs = Math.max(5000, nextRunMs - Date.now());
    this.schedulerTimer = setTimeout(() => {
      void this.syncNow()
        .catch(() => undefined)
        .finally(() => {
          this.scheduleNext8AmPkt();
        });
    }, delayMs);
    if (typeof this.schedulerTimer.unref === "function") {
      this.schedulerTimer.unref();
    }
  }

  async syncNow(force = false): Promise<MandiSyncStatus> {
    if (this.activeSyncPromise) {
      return this.activeSyncPromise;
    }

    // Cooldown of 30s unless forced or never synced
    if (
      !force &&
      this.lastSyncAt &&
      Date.now() - this.lastSyncAt < 30 * 1000 &&
      this.historicalRates.size > 0
    ) {
      return this.getStatus();
    }

    this.activeSyncPromise = (async () => {
      try {
        const [amisRes, mandioyeRes] = await Promise.allSettled([
          fetchFromAmisPk(),
          fetchFromMandioye(),
        ]);

        const amisRates = amisRes.status === "fulfilled" ? amisRes.value : [];
        const mandioyeRates =
          mandioyeRes.status === "fulfilled" ? mandioyeRes.value : [];

        for (const r of [...amisRates, ...mandioyeRates]) {
          this.historicalRates.set(r.id, r);
        }

        // Keep cache bounded to last 7 days
        const cutoff = getPktDateStr(-7);
        for (const [key, item] of this.historicalRates.entries()) {
          if (item.date < cutoff) {
            this.historicalRates.delete(key);
          }
        }

        this.sourceCounts = {
          amis: amisRates.length,
          mandioye: mandioyeRates.length,
        };
        this.lastSyncAt = Date.now();

        if (amisRates.length > 0 && mandioyeRates.length > 0) {
          this.lastSyncStatus = "ok";
          this.lastError = "";
        } else if (amisRates.length > 0 || mandioyeRates.length > 0) {
          this.lastSyncStatus = "partial";
          this.lastError =
            amisRates.length === 0
              ? "amis.pk did not return data right now"
              : "mandioye.com did not return data right now";
        } else {
          this.lastSyncStatus = "error";
          this.lastError = "Unable to reach amis.pk or mandioye.com right now.";
        }
      } catch (err) {
        this.lastSyncStatus = "error";
        this.lastError = err instanceof Error ? err.message : "Sync failed";
      } finally {
        this.activeSyncPromise = null;
      }

      return this.getStatus();
    })();

    return this.activeSyncPromise;
  }

  getStatus(): MandiSyncStatus {
    const rates = Array.from(this.historicalRates.values()).sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        a.cropName.localeCompare(b.cropName) ||
        a.city.localeCompare(b.city)
    );
    return {
      todayDate: getPktDateStr(0),
      yesterdayDate: getPktDateStr(-1),
      lastSyncAt: this.lastSyncAt,
      lastSyncStatus: this.lastSyncStatus,
      lastError: this.lastError,
      nextScheduledAt: getNext8AmPktTimestamp(),
      scheduleLabel: "08:00 AM PKT (Asia/Karachi)",
      sourceCounts: { ...this.sourceCounts },
      rates,
    };
  }
}

export const mandiSyncService = new MandiRateSyncService();
