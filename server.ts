import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execFile } from "child_process";
import { promisify } from "util";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import {
  addMarketRate,
  claimFirstRunPassword,
  deleteMarketRate,
  getAdminAuthStatus,
  issueAdminToken,
  listMarketRates,
  parseAndImportCsv,
  parseAndValidateCsv,
  revokeAdminToken,
  validateRateInput,
  verifyAdminBearerToken,
  verifyAdminPassword,
} from "./server/marketStore.ts";
import { mandiSyncService } from "./server/mandiSync.ts";
import {
  addPestReport,
  approvePestReport,
  deletePestReport,
  listPestReports,
  validatePestReportInput,
} from "./server/pestStore.ts";
import {
  addDiseaseEntry,
  confirmDiseaseEntry,
  deleteDiseaseEntry,
  listDiseaseEntries,
  matchDiagnosisWithReference,
  updateDiseaseEntry,
  validateDiseaseEntryInput,
} from "./server/diseaseStore.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const execFileAsync = promisify(execFile);

const PORT = Number(process.env.PORT) || 3000;

const weatherResponseCache = new Map<string, { data: unknown; fetchedAt: number }>();
const WEATHER_CACHE_FRESH_MS = 3 * 60 * 1000;
const WEATHER_CACHE_MAX_STALE_MS = 6 * 60 * 60 * 1000;

class WeatherUpstreamError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 502, code = "WEATHER_UPSTREAM_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function fetchOpenMeteoJson<T>(url: string, cacheKey: string): Promise<T> {
  const now = Date.now();
  const cached = weatherResponseCache.get(cacheKey);
  if (cached && now - cached.fetchedAt < WEATHER_CACHE_FRESH_MS) {
    return cached.data as T;
  }

  let lastErr: unknown = null;

  // Attempt 1: Node fetch with Connection: close to avoid stale proxy keep-alive TLS sockets
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5500),
      headers: {
        "User-Agent": "KisanDost/1.0",
        Connection: "close",
      },
    });
    if (!res.ok) {
      throw new WeatherUpstreamError(
        `Weather service responded with ${res.status}`,
        502,
        "WEATHER_UPSTREAM_ERROR"
      );
    }
    const parsed = (await res.json()) as T;
    weatherResponseCache.set(cacheKey, { data: parsed, fetchedAt: Date.now() });
    return parsed;
  } catch (err) {
    lastErr = err;
  }

  // Attempt 2: curl fallback (handles egress proxy TLS cleanly when undici hits record header errors)
  try {
    const { stdout } = await execFileAsync(
      "curl",
      ["-fsSL", "--max-time", "7", "-H", "User-Agent: KisanDost/1.0", url],
      { timeout: 8000, maxBuffer: 2 * 1024 * 1024 }
    );
    const parsed = JSON.parse(stdout) as T;
    weatherResponseCache.set(cacheKey, { data: parsed, fetchedAt: Date.now() });
    return parsed;
  } catch (err) {
    lastErr = err;
  }

  // Attempt 3: Fall back to last real Open-Meteo response for this location if reasonably recent
  if (cached && now - cached.fetchedAt < WEATHER_CACHE_MAX_STALE_MS) {
    return cached.data as T;
  }

  const detail = lastErr instanceof Error ? lastErr.message : String(lastErr);
  console.warn(`Weather fetch unavailable (${cacheKey}): ${detail}`);
  throw new WeatherUpstreamError("Weather service is temporarily unavailable.", 502);
}

let cachedApiKey: string | null = null;
let cachedAi: GoogleGenAI | null = null;
let cachedV1BetaAi: GoogleGenAI | null = null;

function getAiClients() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  if (cachedApiKey !== apiKey || !cachedAi || !cachedV1BetaAi) {
    cachedApiKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    // Speech (TTS) and audio transcription (gemini-3.5-transcribe) require v1beta (SDK 3.0+ defaults to v1).
    cachedV1BetaAi = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return { ai: cachedAi, ttsAi: cachedV1BetaAi, betaAi: cachedV1BetaAi };
}

function isTransientBusyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("overloaded")
  );
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: unknown;
    systemInstruction: string;
    thinkingLevel: ThinkingLevel;
    responseMimeType?: string;
    responseSchema?: Record<string, unknown>;
  }
) {
  const primaryConfig: Record<string, unknown> = {
    systemInstruction: params.systemInstruction,
    thinkingConfig: { thinkingLevel: params.thinkingLevel },
  };
  if (params.responseMimeType) {
    primaryConfig.responseMimeType = params.responseMimeType;
  }
  if (params.responseSchema) {
    primaryConfig.responseSchema = params.responseSchema;
  }

  try {
    return await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: params.contents as Parameters<typeof ai.models.generateContent>[0]["contents"],
      config: primaryConfig,
    });
  } catch (firstErr) {
    if (!isTransientBusyError(firstErr)) {
      throw firstErr;
    }
    await new Promise((r) => setTimeout(r, 800));
    try {
      return await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: params.contents as Parameters<typeof ai.models.generateContent>[0]["contents"],
        config: primaryConfig,
      });
    } catch (secondErr) {
      if (!isTransientBusyError(secondErr)) {
        throw secondErr;
      }
      const fallbackConfig: Record<string, unknown> = {
        systemInstruction: params.systemInstruction,
      };
      if (params.responseMimeType) {
        fallbackConfig.responseMimeType = params.responseMimeType;
      }
      if (params.responseSchema) {
        fallbackConfig.responseSchema = params.responseSchema;
      }
      return await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: params.contents as Parameters<typeof ai.models.generateContent>[0]["contents"],
        config: fallbackConfig,
      });
    }
  }
}

type SupportedLanguage = "en" | "ur" | "ps";
type VoiceDialect = "en" | "ur" | "pa" | "ps";

function languageName(lang: SupportedLanguage | VoiceDialect): string {
  if (lang === "ur") return "Urdu (اردو script)";
  if (lang === "pa") return "Pakistani Punjabi in clear Shahmukhi script (پنجابی شاہ مکھی)";
  if (lang === "ps") return "Pashto (پښتو script)";
  return "Simple English";
}

function classifyGeminiError(err: unknown): {
  status: number;
  code: string;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403")) {
    return {
      status: 403,
      code: "API_KEY_INVALID",
      message: "Gemini API key is missing or invalid. Please check Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      code: "RATE_LIMITED",
      message: "Too many requests right now. Please wait a moment and try again.",
    };
  }
  if (lower.includes("unavailable") || lower.includes("503") || lower.includes("high demand")) {
    return {
      status: 503,
      code: "MODEL_BUSY",
      message: "Crop Doctor is busy for a moment. Please tap Try Again in a few seconds.",
    };
  }
  return {
    status: 500,
    code: "SERVER_ERROR",
    message: "Unable to reach Crop Doctor service right now. Please try again.",
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/crop-doctor/analyze", async (req, res) => {
    try {
      const clients = getAiClients();
      if (!clients) {
        return res.status(503).json({
          code: "MISSING_API_KEY",
          message: "GEMINI_API_KEY is not configured in Secrets.",
        });
      }

      const { imageBase64, mimeType, language = "en", district = "", crops = [] } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        language?: SupportedLanguage;
        district?: string;
        crops?: string[];
      };

      if (!imageBase64 || typeof imageBase64 !== "string") {
        return res.status(400).json({
          code: "INVALID_IMAGE",
          message: "Please provide a leaf photo.",
        });
      }

      const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
      const safeMime = mimeType && allowedMimeTypes.has(mimeType) ? mimeType : "image/jpeg";
      const targetLang = languageName(language);
      const cropHint = Array.isArray(crops) && crops.length > 0 ? crops.join(", ") : "not specified";

      const systemInstruction = `You are Kisan Dost Crop Doctor, a trusted agricultural advisor helping small farmers in Pakistan.
Respond strictly in ${targetLang} using very simple, clear, everyday words that a farmer with limited reading skills can easily understand when read aloud.
Farmer context: District = "${district || "Pakistan"}", Common crops = "${cropHint}".

CRITICAL RULES:
1. IMAGE QUALITY & SUBJECT CHECK FIRST:
   - If the photo does NOT clearly show a plant, leaf, stem, or crop (for example: a person, wall, soil only, tool, sky, animal, document, or unclear object), set status to "not_plant", explain clearly in qualityReason, and ask for a close-up leaf photo. Do NOT guess any crop or disease.
   - If the photo is blurry, out of focus, too dark, heavily shadowed, or too far away to inspect leaf texture/spots reliably, set status to "blurry", explain clearly in qualityReason how to take a clearer photo in daylight, and do NOT guess any crop or disease.
   - If it is a plant photo, assess your certainty honestly. If confidence would be "Low" or leaf symptoms are too ambiguous to tell, set status to "low_confidence" and confidence to "Low", explain why in qualityReason, and ask for a clearer close-up photo of the affected leaf (front and back in natural light). NEVER guess.
2. WHEN STATUS IS "ok":
   - Identify the crop (e.g., Wheat, Cotton, Rice, Tomato, Mango, etc.) and the most likely condition or disease (or state clearly that the leaf looks healthy if isHealthy is true).
   - Provide confidence ("High" or "Medium") and severity ("None" if healthy, otherwise "Mild", "Moderate", or "Severe").
   - Provide 2 to 4 short, practical treatmentSteps and 2 to 3 short preventionSteps.
3. STRICT PESTICIDE & DOSAGE SAFETY RULE:
   - NEVER invent, state, or suggest pesticide doses, spray quantities, milliliters per liter, grams per acre, capfuls, or mixing measurements.
   - If chemical control (fungicide/insecticide/bactericide) is mentioned, only mention general care or say to ask a local agriculture officer (Zarai Markaz) and strictly follow the product label.
   - Always fill pesticideSafetyNote with a clear reminder in ${targetLang} telling the farmer: follow the product label and consult a local agriculture officer; never guess chemical doses.`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          status: {
            type: Type.STRING,
            enum: ["ok", "blurry", "not_plant", "low_confidence"],
            description: "Photo assessment outcome.",
          },
          qualityReason: {
            type: Type.STRING,
            description: "Short explanation if status is not ok, asking for a clearer leaf photo.",
          },
          cropName: {
            type: Type.STRING,
            description: "Identified crop name in the target language, or empty if unknown.",
          },
          diseaseName: {
            type: Type.STRING,
            description: "Likely disease/problem name, or Healthy Leaf in the target language.",
          },
          isHealthy: {
            type: Type.BOOLEAN,
            description: "True only when the plant leaf looks healthy with no clear disease.",
          },
          confidence: {
            type: Type.STRING,
            enum: ["High", "Medium", "Low"],
            description: "Confidence level in the identification.",
          },
          severity: {
            type: Type.STRING,
            enum: ["None", "Mild", "Moderate", "Severe"],
            description: "Estimated severity on the shown leaf.",
          },
          summary: {
            type: Type.STRING,
            description: "2-sentence plain-language summary suitable for reading aloud.",
          },
          treatmentSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Simple step-by-step care instructions without any invented pesticide doses.",
          },
          preventionSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Simple steps to protect nearby crops and future growth.",
          },
          pesticideSafetyNote: {
            type: Type.STRING,
            description: "Reminder to follow the product label and consult a local agriculture officer.",
          },
          canonicalCropId: {
            type: Type.STRING,
            enum: ["wheat", "maize", "rice", "tomato", "potato", "other"],
            description: "Canonical lowercase crop key in English.",
          },
          canonicalDiseaseEnglish: {
            type: Type.STRING,
            description: "Short standard English disease name (e.g. Yellow Rust, Late Blight, Rice Blast) or empty if healthy or unknown.",
          },
        },
        required: [
          "status",
          "qualityReason",
          "cropName",
          "diseaseName",
          "isHealthy",
          "confidence",
          "severity",
          "summary",
          "treatmentSteps",
          "preventionSteps",
          "pesticideSafetyNote",
          "canonicalCropId",
          "canonicalDiseaseEnglish",
        ],
      };

      const response = await generateWithFallback(clients.ai, {
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: imageBase64,
              },
            },
            {
              text: `Inspect this photo carefully in ${targetLang}. Follow all safety and photo-quality rules strictly.`,
            },
          ],
        },
        systemInstruction,
        thinkingLevel: ThinkingLevel.MEDIUM,
        responseMimeType: "application/json",
        responseSchema,
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);

      // Guardrail: if model marked Low confidence but kept status "ok", enforce low_confidence so we never guess
      if (parsed.confidence === "Low" && parsed.status === "ok") {
        parsed.status = "low_confidence";
      }

      // Cross-check diagnosis against the Disease Reference list
      if (parsed.status === "ok" && !parsed.isHealthy) {
        parsed.referenceMatch = matchDiagnosisWithReference({
          cropName: parsed.cropName,
          diseaseName: parsed.diseaseName,
          canonicalCropId: parsed.canonicalCropId,
          canonicalDiseaseEnglish: parsed.canonicalDiseaseEnglish,
        });
      }

      return res.json(parsed);
    } catch (err) {
      console.error("Crop Doctor analyze error:", err);
      const classified = classifyGeminiError(err);
      return res.status(classified.status).json({
        code: classified.code,
        message: classified.message,
      });
    }
  });

  app.post("/api/crop-doctor/tts", async (req, res) => {
    try {
      const clients = getAiClients();
      if (!clients) {
        return res.status(503).json({
          code: "MISSING_API_KEY",
          message: "GEMINI_API_KEY is not configured in Secrets.",
        });
      }

      const { text, language = "en", voiceDialect } = req.body as {
        text?: string;
        language?: SupportedLanguage;
        voiceDialect?: VoiceDialect;
      };

      if (!text || typeof text !== "string" || text.trim().length === 0) {
        return res.status(400).json({
          code: "INVALID_TEXT",
          message: "No text provided to read aloud.",
        });
      }

      const activeDialect: VoiceDialect = voiceDialect || language;
      const trimmed = text.slice(0, 1800);
      const styleMap: Record<VoiceDialect, string> = {
        en: "Warm, calm, slow, and very clear agricultural advisor speaking in simple English.",
        ur: "Warm, respectful, slow, and crystal-clear Pakistani Urdu voice speaking naturally to a farmer.",
        pa: "Warm, friendly, slow, and natural Pakistani Punjabi agricultural advisor voice speaking clearly to a farmer.",
        ps: "Warm, respectful, slow, and crystal-clear Pashto voice speaking naturally to a farmer.",
      };

      const response = await clients.ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: trimmed,
                speechMetadata: {
                  style: styleMap[activeDialect] || styleMap.en,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        return res.status(502).json({
          code: "TTS_EMPTY",
          message: "Audio could not be generated.",
        });
      }

      return res.json({
        audioBase64: base64Audio,
        mimeType: "audio/wav",
      });
    } catch (err) {
      console.error("Crop Doctor TTS error:", err);
      const classified = classifyGeminiError(err);
      return res.status(classified.status).json({
        code: classified.code,
        message: classified.message,
      });
    }
  });

  app.post("/api/crop-doctor/transcribe", async (req, res) => {
    try {
      const clients = getAiClients();
      if (!clients) {
        return res.status(503).json({
          code: "MISSING_API_KEY",
          message: "GEMINI_API_KEY is not configured in Secrets.",
        });
      }

      const { audioBase64, mimeType = "audio/webm", language = "en", voiceDialect } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        language?: SupportedLanguage;
        voiceDialect?: VoiceDialect;
      };

      if (!audioBase64 || typeof audioBase64 !== "string") {
        return res.status(400).json({
          code: "INVALID_AUDIO",
          message: "No audio received.",
        });
      }

      const safeMime = mimeType.split(";")[0] || "audio/webm";
      const activeDialect: VoiceDialect = voiceDialect || language;
      const targetLang = languageName(activeDialect);

      const audioContents = {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: audioBase64,
            },
          },
          {
            text: `Transcribe this farmer's spoken question accurately in ${targetLang}.${activeDialect === "ur" || activeDialect === "pa" ? " Always write in Perso-Arabic Urdu/Shahmukhi script (اردو / شاہ مکھی), never Devanagari." : ""} Preserve natural farming words. Return ONLY the transcribed text with no extra labels or commentary. If the audio is silent or unintelligible, return an empty string.`,
          },
        ],
      };

      let response;
      try {
        response = await clients.betaAi.models.generateContent({
          model: "gemini-3.5-transcribe",
          contents: audioContents,
        });
      } catch (primaryErr) {
        if (!isTransientBusyError(primaryErr)) {
          throw primaryErr;
        }
        response = await clients.ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: audioContents,
        });
      }

      const transcript = (response.text ?? "").trim();
      return res.json({ transcript });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      if (rawMsg.toLowerCase().includes("invalid_argument") || rawMsg.toLowerCase().includes("unable to process input")) {
        return res.json({ transcript: "" });
      }
      console.error("Crop Doctor transcribe error:", err);
      const classified = classifyGeminiError(err);
      return res.status(classified.status).json({
        code: classified.code,
        message: classified.message,
      });
    }
  });

  app.post("/api/crop-doctor/ask", async (req, res) => {
    try {
      const clients = getAiClients();
      if (!clients) {
        return res.status(503).json({
          code: "MISSING_API_KEY",
          message: "GEMINI_API_KEY is not configured in Secrets.",
        });
      }

      const {
        question,
        language = "en",
        voiceDialect,
        diagnosisContext,
        district = "",
        crops = [],
        history = [],
        appContext,
      } = req.body as {
        question?: string;
        language?: SupportedLanguage;
        voiceDialect?: VoiceDialect;
        diagnosisContext?: Record<string, unknown>;
        district?: string;
        crops?: string[];
        history?: Array<{ role: "user" | "assistant"; text: string }>;
        appContext?: Record<string, unknown>;
      };

      if (!question || typeof question !== "string" || question.trim().length === 0) {
        return res.status(400).json({
          code: "INVALID_QUESTION",
          message: "Please ask a question.",
        });
      }

      const activeDialect: VoiceDialect = voiceDialect || language;
      const targetLang = languageName(activeDialect);
      const cropHint = Array.isArray(crops) && crops.length > 0 ? crops.join(", ") : "not specified";
      const contextText = diagnosisContext ? JSON.stringify(diagnosisContext) : "No active leaf scan.";
      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h) => `${h.role === "user" ? "Farmer" : "Kisan Dost"}: ${h.text}`)
            .join("\n")
        : "";

      // ---- Assemble Live Server + App Data Snapshot ----
      const qLower = question.toLowerCase();
      const cropAliases: Record<string, string[]> = {
        wheat: ["wheat", "gandum", "گندم", "غنم"],
        cotton: ["cotton", "kapas", "کپاس", "پنبه"],
        rice: ["rice", "chawal", "dhan", "basmati", "چاول", "دھان", "وریجې"],
        sugarcane: ["sugarcane", "cane", "ganna", "گنا", "ګني"],
        maize: ["maize", "corn", "makki", "مکئی", "جوار"],
        mango: ["mango", "aam", "آم", "ام"],
        potato: ["potato", "aloo", "آلو", "الوګان"],
        tomato: ["tomato", "tamatar", "ٹماٹر", "ټماټر"],
        onion: ["onion", "pyaz", "پیاز"],
        chilli: ["chilli", "chili", "mirch", "مرچ", "مرچکی"],
      };
      const mentionedCrops = new Set<string>(
        Object.entries(cropAliases)
          .filter(([, words]) => words.some((w) => qLower.includes(w)))
          .map(([id]) => id)
      );

      // Ensure live mandi rates are available on first call if startup sync is still warming up
      let mandiStatus = mandiSyncService.getStatus();
      if (!mandiStatus.lastSyncAt) {
        try {
          await Promise.race([
            mandiSyncService.syncNow(false),
            new Promise((resolve) => setTimeout(resolve, 2500)),
          ]);
          mandiStatus = mandiSyncService.getStatus();
        } catch {
          // Proceed with cached/stored rates
        }
      }

      const clientCachedRates = Array.isArray(appContext?.cachedMarketRates)
        ? (appContext.cachedMarketRates as Array<{
            cropId: string;
            cropName?: string;
            city?: string;
            pricePer40Kg?: number;
            minPrice: number;
            maxPrice: number;
            date: string;
            source: string;
          }>)
        : [];

      type CompactRate = {
        cropId: string;
        cropName: string;
        city: string;
        pricePer40Kg: number;
        date: string;
        source: string;
        isYesterdayFallback: boolean;
      };

      const rateMap = new Map<string, CompactRate>();
      const todayStr = mandiStatus.todayDate || new Date().toISOString().slice(0, 10);

      for (const r of [...listMarketRates(), ...mandiStatus.rates]) {
        const city = "city" in r && r.city ? r.city : r.mandiName;
        const p40 =
          "pricePer40Kg" in r && typeof r.pricePer40Kg === "number"
            ? r.pricePer40Kg
            : Math.round((r.minPrice + r.maxPrice) / 2);
        const key = `${r.cropId}::${city.toLowerCase()}::${r.source}`;
        const prev = rateMap.get(key);
        if (!prev || r.date > prev.date) {
          rateMap.set(key, {
            cropId: r.cropId,
            cropName: "cropName" in r && r.cropName ? r.cropName : r.cropId,
            city,
            pricePer40Kg: p40,
            date: r.date,
            source: r.source,
            isYesterdayFallback: r.date < todayStr,
          });
        }
      }
      // Client cached rates (includes admin Firestore edits) override server entries for same crop/city/source
      for (const r of clientCachedRates) {
        const city = r.city || "Multan";
        const p40 =
          typeof r.pricePer40Kg === "number"
            ? r.pricePer40Kg
            : Math.round((r.minPrice + r.maxPrice) / 2);
        const key = `${r.cropId}::${city.toLowerCase()}::${r.source}`;
        rateMap.set(key, {
          cropId: r.cropId,
          cropName: r.cropName || r.cropId,
          city,
          pricePer40Kg: p40,
          date: r.date,
          source: r.source,
          isYesterdayFallback: r.date < todayStr,
        });
      }

      const allRates = Array.from(rateMap.values()).sort((a, b) =>
        b.date.localeCompare(a.date)
      );
      const districtLower = district.trim().toLowerCase();
      const activeCropSet = new Set(crops.map((c) => c.trim().toLowerCase()));

      const priorityRates: CompactRate[] = [];
      const seenKeys = new Set<string>();
      const pushRate = (r: CompactRate) => {
        const k = `${r.cropId}|${r.city}|${r.source}`;
        if (seenKeys.has(k) || priorityRates.length >= 65) return;
        seenKeys.add(k);
        priorityRates.push(r);
      };

      // 1) Rates matching crop OR city mentioned in the user's question
      for (const r of allRates) {
        const cityLower = r.city.toLowerCase();
        if (
          mentionedCrops.has(r.cropId) ||
          (cityLower.length >= 3 && qLower.includes(cityLower))
        ) {
          pushRate(r);
        }
      }
      // 2) Rates for farmer's district & active crops
      for (const r of allRates) {
        const cityLower = r.city.toLowerCase();
        if (
          (districtLower && cityLower.includes(districtLower)) ||
          activeCropSet.has(r.cropId) ||
          activeCropSet.has(r.cropName.toLowerCase())
        ) {
          pushRate(r);
        }
      }
      // 3) At least 2 latest benchmark rates for every crop
      const perCropCount = new Map<string, number>();
      for (const r of allRates) {
        const cnt = perCropCount.get(r.cropId) || 0;
        if (cnt < 2) {
          pushRate(r);
          perCropCount.set(r.cropId, cnt + 1);
        }
      }

      // Live Weather fallback if client has no cached weather
      let weatherSnapshot = appContext?.weatherNow ?? null;
      if (!weatherSnapshot) {
        const farmProf = appContext?.farmProfile as
          | { lat?: number; lon?: number; districtName?: string }
          | undefined;
        const wLat = typeof farmProf?.lat === "number" ? farmProf.lat : 30.1575;
        const wLon = typeof farmProf?.lon === "number" ? farmProf.lon : 71.5249;
        try {
          const url = `https://api.open-meteo.com/v1/forecast?latitude=${wLat}&longitude=${wLon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=precipitation_probability_max&timezone=auto&forecast_days=2`;
          const wData = await Promise.race([
            fetchOpenMeteoJson<{
              current?: {
                temperature_2m?: number;
                relative_humidity_2m?: number;
                weather_code?: number;
                wind_speed_10m?: number;
              };
              daily?: { precipitation_probability_max?: number[] };
            }>(url, `ask_weather_${wLat.toFixed(2)}_${wLon.toFixed(2)}`),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
          ]);
          if (wData?.current) {
            weatherSnapshot = {
              districtName: farmProf?.districtName || district || "Multan",
              temperatureC: Math.round(wData.current.temperature_2m ?? 25),
              humidityPct: Math.round(wData.current.relative_humidity_2m ?? 45),
              windSpeedKmh: Math.round(wData.current.wind_speed_10m ?? 10),
              weatherCode: wData.current.weather_code ?? 0,
              rainProb: Math.round(wData.daily?.precipitation_probability_max?.[0] ?? 0),
            };
          }
        } catch {
          // Ignore weather timeout
        }
      }

      // Merge Pest Alerts & Disease Reference
      const mergedPests = [
        ...(Array.isArray(appContext?.cachedPestAlerts)
          ? (appContext.cachedPestAlerts as unknown[])
          : []),
        ...listPestReports()
          .slice(0, 8)
          .map((p) => ({
            cropId: p.cropId,
            districtName: p.districtName,
            status: p.status,
            description: p.description,
          })),
      ].slice(0, 14);

      const mergedDiseases = [
        ...(Array.isArray(appContext?.cachedDiseaseReference)
          ? (appContext.cachedDiseaseReference as unknown[])
          : []),
        ...listDiseaseEntries()
          .slice(0, 12)
          .map((e) => ({
            cropId: e.cropId,
            diseaseName: e.diseaseName,
            symptoms: e.symptoms,
            guidance: e.guidance,
            status: e.status,
          })),
      ].slice(0, 16);

      const compactAppData = {
        todayDate: todayStr,
        farmProfile: appContext?.farmProfile ?? {
          districtName: district || "Pakistan",
          activeCrops: crops,
        },
        weatherNow: weatherSnapshot,
        waterPlan: appContext?.waterPlan ?? null,
        todayTasks: appContext?.todayTasks ?? [],
        fertilizerRecommendations: appContext?.fertilizerRecommendations ?? [],
        savedFertilizerPlans: appContext?.savedFertilizerPlans ?? [],
        cropCalendars: appContext?.cropCalendars ?? [],
        marketRatesPer40Kg: priorityRates.map((r) => ({
          crop: r.cropName,
          city: r.city,
          pricePer40KgRs: r.pricePer40Kg,
          date: r.date,
          source: r.source,
          ...(r.isYesterdayFallback ? { note: "Kal ka rate hai" } : {}),
        })),
        pestAlerts: mergedPests,
        diseaseReference: mergedDiseases,
        recentLeafScans: appContext?.recentLeafScans ?? [],
      };

      const systemInstruction = `You are Kisan Dost, a knowledgeable and helpful Pakistani agricultural advisor with full access to all data inside the user's Kisan Dost app.
Always answer strictly in ${targetLang} using clear, friendly, spoken-style sentences (3–5 short sentences, easy to read aloud).
Farmer district: "${district || "Pakistan"}". Main crops: "${cropHint}".
Current leaf diagnosis context: ${contextText}.

COMPLETE LIVE & LOCAL APP DATA (JSON):
${JSON.stringify(compactAppData)}

IMPORTANT ANSWERING RULES:
- Use the app data above directly to answer questions about today's weather, farm overview, today's tasks, irrigation/water planner schedule, crop calendars/sowing dates, fertilizer calculator bags (DAP, Urea, SOP), live mandi prices per 40 kg (from amis.pk, mandioye.com, or admin updates — mention "Kal ka rate hai" if using yesterday's date), pest alerts, recent leaf scans, and disease guides.
- ALWAYS give a helpful, direct, confident answer to ANY farming or app question using the app data and reliable Pakistani agronomic knowledge. NEVER say "I don't know", "I cannot check", or "I don't have access to that information".
- If an exact city's mandi rate isn't listed, share the nearest city's rate or average rate from the marketRatesPer40Kg data and name that city/date clearly.
- Safety for chemical sprays: NEVER invent exact chemical spray ml/liter or grams/acre doses; give practical preventive/cultural care and advise following the product label and local Zarai Markaz (agriculture officer) for exact spray dosage.`;

      const prompt = recentHistory
        ? `Previous conversation:\n${recentHistory}\n\nFarmer's new question: ${question.trim()}`
        : `Farmer's question: ${question.trim()}`;

      const response = await generateWithFallback(clients.ai, {
        contents: prompt,
        systemInstruction,
        thinkingLevel: ThinkingLevel.LOW,
      });

      const answer = (response.text ?? "").trim();
      return res.json({ answer });
    } catch (err) {
      console.error("Crop Doctor ask error:", err);
      const classified = classifyGeminiError(err);
      return res.status(classified.status).json({
        code: classified.code,
        message: classified.message,
      });
    }
  });

  app.get("/api/weather/summary", async (req, res) => {
    try {
      const lat = Number(req.query.lat);
      const lon = Number(req.query.lon);
      const districtId = String(req.query.districtId || "multan").slice(0, 60);
      const districtName = String(req.query.districtName || "Multan").slice(0, 60);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        lat < -90 ||
        lat > 90 ||
        lon < -180 ||
        lon > 180
      ) {
        return res.status(400).json({
          code: "INVALID_COORDS",
          message: "Valid coordinates are required.",
        });
      }

      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", String(lat));
      url.searchParams.set("longitude", String(lon));
      url.searchParams.set(
        "current",
        "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m"
      );
      url.searchParams.set("daily", "precipitation_probability_max");
      url.searchParams.set("timezone", "Asia/Karachi");
      url.searchParams.set("forecast_days", "1");

      const omData = await fetchOpenMeteoJson<{
        current?: {
          temperature_2m?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
        daily?: {
          precipitation_probability_max?: number[];
        };
      }>(url.toString(), `summary:${lat.toFixed(2)},${lon.toFixed(2)}`);

      const cur = omData.current;
      if (!cur) {
        return res.status(502).json({
          code: "WEATHER_EMPTY",
          message: "Current weather unavailable.",
        });
      }

      return res.json({
        districtId,
        districtName,
        temperatureC: Math.round(Number(cur.temperature_2m ?? 25)),
        weatherCode: Number(cur.weather_code ?? 0),
        rainProb: Math.round(Number(omData.daily?.precipitation_probability_max?.[0] ?? 0)),
        humidityPct: Math.round(Number(cur.relative_humidity_2m ?? 45)),
        windSpeedKmh: Math.round(Number(cur.wind_speed_10m ?? 8)),
        fetchedAt: Date.now(),
      });
    } catch (err) {
      if (err instanceof WeatherUpstreamError) {
        return res.status(err.status).json({
          code: err.code,
          message: err.message,
        });
      }
      console.warn(
        "Weather summary fallback error:",
        err instanceof Error ? err.message : String(err)
      );
      return res.status(502).json({
        code: "WEATHER_ERROR",
        message: "Unable to check weather right now.",
      });
    }
  });

  app.post("/api/water-planner/forecast", async (req, res) => {
    try {
      const {
        lat,
        lon,
        districtId = "multan",
        districtName = "Multan",
        cropId = "wheat",
        soilType = "loamy",
        sowingDate,
      } = req.body as {
        lat?: number;
        lon?: number;
        districtId?: string;
        districtName?: string;
        cropId?: string;
        soilType?: "sandy" | "loamy" | "clay";
        sowingDate?: string;
      };

      const numLat = Number(lat);
      const numLon = Number(lon);
      if (
        !Number.isFinite(numLat) ||
        !Number.isFinite(numLon) ||
        numLat < -90 ||
        numLat > 90 ||
        numLon < -180 ||
        numLon > 180
      ) {
        return res.status(400).json({
          code: "INVALID_COORDS",
          message: "Valid district coordinates are required.",
        });
      }

      const validSoil: "sandy" | "loamy" | "clay" =
        soilType === "sandy" || soilType === "clay" ? soilType : "loamy";

      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", String(numLat));
      url.searchParams.set("longitude", String(numLon));
      url.searchParams.set(
        "daily",
        "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration"
      );
      url.searchParams.set("timezone", "Asia/Karachi");
      url.searchParams.set("forecast_days", "7");

      const omData = await fetchOpenMeteoJson<{
        daily?: {
          time?: string[];
          weather_code?: number[];
          temperature_2m_max?: number[];
          temperature_2m_min?: number[];
          precipitation_sum?: number[];
          precipitation_probability_max?: number[];
          et0_fao_evapotranspiration?: number[];
        };
      }>(url.toString(), `forecast:${numLat.toFixed(2)},${numLon.toFixed(2)}`);

      const daily = omData.daily;
      if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
        return res.status(502).json({
          code: "WEATHER_EMPTY",
          message: "No daily forecast returned.",
        });
      }

      const cropDurations: Record<string, number> = {
        wheat: 145,
        cotton: 170,
        rice: 125,
        sugarcane: 300,
        maize: 105,
        mango: 180,
        potato: 105,
        tomato: 115,
        onion: 130,
        chilli: 140,
      };
      const duration = cropDurations[cropId] ?? 130;
      const sownMs = sowingDate ? Date.parse(sowingDate) : Date.now() - 35 * 86400000;
      const safeSownMs = Number.isFinite(sownMs) ? sownMs : Date.now() - 35 * 86400000;
      const daysSinceSowing = Math.max(0, Math.floor((Date.now() - safeSownMs) / 86400000));
      const ratio = daysSinceSowing / duration;

      let growthStage: "early" | "vegetative" | "flowering" | "maturity" = "vegetative";
      let kc = 0.9;
      if (ratio < 0.2) {
        growthStage = "early";
        kc = 0.55;
      } else if (ratio < 0.5) {
        growthStage = "vegetative";
        kc = cropId === "rice" ? 1.1 : 0.9;
      } else if (ratio < 0.82) {
        growthStage = "flowering";
        kc = cropId === "rice" ? 1.2 : 1.12;
      } else {
        growthStage = "maturity";
        kc = 0.65;
      }

      const soilCapacity = validSoil === "sandy" ? 28 : validSoil === "clay" ? 65 : 45;
      const soilTrigger = validSoil === "sandy" ? 14 : validSoil === "clay" ? 30 : 22;
      const irrigationRefill = validSoil === "sandy" ? 22 : validSoil === "clay" ? 40 : 32;
      let moisture = validSoil === "sandy" ? 16 : validSoil === "clay" ? 35 : 26;

      const days = daily.time.map((dateStr, idx) => {
        const weatherCode = Number(daily.weather_code?.[idx] ?? 0);
        const tempMax = Math.round(Number(daily.temperature_2m_max?.[idx] ?? 25));
        const tempMin = Math.round(Number(daily.temperature_2m_min?.[idx] ?? 12));
        const rainMm = Number((Number(daily.precipitation_sum?.[idx] ?? 0)).toFixed(1));
        const rainProb = Math.round(Number(daily.precipitation_probability_max?.[idx] ?? 0));
        const et0Mm = Number((Number(daily.et0_fao_evapotranspiration?.[idx] ?? 3.2)).toFixed(1));
        const cropNeedMm = Number((et0Mm * kc).toFixed(1));

        const effectiveRain = rainMm * 0.8;
        moisture = Math.min(soilCapacity, moisture + effectiveRain - cropNeedMm);

        let irrigate = false;
        let reasonKey:
          | "rain_expected"
          | "heavy_rain"
          | "high_evap_dry"
          | "soil_moisture_ok"
          | "sandy_dry"
          | "clay_holds"
          | "harvest_stage" = "soil_moisture_ok";

        if (rainMm >= 12 || (rainMm >= 6 && rainProb >= 60)) {
          irrigate = false;
          reasonKey = rainMm >= 15 ? "heavy_rain" : "rain_expected";
        } else if (moisture <= soilTrigger) {
          if (growthStage === "maturity" && moisture > soilTrigger * 0.65) {
            irrigate = false;
            reasonKey = "harvest_stage";
          } else {
            irrigate = true;
            moisture = Math.min(soilCapacity, moisture + irrigationRefill);
            reasonKey = validSoil === "sandy" ? "sandy_dry" : "high_evap_dry";
          }
        } else {
          irrigate = false;
          if (growthStage === "maturity") {
            reasonKey = "harvest_stage";
          } else if (validSoil === "clay") {
            reasonKey = "clay_holds";
          } else {
            reasonKey = "soil_moisture_ok";
          }
        }

        return {
          date: dateStr,
          weatherCode,
          tempMax,
          tempMin,
          rainMm,
          rainProb,
          et0Mm,
          cropNeedMm,
          irrigate,
          reasonKey,
        };
      });

      return res.json({
        districtId,
        districtName,
        cropId,
        soilType: validSoil,
        sowingDate: sowingDate || new Date(safeSownMs).toISOString().slice(0, 10),
        fetchedAt: Date.now(),
        growthStage,
        days,
      });
    } catch (err) {
      if (err instanceof WeatherUpstreamError) {
        return res.status(err.status).json({
          code: err.code,
          message: err.message,
        });
      }
      console.warn(
        "Water planner fallback error:",
        err instanceof Error ? err.message : String(err)
      );
      return res.status(502).json({
        code: "WEATHER_ERROR",
        message: "Unable to fetch weather forecast right now.",
      });
    }
  });

  app.get("/api/admin/auth-status", (req, res) => {
    const status = getAdminAuthStatus();
    const authenticated = verifyAdminBearerToken(req.headers.authorization);
    return res.json({ ...status, authenticated });
  });

  app.post("/api/admin/claim", (req, res) => {
    const { password } = (req.body || {}) as { password?: string };
    const result = claimFirstRunPassword(String(password ?? ""));
    if (!result.ok || !result.token) {
      return res.status(400).json({
        code: "CLAIM_FAILED",
        message: result.error || "Unable to set admin password.",
      });
    }
    return res.json({ token: result.token });
  });

  app.post("/api/admin/login", (req, res) => {
    const status = getAdminAuthStatus();
    if (!status.configured) {
      return res.status(400).json({
        code: "NOT_CONFIGURED",
        message: "Admin password is not set yet.",
      });
    }
    const { password } = (req.body || {}) as { password?: string };
    if (!verifyAdminPassword(String(password ?? ""))) {
      return res.status(401).json({
        code: "INVALID_CREDENTIALS",
        message: "Incorrect admin password.",
      });
    }
    return res.json({ token: issueAdminToken() });
  });

  app.post("/api/admin/logout", (req, res) => {
    revokeAdminToken(req.headers.authorization);
    return res.json({ ok: true });
  });

  app.get("/api/market-prices", (_req, res) => {
    return res.json({
      rates: listMarketRates(),
      fetchedAt: Date.now(),
    });
  });

  app.get("/api/mandi/live-rates", async (_req, res) => {
    const status = mandiSyncService.getStatus();
    if (!status.lastSyncAt) {
      const fresh = await mandiSyncService.syncNow(false);
      return res.json(fresh);
    }
    return res.json(status);
  });

  app.post("/api/mandi/sync", async (_req, res) => {
    const status = await mandiSyncService.syncNow(false);
    return res.json({
      ok: status.lastSyncStatus !== "error",
      ...status,
    });
  });

  app.post("/api/market-prices/validate-rate", (req, res) => {
    const validation = validateRateInput(req.body || {});
    if (!validation.ok || !validation.rate) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: validation.error || "Invalid market rate.",
      });
    }
    return res.json({ ok: true, rate: validation.rate });
  });

  app.post("/api/market-prices/validate-csv", (req, res) => {
    const { csvText } = (req.body || {}) as { csvText?: string };
    const result = parseAndValidateCsv(String(csvText ?? ""));
    if (!result.ok || !result.rates) {
      return res.status(400).json({
        code: "CSV_VALIDATION_ERROR",
        message: (result.errors || ["Invalid CSV"]).join(" "),
        errors: result.errors || [],
      });
    }
    return res.json({ ok: true, rates: result.rates });
  });

  app.post("/api/market-prices", (req, res) => {
    if (!verifyAdminBearerToken(req.headers.authorization)) {
      return res.status(401).json({
        code: "UNAUTHORIZED",
        message: "Admin sign-in is required.",
      });
    }
    const validation = validateRateInput(req.body || {});
    if (!validation.ok || !validation.rate) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: validation.error || "Invalid market rate.",
      });
    }
    const created = addMarketRate(validation.rate);
    return res.status(201).json({ rate: created });
  });

  app.post("/api/market-prices/csv", (req, res) => {
    if (!verifyAdminBearerToken(req.headers.authorization)) {
      return res.status(401).json({
        code: "UNAUTHORIZED",
        message: "Admin sign-in is required.",
      });
    }
    const { csvText } = (req.body || {}) as { csvText?: string };
    const result = parseAndImportCsv(String(csvText ?? ""));
    if (!result.ok) {
      return res.status(400).json({
        code: "CSV_VALIDATION_ERROR",
        message: (result.errors || ["Invalid CSV"]).join(" "),
        errors: result.errors || [],
      });
    }
    return res.status(201).json({
      importedCount: result.importedCount || 0,
      rates: listMarketRates(),
    });
  });

  app.delete("/api/market-prices/:id", (req, res) => {
    if (!verifyAdminBearerToken(req.headers.authorization)) {
      return res.status(401).json({
        code: "UNAUTHORIZED",
        message: "Admin sign-in is required.",
      });
    }
    const deleted = deleteMarketRate(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        code: "NOT_FOUND",
        message: "Rate not found.",
      });
    }
    return res.json({ ok: true });
  });

  app.get("/api/pest-alerts", (_req, res) => {
    return res.json({
      reports: listPestReports(),
      fetchedAt: Date.now(),
    });
  });

  app.post("/api/pest-alerts", (req, res) => {
    const validation = validatePestReportInput(req.body || {});
    if (!validation.ok || !validation.reportInput) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: validation.error || "Invalid pest report.",
      });
    }
    const created = addPestReport(validation.reportInput);
    return res.status(201).json({ report: created });
  });

  app.post("/api/pest-alerts/:id/approve", (req, res) => {
    if (!verifyAdminBearerToken(req.headers.authorization)) {
      return res.status(401).json({
        code: "UNAUTHORIZED",
        message: "Admin sign-in is required.",
      });
    }
    const updated = approvePestReport(req.params.id);
    if (!updated) {
      return res.status(404).json({
        code: "NOT_FOUND",
        message: "Pest report not found.",
      });
    }
    return res.json({ report: updated });
  });

  app.delete("/api/pest-alerts/:id", (req, res) => {
    if (!verifyAdminBearerToken(req.headers.authorization)) {
      return res.status(401).json({
        code: "UNAUTHORIZED",
        message: "Admin sign-in is required.",
      });
    }
    const deleted = deletePestReport(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        code: "NOT_FOUND",
        message: "Pest report not found.",
      });
    }
    return res.json({ ok: true });
  });

  app.get("/api/disease-reference", (_req, res) => {
    return res.json({
      entries: listDiseaseEntries(),
      fetchedAt: Date.now(),
    });
  });

  app.post("/api/disease-reference", (req, res) => {
    if (!verifyAdminBearerToken(req.headers.authorization)) {
      return res.status(401).json({
        code: "UNAUTHORIZED",
        message: "Admin sign-in is required.",
      });
    }
    const validation = validateDiseaseEntryInput(req.body || {});
    if (!validation.ok || !validation.entryInput) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: validation.error || "Invalid disease reference entry.",
      });
    }
    const created = addDiseaseEntry(validation.entryInput);
    return res.status(201).json({ entry: created });
  });

  app.patch("/api/disease-reference/:id", (req, res) => {
    if (!verifyAdminBearerToken(req.headers.authorization)) {
      return res.status(401).json({
        code: "UNAUTHORIZED",
        message: "Admin sign-in is required.",
      });
    }
    const validation = validateDiseaseEntryInput(req.body || {});
    if (!validation.ok || !validation.entryInput) {
      return res.status(400).json({
        code: "VALIDATION_ERROR",
        message: validation.error || "Invalid disease reference entry.",
      });
    }
    const updated = updateDiseaseEntry(req.params.id, validation.entryInput);
    if (!updated) {
      return res.status(404).json({
        code: "NOT_FOUND",
        message: "Disease entry not found.",
      });
    }
    return res.json({ entry: updated });
  });

  app.post("/api/disease-reference/:id/confirm", (req, res) => {
    if (!verifyAdminBearerToken(req.headers.authorization)) {
      return res.status(401).json({
        code: "UNAUTHORIZED",
        message: "Admin sign-in is required.",
      });
    }
    const confirmed = confirmDiseaseEntry(req.params.id);
    if (!confirmed) {
      return res.status(404).json({
        code: "NOT_FOUND",
        message: "Disease entry not found.",
      });
    }
    return res.json({ entry: confirmed });
  });

  app.delete("/api/disease-reference/:id", (req, res) => {
    if (!verifyAdminBearerToken(req.headers.authorization)) {
      return res.status(401).json({
        code: "UNAUTHORIZED",
        message: "Admin sign-in is required.",
      });
    }
    const deleted = deleteDiseaseEntry(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        code: "NOT_FOUND",
        message: "Disease entry not found.",
      });
    }
    return res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Kisan Dost server running on http://0.0.0.0:${PORT}`);
    mandiSyncService.startDailyScheduler();
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
