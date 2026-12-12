import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  CloudUpload,
  Edit3,
  FileSpreadsheet,
  Lock,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Upload,
  WifiOff,
  X,
} from "lucide-react";
import type { User } from "firebase/auth";
import { signInWithGoogle, signOutFirebase } from "../firebase";
import {
  addMarketRateToFirestore,
  batchImportMarketRatesToFirestore,
  deleteMarketRateFromFirestore,
  fetchMarketRatesFromFirestore,
  getDemoMarketRates,
  seedDemoMarketRatesToFirestore,
  syncLiveRatesToFirestore,
  updateMarketRateInFirestore,
  type ValidatedRatePayload,
} from "../services/firestoreData";
import { MAIN_CROPS, PAKISTAN_MANDIS } from "../data/pakistanData";
import type { FarmerProfile, MarketRate } from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";

interface MarketPricesScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  isOnline: boolean;
  firebaseUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
}

const PRICES_CACHE_KEY = "kisan_dost_prices_last_v2";
const MANDI_HEADER_IMG = "/src/assets/images/pakistani_mandi_harvest_1796988165672.jpg";

interface LiveRatesApiResponse {
  todayDate: string;
  yesterdayDate: string;
  lastSyncAt: number | null;
  lastSyncStatus?: "idle" | "ok" | "partial" | "error";
  lastError?: string;
  nextScheduledAt?: number;
  scheduleLabel?: string;
  sourceCounts?: {
    amis: number;
    mandioye: number;
  };
  rates: MarketRate[];
}

interface CachedPrices {
  rates: MarketRate[];
  fetchedAt: number;
  todayDate?: string;
  yesterdayDate?: string;
}

interface DisplayMarketRate extends MarketRate {
  isYesterdayFallback: boolean;
}

function pktIsoDate(offsetDays = 0): string {
  const target = new Date(Date.now() + offsetDays * 86400000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(target);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function formatReadablePktDate(dateStr: string, lang: "en" | "ur" | "ps"): string {
  const ms = Date.parse(`${dateStr}T12:00:00Z`);
  if (!Number.isFinite(ms)) return dateStr;
  const locale = lang === "ur" ? "ur-PK" : lang === "ps" ? "ps-AF" : "en-PK";
  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Karachi",
    }).format(new Date(ms));
  } catch {
    return dateStr;
  }
}

function loadCachedPrices(): CachedPrices | null {
  try {
    const raw = localStorage.getItem(PRICES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPrices;
    if (!parsed || !Array.isArray(parsed.rates)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getRatePer40Kg(rate: MarketRate): number {
  if (
    typeof rate.pricePer40Kg === "number" &&
    Number.isFinite(rate.pricePer40Kg) &&
    rate.pricePer40Kg > 0
  ) {
    return Math.round(rate.pricePer40Kg);
  }
  const avg = Math.round((rate.minPrice + rate.maxPrice) / 2);
  return rate.unit === "100 kg" ? Math.round(avg * 0.4) : avg;
}

function mergeCloudAndLiveRates(
  cloudRates: MarketRate[],
  liveRates: MarketRate[]
): MarketRate[] {
  const map = new Map<string, MarketRate>();

  // Put live scraped rates first (keyed by cropId + mandiId + date + sourceKey)
  for (const r of liveRates) {
    const srcTag = r.source.toLowerCase().includes("mandioye") ? "mandioye" : "amis";
    const key = `${r.cropId}::${r.mandiId}::${r.date}::${srcTag}`;
    map.set(key, {
      ...r,
      pricePer40Kg: getRatePer40Kg(r),
      city: r.city || r.mandiName,
      isCloudDoc: false,
    });
  }

  // Firestore documents (including admin-edited overrides) always win
  for (const c of cloudRates) {
    // Also remove any live scraped row sharing the exact same doc id (even if admin changed city/date/source)
    for (const [existingKey, existingVal] of map.entries()) {
      if (existingVal.id === c.id) {
        map.delete(existingKey);
      }
    }

    const srcTag = c.source.toLowerCase().includes("mandioye")
      ? "mandioye"
      : c.source.toLowerCase().includes("amis")
        ? "amis"
        : "admin";
    const key = `${c.cropId}::${c.mandiId}::${c.date}::${srcTag}`;

    if (c.id.startsWith("mandioye_")) {
      map.delete(`${c.cropId}::${c.mandiId}::${c.date}::mandioye`);
    } else if (c.id.startsWith("amis_")) {
      map.delete(`${c.cropId}::${c.mandiId}::${c.date}::amis`);
    }

    // If admin edited a rate for crop+city+date, also override any scraped entry for that crop+city+date
    if (srcTag === "admin") {
      map.delete(`${c.cropId}::${c.mandiId}::${c.date}::amis`);
      map.delete(`${c.cropId}::${c.mandiId}::${c.date}::mandioye`);
    }
    map.set(key, {
      ...c,
      pricePer40Kg: getRatePer40Kg(c),
      city: c.city || c.mandiName,
      isCloudDoc: true,
    });
  }

  return Array.from(map.values()).sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      (b.isCloudDoc ? 1 : 0) - (a.isCloudDoc ? 1 : 0) ||
      b.createdAt - a.createdAt
  );
}

export function MarketPricesScreen({
  profile,
  t,
  isOnline,
  firebaseUser,
  authReady,
  isAdmin,
}: MarketPricesScreenProps) {
  const lang = profile.language;
  const isRtl = lang === "ur" || lang === "ps";

  const [rates, setRates] = useState<MarketRate[]>(() => loadCachedPrices()?.rates ?? []);
  const [liveRatesFeed, setLiveRatesFeed] = useState<MarketRate[]>([]);
  const [hasCloudDocs, setHasCloudDocs] = useState(false);
  const [todayDate, setTodayDate] = useState<string>(
    () => loadCachedPrices()?.todayDate ?? pktIsoDate(0)
  );
  const [yesterdayDate, setYesterdayDate] = useState<string>(
    () => loadCachedPrices()?.yesterdayDate ?? pktIsoDate(-1)
  );
  const [sourceCounts, setSourceCounts] = useState<{ amis: number; mandioye: number }>({
    amis: 0,
    mandioye: 0,
  });
  const [lastSyncAt, setLastSyncAt] = useState<number | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(
    () => loadCachedPrices()?.fetchedAt ?? null
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [usingSavedOffline, setUsingSavedOffline] = useState(false);
  const [headerImgFailed, setHeaderImgFailed] = useState(false);

  // Filters
  const [cropFilter, setCropFilter] = useState<string>("all");
  const [mandiFilter, setMandiFilter] = useState<string>("all");
  const [selectedTrendIndex, setSelectedTrendIndex] = useState<number | null>(null);

  // Admin panel mode
  const [adminMode, setAdminMode] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");
  const [adminSearch, setAdminSearch] = useState("");

  // Admin Inline Edit State
  const [editingRate, setEditingRate] = useState<MarketRate | null>(null);
  const [editCrop, setEditCrop] = useState("wheat");
  const [editCity, setEditCity] = useState("");
  const [editPrice40Kg, setEditPrice40Kg] = useState("");
  const [editMin, setEditMin] = useState("");
  const [editMax, setEditMax] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editSource, setEditSource] = useState("");
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");

  // Admin Single Rate Form
  const [entryCrop, setEntryCrop] = useState("wheat");
  const [entryMandi, setEntryMandi] = useState("Multan");
  const [entryMin, setEntryMin] = useState("");
  const [entryMax, setEntryMax] = useState("");
  const [entryUnit, setEntryUnit] = useState<"40 kg" | "100 kg">("40 kg");
  const [entrySource, setEntrySource] = useState("amis.pk (Punjab Govt)");
  const [entryDate, setEntryDate] = useState(() => pktIsoDate(0));
  const [entryError, setEntryError] = useState("");
  const [entrySuccess, setEntrySuccess] = useState("");
  const [entryBusy, setEntryBusy] = useState(false);

  // Admin CSV Form
  const [csvText, setCsvText] = useState("");
  const [csvError, setCsvError] = useState("");
  const [csvSuccess, setCsvSuccess] = useState("");
  const [csvBusy, setCsvBusy] = useState(false);
  const [seedBusy, setSeedBusy] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState("");
  const [adminActionError, setAdminActionError] = useState("");
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);
  const autoSyncedDayRef = useRef<string | null>(null);

  const fetchRates = useCallback(async () => {
    setErrorMsg("");
    if (!isOnline) {
      const cached = loadCachedPrices();
      if (cached) {
        setRates(cached.rates);
        setLastFetchedAt(cached.fetchedAt);
        if (cached.todayDate) setTodayDate(cached.todayDate);
        if (cached.yesterdayDate) setYesterdayDate(cached.yesterdayDate);
        setUsingSavedOffline(true);
      } else {
        setUsingSavedOffline(false);
        setErrorMsg(t.market.offlineEmpty);
      }
      return;
    }

    setUsingSavedOffline(false);
    setLoading(true);
    try {
      const [cloudOutcome, liveOutcome] = await Promise.allSettled([
        fetchMarketRatesFromFirestore(),
        fetch("/api/mandi/live-rates").then(async (res) => {
          if (!res.ok) throw new Error("Live rates error");
          return (await res.json()) as LiveRatesApiResponse;
        }),
      ]);

      const cloudRates =
        cloudOutcome.status === "fulfilled" ? cloudOutcome.value.rates : [];
      const cloudDocsExist =
        cloudOutcome.status === "fulfilled" ? cloudOutcome.value.hasCloudDocs : false;

      const liveData =
        liveOutcome.status === "fulfilled" ? liveOutcome.value : null;
      const liveRates = liveData?.rates ?? [];

      const activeToday = liveData?.todayDate || pktIsoDate(0);
      const activeYesterday = liveData?.yesterdayDate || pktIsoDate(-1);

      setTodayDate(activeToday);
      setYesterdayDate(activeYesterday);
      setLiveRatesFeed(liveRates);
      setHasCloudDocs(cloudDocsExist);
      if (liveData?.sourceCounts) {
        setSourceCounts(liveData.sourceCounts);
      }
      if (liveData?.lastSyncAt) {
        setLastSyncAt(liveData.lastSyncAt);
      }

      let merged = mergeCloudAndLiveRates(cloudRates, liveRates);
      if (merged.length === 0) {
        merged = getDemoMarketRates();
      }

      const fetchedAt = Date.now();
      setRates(merged);
      setLastFetchedAt(fetchedAt);

      try {
        localStorage.setItem(
          PRICES_CACHE_KEY,
          JSON.stringify({
            rates: merged,
            fetchedAt,
            todayDate: activeToday,
            yesterdayDate: activeYesterday,
          })
        );
      } catch {
        // Ignore storage errors
      }
    } catch {
      const cached = loadCachedPrices();
      if (cached) {
        setRates(cached.rates);
        setLastFetchedAt(cached.fetchedAt);
        setUsingSavedOffline(true);
      } else {
        setErrorMsg(t.market.errorTitle);
      }
    } finally {
      setLoading(false);
    }
  }, [isOnline, t.market.errorTitle, t.market.offlineEmpty]);

  useEffect(() => {
    void fetchRates();
  }, [fetchRates]);

  // When an Admin views Market Prices and today's fetched rates aren't yet saved in Firestore,
  // auto-persist today's live feed cleanly once per day.
  useEffect(() => {
    if (
      !firebaseUser ||
      !isAdmin ||
      !isOnline ||
      liveRatesFeed.length === 0 ||
      autoSyncedDayRef.current === todayDate
    ) {
      return;
    }

    const syncFlagKey = `kisan_dost_cloud_sync_${todayDate}`;
    if (localStorage.getItem(syncFlagKey) === "done") {
      autoSyncedDayRef.current = todayDate;
      return;
    }

    let active = true;
    autoSyncedDayRef.current = todayDate;
    const existingIds = new Set(rates.filter((r) => r.isCloudDoc).map((r) => r.id));
    const todaysLive = liveRatesFeed.filter((r) => r.date === todayDate);
    const toSave = todaysLive.length > 0 ? todaysLive : liveRatesFeed.slice(0, 60);

    void syncLiveRatesToFirestore(toSave, firebaseUser.uid, existingIds)
      .then((count) => {
        try {
          localStorage.setItem(syncFlagKey, "done");
        } catch {
          // ignore
        }
        if (active && count > 0) {
          void fetchRates();
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [fetchRates, firebaseUser, isAdmin, isOnline, liveRatesFeed, rates, todayDate]);

  const cropName = useCallback(
    (cropId: string, fallbackName?: string) =>
      MAIN_CROPS.find((c) => c.id === cropId)?.names[lang] ??
      fallbackName ??
      cropId,
    [lang]
  );

  const mandiDisplayName = useCallback(
    (mandiId: string, fallback: string) =>
      PAKISTAN_MANDIS.find((m) => m.id === mandiId)?.names[lang] ?? fallback,
    [lang]
  );

  const availableMandis = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rates) {
      if (!map.has(r.mandiId)) {
        map.set(r.mandiId, mandiDisplayName(r.mandiId, r.city || r.mandiName));
      }
    }
    return Array.from(map.entries())
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [mandiDisplayName, rates]);

  // Resolve Today vs Yesterday fallback ("Kal ka rate hai") per (cropId + mandiId + source)
  const resolvedDailyRates = useMemo<DisplayMarketRate[]>(() => {
    const groups = new Map<string, MarketRate[]>();
    for (const r of rates) {
      const srcTag = r.source.toLowerCase().includes("mandioye")
        ? "mandioye"
        : r.source.toLowerCase().includes("amis")
          ? "amis"
          : "admin";
      const key = `${r.cropId}::${r.mandiId}::${srcTag}`;
      const list = groups.get(key) ?? [];
      list.push(r);
      groups.set(key, list);
    }

    const picked: DisplayMarketRate[] = [];
    for (const list of groups.values()) {
      const sorted = list.slice().sort((a, b) => b.date.localeCompare(a.date));
      const todayItem = sorted.find((item) => item.date === todayDate);
      if (todayItem) {
        picked.push({
          ...todayItem,
          isYesterdayFallback: false,
        });
        continue;
      }

      const yesterdayItem =
        sorted.find((item) => item.date === yesterdayDate) ?? sorted[0];
      if (yesterdayItem) {
        picked.push({
          ...yesterdayItem,
          isYesterdayFallback: yesterdayItem.date < todayDate,
        });
      }
    }

    return picked.sort(
      (a, b) =>
        (a.isYesterdayFallback ? 1 : 0) - (b.isYesterdayFallback ? 1 : 0) ||
        b.date.localeCompare(a.date) ||
        a.cropId.localeCompare(b.cropId) ||
        (a.city || a.mandiName).localeCompare(b.city || b.mandiName)
    );
  }, [rates, todayDate, yesterdayDate]);

  const filteredRates = useMemo(() => {
    return resolvedDailyRates.filter((r) => {
      if (cropFilter !== "all" && r.cropId !== cropFilter) return false;
      if (mandiFilter !== "all" && r.mandiId !== mandiFilter) return false;
      return true;
    });
  }, [cropFilter, mandiFilter, resolvedDailyRates]);

  const hasAnyTodayRates = useMemo(
    () => filteredRates.some((r) => !r.isYesterdayFallback),
    [filteredRates]
  );

  const hasAnyYesterdayFallback = useMemo(
    () => filteredRates.some((r) => r.isYesterdayFallback),
    [filteredRates]
  );

  const compareCropId = useMemo(() => {
    if (cropFilter !== "all") return cropFilter;
    return filteredRates[0]?.cropId || "wheat";
  }, [cropFilter, filteredRates]);

  const mandiComparisonRows = useMemo(() => {
    const cropRows = resolvedDailyRates.filter((r) => r.cropId === compareCropId);
    const latestByMandi = new Map<string, DisplayMarketRate>();
    for (const row of cropRows) {
      const existing = latestByMandi.get(row.mandiId);
      if (!existing || row.date > existing.date) {
        latestByMandi.set(row.mandiId, row);
      }
    }
    return Array.from(latestByMandi.values())
      .slice(0, 12)
      .sort((a, b) => getRatePer40Kg(b) - getRatePer40Kg(a));
  }, [compareCropId, resolvedDailyRates]);

  const compareMaxCeiling = useMemo(() => {
    const maxVal = mandiComparisonRows.reduce(
      (acc, r) => Math.max(acc, getRatePer40Kg(r)),
      0
    );
    return maxVal > 0 ? maxVal : 1;
  }, [mandiComparisonRows]);

  const trendPoints = useMemo(() => {
    const matching = rates.filter(
      (r) =>
        r.cropId === compareCropId &&
        (mandiFilter === "all" || r.mandiId === mandiFilter)
    );
    const byDate = new Map<
      string,
      { date: string; minSum: number; maxSum: number; count: number }
    >();
    for (const r of matching) {
      const min40 = r.unit === "100 kg" ? Math.round(r.minPrice * 0.4) : r.minPrice;
      const max40 = r.unit === "100 kg" ? Math.round(r.maxPrice * 0.4) : r.maxPrice;
      const cur = byDate.get(r.date) ?? {
        date: r.date,
        minSum: 0,
        maxSum: 0,
        count: 0,
      };
      cur.minSum += min40;
      cur.maxSum += max40;
      cur.count += 1;
      byDate.set(r.date, cur);
    }
    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({
        date: d.date,
        minPrice: Math.round(d.minSum / d.count),
        maxPrice: Math.round(d.maxSum / d.count),
        unit: "40 kg",
      }));
  }, [compareCropId, mandiFilter, rates]);

  useEffect(() => {
    setSelectedTrendIndex(trendPoints.length > 0 ? trendPoints.length - 1 : null);
  }, [trendPoints.length, compareCropId, mandiFilter]);

  async function handleGoogleSignIn() {
    setAuthError("");
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError(t.firebaseAuth.authPopupError);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGoogleSignOut() {
    setAuthError("");
    setAuthBusy(true);
    try {
      await signOutFirebase();
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleManualSyncNow() {
    if (!firebaseUser || !isAdmin || !isOnline) return;
    setSyncBusy(true);
    setSyncMsg("");
    setAdminActionError("");
    try {
      const res = await fetch("/api/mandi/sync", { method: "POST" });
      const data = (await res.json()) as LiveRatesApiResponse;
      if (!res.ok) {
        throw new Error("Sync request failed.");
      }

      const freshRates = data.rates ?? [];
      const existingIds = new Set(rates.filter((r) => r.isCloudDoc).map((r) => r.id));
      const savedCount = await syncLiveRatesToFirestore(
        freshRates,
        firebaseUser.uid,
        existingIds
      );

      setSyncMsg(
        `${t.market.admin.syncDoneMsg} (${freshRates.length} fetched, ${savedCount} new saved)`
      );
      await fetchRates();
    } catch (err) {
      setAdminActionError(
        err instanceof Error ? err.message : t.market.errorTitle
      );
    } finally {
      setSyncBusy(false);
    }
  }

  function startEditingRate(rate: MarketRate) {
    const p40 = getRatePer40Kg(rate);
    const min40 = rate.unit === "100 kg" ? Math.round(rate.minPrice * 0.4) : rate.minPrice;
    const max40 = rate.unit === "100 kg" ? Math.round(rate.maxPrice * 0.4) : rate.maxPrice;
    setEditingRate(rate);
    setEditCrop(rate.cropId);
    setEditCity(rate.city || rate.mandiName);
    setEditPrice40Kg(String(p40));
    setEditMin(String(min40));
    setEditMax(String(max40));
    setEditDate(rate.date);
    setEditSource(rate.source || "Admin Edited");
    setEditError("");
    setEditSuccess("");
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdmin || !editingRate) return;
    setEditError("");
    setEditSuccess("");
    const p40Num = Number(editPrice40Kg);
    if (!Number.isFinite(p40Num) || p40Num < 50 || p40Num > 500000) {
      setEditError("Price per 40 kg must be between 50 and 500,000 Rs.");
      return;
    }
    const p40 = Math.round(p40Num);
    const rawMinNum = editMin.trim() ? Number(editMin) : p40;
    const rawMaxNum = editMax.trim() ? Number(editMax) : p40;
    if (
      !Number.isFinite(rawMinNum) ||
      rawMinNum < 50 ||
      rawMinNum > 500000 ||
      !Number.isFinite(rawMaxNum) ||
      rawMaxNum < 50 ||
      rawMaxNum > 500000
    ) {
      setEditError("Min and Max prices must be between 50 and 500,000 Rs.");
      return;
    }

    setEditBusy(true);

    try {
      const rawMin = Math.round(rawMinNum);
      const rawMax = Math.round(rawMaxNum);
      const minVal = Math.min(rawMin, p40);
      const maxVal = Math.max(rawMax, p40);

      const valRes = await fetch("/api/market-prices/validate-rate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          crop: editCrop,
          mandi: editCity,
          minPrice: minVal,
          maxPrice: maxVal,
          unit: "40 kg",
          source: editSource.trim() || "Admin Edited",
          date: editDate,
        }),
      });
      const valData = await valRes.json();
      if (!valRes.ok || !valData.rate) {
        setEditError(valData.message || t.market.errorTitle);
        return;
      }

      const cropLabel =
        MAIN_CROPS.find((c) => c.id === editCrop)?.names.en ?? editCrop;

      await updateMarketRateInFirestore(
        editingRate.id,
        {
          ...(valData.rate as ValidatedRatePayload),
          cropName: cropLabel,
          city: editCity.trim(),
          pricePer40Kg: p40,
        },
        firebaseUser.uid,
        Boolean(editingRate.isCloudDoc)
      );

      setEditSuccess(t.market.admin.rateUpdatedMsg);
      setEditingRate(null);
      await fetchRates();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : t.market.errorTitle);
    } finally {
      setEditBusy(false);
    }
  }

  async function handleSingleRateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdmin) return;
    setEntryError("");
    setEntrySuccess("");
    setEntryBusy(true);
    try {
      const valRes = await fetch("/api/market-prices/validate-rate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          crop: entryCrop,
          mandi: entryMandi,
          minPrice: Number(entryMin),
          maxPrice: Number(entryMax),
          unit: entryUnit,
          source: entrySource,
          date: entryDate,
        }),
      });
      const valData = await valRes.json();
      if (!valRes.ok || !valData.rate) {
        setEntryError(valData.message || t.market.errorTitle);
        return;
      }

      await addMarketRateToFirestore(
        valData.rate as ValidatedRatePayload,
        firebaseUser.uid
      );
      setEntryMin("");
      setEntryMax("");
      setEntrySuccess(t.market.admin.rateSavedMsg);
      await fetchRates();
    } catch (err) {
      setEntryError(err instanceof Error ? err.message : t.market.errorTitle);
    } finally {
      setEntryBusy(false);
    }
  }

  async function handleCsvUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdmin) return;
    setCsvError("");
    setCsvSuccess("");
    setCsvBusy(true);
    try {
      const res = await fetch("/api/market-prices/validate-csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.rates)) {
        setCsvError(data.message || t.market.errorTitle);
        return;
      }

      const validatedRates = data.rates as ValidatedRatePayload[];
      await batchImportMarketRatesToFirestore(validatedRates, firebaseUser.uid);
      setCsvText("");
      setCsvSuccess(`${t.market.admin.csvImportedMsg} (${validatedRates.length})`);
      await fetchRates();
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : t.market.errorTitle);
    } finally {
      setCsvBusy(false);
    }
  }

  async function handleSeedDemoRates() {
    if (!firebaseUser || !isAdmin) return;
    setSeedBusy(true);
    setSeedSuccess("");
    setAdminActionError("");
    try {
      await seedDemoMarketRatesToFirestore(firebaseUser.uid);
      setSeedSuccess(t.firebaseAuth.seededMsg);
      await fetchRates();
    } catch (err) {
      setAdminActionError(
        err instanceof Error ? err.message : t.market.errorTitle
      );
    } finally {
      setSeedBusy(false);
    }
  }

  async function handleDeleteRate(id: string) {
    if (!firebaseUser || !isAdmin || !hasCloudDocs) return;
    setAdminActionError("");
    try {
      await deleteMarketRateFromFirestore(id);
      await fetchRates();
    } catch (err) {
      setAdminActionError(
        err instanceof Error ? err.message : t.market.errorTitle
      );
    }
  }

  const adminFilteredRates = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    const list = rates.filter((r) => {
      if (!q) return true;
      return (
        r.cropId.toLowerCase().includes(q) ||
        (r.cropName || "").toLowerCase().includes(q) ||
        (r.city || r.mandiName).toLowerCase().includes(q) ||
        r.source.toLowerCase().includes(q) ||
        r.date.includes(q)
      );
    });
    return list.slice(0, 40);
  }, [adminSearch, rates]);

  // Inline SVG trend chart geometry
  const chartW = 560;
  const chartH = 205;
  const padL = 56;
  const padR = 20;
  const padT = 18;
  const padB = 34;

  const trendBounds = useMemo(() => {
    if (trendPoints.length === 0) return { min: 0, max: 100 };
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of trendPoints) {
      if (p.minPrice < lo) lo = p.minPrice;
      if (p.maxPrice > hi) hi = p.maxPrice;
    }
    const span = Math.max(200, hi - lo);
    return {
      min: Math.max(0, Math.floor((lo - span * 0.15) / 100) * 100),
      max: Math.ceil((hi + span * 0.15) / 100) * 100,
    };
  }, [trendPoints]);

  const xPos = (i: number) => {
    if (trendPoints.length <= 1) return padL + (chartW - padL - padR) / 2;
    return padL + (i / (trendPoints.length - 1)) * (chartW - padL - padR);
  };

  const yPos = (val: number) => {
    const ratio =
      (val - trendBounds.min) / Math.max(1, trendBounds.max - trendBounds.min);
    return chartH - padB - ratio * (chartH - padT - padB);
  };

  if (adminMode) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C15]">
              {t.market.admin.title}
            </h1>
            <p className="text-sm sm:text-base text-[#425449] mt-0.5">
              {t.market.admin.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {firebaseUser && (
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleSignOut()}
                className="min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-white hover:bg-[#F4F5F0] text-[#111C15] text-sm font-bold flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>{t.firebaseAuth.signOutBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setAdminMode(false)}
              className="min-h-[48px] px-4 rounded-xl bg-[#1B5E3A] text-white text-sm font-extrabold flex items-center gap-2"
            >
              {isRtl ? (
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{t.market.backToRatesBtn}</span>
            </button>
          </div>
        </div>

        {/* Firebase Google Auth Gate */}
        {!authReady ? (
          <div className="kd-card rounded-3xl p-6 text-sm font-bold text-[#425449]">
            {t.market.loadingRates}
          </div>
        ) : !firebaseUser ? (
          <div className="kd-card rounded-3xl p-6 max-w-lg space-y-5">
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-2xl bg-[#E4EFE8] text-[#1B5E3A] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-[#111C15]">
                  {t.firebaseAuth.adminSignInTitle}
                </h2>
                <p className="text-sm text-[#425449]">
                  {t.firebaseAuth.adminSignInSubtitle}
                </p>
              </div>
            </div>

            {authError && (
              <p
                role="alert"
                className="text-sm font-bold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3"
              >
                {authError}
              </p>
            )}

            <button
              type="button"
              disabled={authBusy || !isOnline}
              onClick={() => void handleGoogleSignIn()}
              className="min-h-[52px] w-full px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-base flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <LogIn className="w-5 h-5" aria-hidden="true" />
              <span>{t.firebaseAuth.signInGoogleBtn}</span>
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="bg-white border border-[#FECACA] rounded-3xl p-6 max-w-lg space-y-4">
            <h2 className="text-lg font-extrabold text-[#991B1B]">
              {t.firebaseAuth.notAdminTitle}
            </h2>
            <p className="text-sm text-[#425449]">{t.firebaseAuth.notAdminBody}</p>
            <p className="text-xs font-bold text-[#111C15]">
              {t.firebaseAuth.signedInAs}: {firebaseUser.email}
            </p>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignOut()}
              className="min-h-[48px] px-5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-sm font-bold text-[#111C15] inline-flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t.firebaseAuth.signOutBtn}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Signed-in admin status + Daily 8 AM Website Sync */}
            <div className="kd-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <ShieldCheck className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
                  <span className="font-extrabold text-[#1B5E3A]">
                    {t.firebaseAuth.adminBadge}
                  </span>
                  <span className="text-[#5B6D62]">· {firebaseUser.email}</span>
                </div>

                {!hasCloudDocs && (
                  <button
                    type="button"
                    disabled={seedBusy || !isOnline}
                    onClick={() => void handleSeedDemoRates()}
                    className="min-h-[44px] px-4 rounded-xl border border-[#1B5E3A] bg-[#EDF5F0] text-[#1B5E3A] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <CloudUpload className="w-4 h-4" aria-hidden="true" />
                    <span>{t.firebaseAuth.seedDemoRatesBtn}</span>
                  </button>
                )}
              </div>

              <div className="pt-3 border-t border-[#EAEFEA] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
                    {t.market.admin.syncTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#425449]">
                    {t.market.admin.syncSubtitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#5B6D62] tabular-nums pt-0.5">
                    <span>amis.pk: {sourceCounts.amis}</span>
                    <span>·</span>
                    <span>mandioye.com: {sourceCounts.mandioye}</span>
                    {lastSyncAt && (
                      <>
                        <span>·</span>
                        <span>
                          {new Date(lastSyncAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={syncBusy || !isOnline}
                  onClick={() => void handleManualSyncNow()}
                  className="min-h-[50px] px-5 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${syncBusy ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>
                    {syncBusy
                      ? t.market.admin.syncingBtn
                      : t.market.admin.syncNowBtn}
                  </span>
                </button>
              </div>
            </div>

            {syncMsg && (
              <p className="text-sm font-bold text-[#1B5E3A] bg-[#EDF5F0] border border-[#BBD8C5] rounded-xl p-3">
                {syncMsg}
              </p>
            )}
            {editSuccess && (
              <p className="text-sm font-bold text-[#1B5E3A] bg-[#EDF5F0] border border-[#BBD8C5] rounded-xl p-3">
                {editSuccess}
              </p>
            )}
            {seedSuccess && (
              <p className="text-sm font-bold text-[#1B5E3A] bg-[#EDF5F0] border border-[#BBD8C5] rounded-xl p-3">
                {seedSuccess}
              </p>
            )}
            {adminActionError && (
              <p
                role="alert"
                className="text-sm font-bold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3"
              >
                {adminActionError}
              </p>
            )}

            {/* Inline Edit Rate Panel (shown when admin clicks Edit Rate) */}
            {editingRate && (
              <form
                onSubmit={handleSaveEdit}
                className="bg-[#FFFBEB] border-2 border-[#D97706] rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-[#111C15] flex items-center gap-2">
                    <Edit3 className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
                    <span>
                      {t.market.admin.editTitle}:{" "}
                      {cropName(editingRate.cropId, editingRate.cropName)} ·{" "}
                      {editingRate.city || editingRate.mandiName}
                    </span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingRate(null)}
                    aria-label={t.market.admin.cancelEditBtn}
                    className="w-10 h-10 rounded-xl bg-white border border-[#E5E7EB] flex items-center justify-center text-[#425449]"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-[#111C15] mb-1">
                      {t.market.admin.cropLabel}
                    </label>
                    <select
                      value={editCrop}
                      onChange={(e) => setEditCrop(e.target.value)}
                      className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white text-base font-bold"
                    >
                      {MAIN_CROPS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.names[lang]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#111C15] mb-1">
                      {t.market.admin.mandiLabel}
                    </label>
                    <input
                      type="text"
                      list="kisan-mandi-cities-datalist"
                      required
                      value={editCity}
                      onChange={(e) => setEditCity(e.target.value)}
                      className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white text-base"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-extrabold text-[#1B5E3A] mb-1">
                      {t.market.admin.price40KgLabel}
                    </label>
                    <input
                      type="number"
                      required
                      min={50}
                      max={500000}
                      value={editPrice40Kg}
                      onChange={(e) => setEditPrice40Kg(e.target.value)}
                      className="w-full min-h-[48px] px-3.5 rounded-xl border-2 border-[#1B5E3A] bg-white text-base font-extrabold tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#111C15] mb-1">
                      {t.market.admin.minPriceLabel}
                    </label>
                    <input
                      type="number"
                      min={50}
                      max={500000}
                      value={editMin}
                      onChange={(e) => setEditMin(e.target.value)}
                      className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white text-base tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#111C15] mb-1">
                      {t.market.admin.maxPriceLabel}
                    </label>
                    <input
                      type="number"
                      min={50}
                      max={500000}
                      value={editMax}
                      onChange={(e) => setEditMax(e.target.value)}
                      className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white text-base tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#111C15] mb-1">
                      {t.market.admin.dateLabel}
                    </label>
                    <input
                      type="date"
                      required
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white text-base tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#111C15] mb-1">
                    {t.market.admin.sourceLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={editSource}
                    onChange={(e) => setEditSource(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white text-base"
                  />
                </div>

                {editError && (
                  <p
                    role="alert"
                    className="text-sm font-bold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3"
                  >
                    {editError}
                  </p>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={editBusy || !isOnline}
                    className="min-h-[50px] px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-sm inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>{t.market.admin.saveEditBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingRate(null)}
                    className="min-h-[50px] px-5 rounded-2xl border border-[#C7D1C0] bg-white text-[#111C15] font-bold text-sm"
                  >
                    {t.market.admin.cancelEditBtn}
                  </button>
                </div>
              </form>
            )}

            {/* Existing & Fetched Rates List with Edit & Delete */}
            <div className="kd-card rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-[#425449]">
                  <strong className="text-[#111C15]">{t.market.admin.importAmisTitle}: </strong>
                  {t.market.admin.importAmisHint}
                </div>
                <input
                  type="search"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Filter crop or city..."
                  className="min-h-[44px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-sm sm:w-56"
                />
              </div>

              <div className="divide-y divide-[#EAEFEA]">
                {adminFilteredRates.map((r) => {
                  const p40 = getRatePer40Kg(r);
                  return (
                    <div
                      key={`${r.id}_${r.source}`}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-[#111C15]">
                          {cropName(r.cropId, r.cropName)} ·{" "}
                          {mandiDisplayName(r.mandiId, r.city || r.mandiName)}
                        </div>
                        <div className="text-xs text-[#425449] tabular-nums">
                          <span className="font-extrabold text-[#1B5E3A]">
                            {t.market.pkrUnit} {p40.toLocaleString()} / 40 kg
                          </span>{" "}
                          · {r.source} · {r.date}
                          {r.isDemo ? ` · ${t.market.demoTag}` : ""}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditingRate(r)}
                          className="min-h-[42px] px-3.5 rounded-xl border border-[#1B5E3A] bg-[#EDF5F0] hover:bg-[#DCECE2] text-[#1B5E3A] text-xs font-extrabold flex items-center gap-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.market.admin.editRateBtn}</span>
                        </button>

                        {r.isCloudDoc && hasCloudDocs && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteRate(r.id)}
                            aria-label={t.market.admin.deleteRateLabel}
                            className="min-h-[42px] px-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] text-xs font-extrabold flex items-center gap-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t.market.admin.deleteRateLabel}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Single Rate Entry */}
            <form
              onSubmit={handleSingleRateSubmit}
              className="kd-card rounded-3xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-lg font-extrabold text-[#111C15] flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
                <span>{t.market.admin.singleEntryTitle}</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-bold text-[#111C15] mb-1">
                    {t.market.admin.cropLabel}
                  </label>
                  <select
                    value={entryCrop}
                    onChange={(e) => setEntryCrop(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold"
                  >
                    {MAIN_CROPS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.names[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#111C15] mb-1">
                    {t.market.admin.mandiLabel}
                  </label>
                  <input
                    type="text"
                    list="kisan-mandi-cities-datalist"
                    required
                    value={entryMandi}
                    onChange={(e) => setEntryMandi(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base"
                  />
                  <datalist id="kisan-mandi-cities-datalist">
                    {PAKISTAN_MANDIS.map((m) => (
                      <option key={m.id} value={m.names.en} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#111C15] mb-1">
                    {t.market.admin.unitLabel}
                  </label>
                  <select
                    value={entryUnit}
                    onChange={(e) =>
                      setEntryUnit(e.target.value as "40 kg" | "100 kg")
                    }
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold"
                  >
                    <option value="40 kg">40 kg</option>
                    <option value="100 kg">100 kg</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#111C15] mb-1">
                    {t.market.admin.minPriceLabel}
                  </label>
                  <input
                    type="number"
                    required
                    min={50}
                    max={500000}
                    value={entryMin}
                    onChange={(e) => setEntryMin(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#111C15] mb-1">
                    {t.market.admin.maxPriceLabel}
                  </label>
                  <input
                    type="number"
                    required
                    min={50}
                    max={500000}
                    value={entryMax}
                    onChange={(e) => setEntryMax(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#111C15] mb-1">
                    {t.market.admin.dateLabel}
                  </label>
                  <input
                    type="date"
                    required
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#111C15] mb-1">
                  {t.market.admin.sourceLabel}
                </label>
                <input
                  type="text"
                  required
                  value={entrySource}
                  onChange={(e) => setEntrySource(e.target.value)}
                  className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base"
                />
              </div>

              {entryError && (
                <p
                  role="alert"
                  className="text-sm font-bold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3"
                >
                  {entryError}
                </p>
              )}
              {entrySuccess && (
                <p className="text-sm font-bold text-[#1B5E3A] bg-[#EDF5F0] border border-[#BBD8C5] rounded-xl p-3">
                  {entrySuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={entryBusy || !isOnline}
                className="min-h-[52px] px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-base disabled:opacity-60"
              >
                {t.market.admin.submitRateBtn}
              </button>
            </form>

            {/* CSV Upload */}
            <form
              onSubmit={handleCsvUpload}
              className="kd-card rounded-3xl p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2 className="text-lg font-extrabold text-[#111C15] flex items-center gap-2">
                  <FileSpreadsheet
                    className="w-5 h-5 text-[#1B5E3A]"
                    aria-hidden="true"
                  />
                  <span>{t.market.admin.csvTitle}</span>
                </h2>
                <p className="text-sm text-[#425449] mt-0.5">{t.market.admin.csvHint}</p>
              </div>

              <input
                ref={csvFileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  file.text().then((txt) => {
                    setCsvText(txt);
                    setCsvError("");
                  });
                  e.target.value = "";
                }}
              />

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => csvFileInputRef.current?.click()}
                  className="min-h-[48px] px-4 rounded-xl border border-[#1B5E3A] bg-[#EDF5F0] text-[#111C15] text-sm font-extrabold flex items-center gap-2"
                >
                  <Upload className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
                  <span>{t.market.admin.csvFileBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const today = pktIsoDate(0);
                    setCsvText(
                      `crop,mandi,minPrice,maxPrice,unit,source,date\nwheat,Multan,4420,4680,40 kg,amis.pk,${today}\npotato,Okara,2200,2750,40 kg,mandioye.com,${today}`
                    );
                    setCsvError("");
                  }}
                  className="min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-white text-[#111C15] text-sm font-bold"
                >
                  {t.market.admin.csvSampleBtn}
                </button>
              </div>

              <textarea
                rows={4}
                dir="ltr"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={t.market.admin.csvPlaceholder}
                className="w-full p-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-sm font-mono text-[#111C15]"
              />

              {csvError && (
                <p
                  role="alert"
                  className="text-sm font-bold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3"
                >
                  {csvError}
                </p>
              )}
              {csvSuccess && (
                <p className="text-sm font-bold text-[#1B5E3A] bg-[#EDF5F0] border border-[#BBD8C5] rounded-xl p-3">
                  {csvSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={csvBusy || !csvText.trim() || !isOnline}
                className="min-h-[52px] px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-base disabled:opacity-60"
              >
                {t.market.admin.uploadCsvBtn}
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-6">
      {/* Realistic Mandi Harvest Header Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#78350F] to-[#B45309] text-white min-h-[168px] flex items-end shadow-sm">
        {!headerImgFailed && (
          <img
            src={MANDI_HEADER_IMG}
            alt={t.market.title}
            referrerPolicy="no-referrer"
            onError={() => setHeaderImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#1D1206]/92 via-[#1D1206]/68 to-[#1D1206]/25"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold">{t.market.title}</h1>
            <p className="text-sm sm:text-base text-[#F3EDE6]">{t.market.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => setAdminMode(true)}
            className="min-h-[48px] px-4 rounded-xl bg-white/95 hover:bg-white text-[#111C15] text-sm font-extrabold flex items-center gap-2 shrink-0 shadow-sm"
          >
            <Lock className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
            <span>{t.market.adminToggleBtn}</span>
          </button>
        </div>
      </section>

      {/* Today's Date Strip on Top */}
      <section className="kd-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-[#EDF5F0] text-[#1B5E3A] flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-[#5B6D62]">
              {t.market.todayDateLabel}
            </div>
            <div className="text-base sm:text-lg font-extrabold text-[#111C15] tabular-nums">
              {formatReadablePktDate(todayDate, lang)}{" "}
              <span className="text-xs font-semibold text-[#5B6D62]">({todayDate})</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#1B5E3A] bg-[#EDF5F0] border border-[#C7DFCE] rounded-xl px-3 py-1.5">
            {t.market.sourcesSyncBadge}
          </span>
          {!hasAnyTodayRates && hasAnyYesterdayFallback && (
            <span className="text-xs font-extrabold text-[#92400E] bg-[#FEF7E6] border border-[#F3D79B] rounded-xl px-3 py-1.5">
              {t.market.kalKaRateText}
            </span>
          )}
        </div>
      </section>

      {/* Offline Banner */}
      {(!isOnline || usingSavedOffline) && rates.length > 0 && (
        <div
          role="status"
          className="bg-[#FEF7E6] border border-[#F3D79B] rounded-2xl p-4 flex items-center justify-between gap-3 text-[#78350F] text-sm font-bold"
        >
          <div className="flex items-center gap-2.5">
            <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.market.offlineBanner}</span>
          </div>
          {lastFetchedAt && (
            <span className="text-xs tabular-nums shrink-0">
              {new Date(lastFetchedAt).toLocaleDateString()}
            </span>
          )}
        </div>
      )}

      {/* Filter Controls: City Filter & Crop Filter */}
      <section className="kd-card rounded-3xl p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="market-mandi-filter"
              className="block text-xs sm:text-sm font-extrabold text-[#425449] mb-1.5"
            >
              {t.market.filterMandiLabel}
            </label>
            <select
              id="market-mandi-filter"
              value={mandiFilter}
              onChange={(e) => setMandiFilter(e.target.value)}
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold text-[#111C15]"
            >
              <option value="all">{t.market.allMandisOption}</option>
              {availableMandis.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="market-crop-filter"
              className="block text-xs sm:text-sm font-extrabold text-[#425449] mb-1.5"
            >
              {t.market.filterCropLabel}
            </label>
            <select
              id="market-crop-filter"
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold text-[#111C15]"
            >
              <option value="all">{t.market.allCropsOption}</option>
              {MAIN_CROPS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.names[lang]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {loading && rates.length === 0 && (
        <div className="space-y-4 animate-pulse" aria-busy="true" aria-label={t.market.loadingRates}>
          <div className="kd-card rounded-3xl p-5 space-y-3">
            <div className="h-5 w-40 rounded bg-[#E3EAE0]" />
            <div className="h-32 w-full rounded-2xl bg-[#EDF2EA]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {[0, 1].map((idx) => (
              <div key={idx} className="kd-card rounded-3xl p-4 space-y-2.5">
                <div className="h-4 w-28 rounded bg-[#E3EAE0]" />
                <div className="h-6 w-40 rounded bg-[#EDF2EA]" />
                <div className="h-3.5 w-32 rounded bg-[#EDF2EA]" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && errorMsg && rates.length === 0 && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-3xl p-6 space-y-3"
        >
          <p className="font-bold text-[#991B1B]">{errorMsg}</p>
          {isOnline && (
            <button
              type="button"
              onClick={() => void fetchRates()}
              className="min-h-[48px] px-5 rounded-2xl bg-[#991B1B] text-white font-bold text-sm inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>{t.market.retryButton}</span>
            </button>
          )}
        </div>
      )}

      {/* Full Filtered Rate Cards (cropName, city, price per 40kg, date + Kal ka rate hai fallback) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#111C15]">
            {t.market.ratesListTitle} ({filteredRates.length})
          </h2>
        </div>

        {filteredRates.length === 0 ? (
          <div className="kd-card rounded-3xl p-6 text-sm text-[#425449]">
            {t.market.emptyRates}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredRates.map((rate) => {
              const p40 = getRatePer40Kg(rate);
              const min40 =
                rate.unit === "100 kg"
                  ? Math.round(rate.minPrice * 0.4)
                  : rate.minPrice;
              const max40 =
                rate.unit === "100 kg"
                  ? Math.round(rate.maxPrice * 0.4)
                  : rate.maxPrice;

              return (
                <div
                  key={`${rate.id}_${rate.source}`}
                  className="kd-card rounded-3xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-base sm:text-lg font-extrabold text-[#111C15]">
                        {cropName(rate.cropId, rate.cropName)} ·{" "}
                        {mandiDisplayName(rate.mandiId, rate.city || rate.mandiName)}
                      </div>
                      <div className="text-xs sm:text-sm text-[#425449] mt-0.5">
                        {t.market.sourceLabel}: {rate.source}
                      </div>
                    </div>
                    <div className="text-end shrink-0">
                      {rate.isYesterdayFallback ? (
                        <span className="inline-block text-xs font-extrabold text-[#92400E] bg-[#FEF7E6] border border-[#F3D79B] rounded-lg px-2.5 py-1">
                          {t.market.kalKaRateText}
                        </span>
                      ) : (
                        <span className="inline-block text-xs font-extrabold text-[#1B5E3A] bg-[#EDF5F0] border border-[#C7DFCE] rounded-lg px-2.5 py-1">
                          {t.market.todayRateBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EAEFEA] flex items-baseline justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#5B6D62]">
                        {t.market.per40KgLabel}
                      </div>
                      <div className="text-2xl font-extrabold text-[#1B5E3A] tabular-nums">
                        {t.market.pkrUnit} {p40.toLocaleString()}
                      </div>
                    </div>

                    {min40 !== max40 && (
                      <div className="text-end text-xs text-[#425449] tabular-nums">
                        <div>
                          {t.market.minLabel}: {t.market.pkrUnit} {min40.toLocaleString()}
                        </div>
                        <div>
                          {t.market.maxLabel}: {t.market.pkrUnit} {max40.toLocaleString()}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-[#EAEFEA] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#425449] tabular-nums">
                      {t.market.dateLabel}: {rate.date}
                      {rate.isYesterdayFallback && (
                        <span className="ms-2 font-bold text-[#92400E]">
                          · {t.market.kalKaRateText}
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2.5">
                      {rate.isDemo && (
                        <span className="font-bold text-[#425449]">
                          {t.market.demoTag}
                        </span>
                      )}
                      {rate.isOutdated && (
                        <span className="font-extrabold text-[#92400E] inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.market.outdatedTag}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Compare Cities + Trend Chart */}
      {resolvedDailyRates.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* City Comparison Card */}
          <section className="kd-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#111C15]">
                {t.market.compareTitle} · {cropName(compareCropId)}
              </h2>
              <p className="text-xs sm:text-sm text-[#425449]">
                {t.market.compareSubtitle}
              </p>
            </div>

            {mandiComparisonRows.length === 0 ? (
              <p className="text-sm text-[#425449]">{t.market.emptyRates}</p>
            ) : (
              <div className="divide-y divide-[#EAEFEA]">
                {mandiComparisonRows.map((row) => {
                  const p40 = getRatePer40Kg(row);
                  const barPct = Math.max(
                    12,
                    Math.round((p40 / compareMaxCeiling) * 100)
                  );
                  return (
                    <div
                      key={`${row.id}_cmp`}
                      className="py-3 first:pt-0 last:pb-0 space-y-2"
                    >
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-extrabold text-[#111C15]">
                          {mandiDisplayName(row.mandiId, row.city || row.mandiName)}
                        </span>
                        <span className="font-extrabold text-[#1B5E3A] tabular-nums">
                          {t.market.pkrUnit} {p40.toLocaleString()} / 40 kg
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-[#E9EFE5] relative overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#2E7D52] to-[#1B5E3A]"
                          style={{ width: `${Math.min(100, barPct)}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6D62]">
                        <span className="tabular-nums">{row.date}</span>
                        {row.isYesterdayFallback && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-[#92400E]">
                              {t.market.kalKaRateText}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Price Trend Chart */}
          <section className="kd-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#111C15] flex items-center gap-2">
                  <TrendingUp
                    className="w-5 h-5 text-[#1B5E3A]"
                    aria-hidden="true"
                  />
                  <span>
                    {t.market.trendTitle} · {cropName(compareCropId)}
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-[#425449]">
                  {t.market.trendSubtitle}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold">
                <span className="text-[#1B5E3A]">● {t.market.maxLabel}</span>
                <span className="text-[#B45309]">● {t.market.minLabel}</span>
              </div>
            </div>

            {trendPoints.length < 2 ? (
              <div className="py-6 text-sm text-[#425449]">
                {t.market.trendNotEnough}
              </div>
            ) : (
              <div className="space-y-3">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full h-auto overflow-visible"
                  role="img"
                  aria-label={t.market.trendTitle}
                >
                  <defs>
                    <linearGradient id="kdTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1B5E3A" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#1B5E3A" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {[0, 0.5, 1].map((frac) => {
                    const val = Math.round(
                      trendBounds.min +
                        frac * (trendBounds.max - trendBounds.min)
                    );
                    const y = yPos(val);
                    return (
                      <g key={frac}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={chartW - padR}
                          y2={y}
                          stroke="#E2E8DF"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          fill="#5B6D62"
                          fontSize="11"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {val.toLocaleString()}
                        </text>
                      </g>
                    );
                  })}

                  <polygon
                    fill="url(#kdTrendFill)"
                    points={`${xPos(0)},${chartH - padB} ${trendPoints
                      .map((p, i) => `${xPos(i)},${yPos(p.maxPrice)}`)
                      .join(" ")} ${xPos(trendPoints.length - 1)},${chartH - padB}`}
                  />

                  <polyline
                    fill="none"
                    stroke="#1B5E3A"
                    strokeWidth="3"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={trendPoints
                      .map((p, i) => `${xPos(i)},${yPos(p.maxPrice)}`)
                      .join(" ")}
                  />

                  <polyline
                    fill="none"
                    stroke="#B45309"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={trendPoints
                      .map((p, i) => `${xPos(i)},${yPos(p.minPrice)}`)
                      .join(" ")}
                  />

                  {trendPoints.map((p, i) => {
                    const x = xPos(i);
                    const selected = selectedTrendIndex === i;
                    const labelStep = Math.max(1, Math.ceil(trendPoints.length / 5));
                    const showDateLabel =
                      trendPoints.length <= 5 ||
                      i === 0 ||
                      i === trendPoints.length - 1 ||
                      i % labelStep === 0;
                    return (
                      <g
                        key={p.date}
                        className="cursor-pointer"
                        onClick={() => setSelectedTrendIndex(i)}
                      >
                        {selected && (
                          <line
                            x1={x}
                            y1={padT}
                            x2={x}
                            y2={chartH - padB}
                            stroke="#1B5E3A"
                            strokeOpacity="0.28"
                            strokeDasharray="3 3"
                          />
                        )}
                        <circle
                          cx={x}
                          cy={yPos(p.maxPrice)}
                          r={selected ? 7 : 5}
                          fill="#1B5E3A"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <circle
                          cx={x}
                          cy={yPos(p.minPrice)}
                          r={selected ? 6 : 4.5}
                          fill="#B45309"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <circle cx={x} cy={yPos(p.maxPrice)} r={16} fill="transparent" />
                        {showDateLabel && (
                          <text
                            x={x}
                            y={chartH - 8}
                            textAnchor="middle"
                            fill={selected ? "#111C15" : "#5B6D62"}
                            fontWeight={selected ? "700" : "500"}
                            fontSize="11"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {p.date.slice(5)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {selectedTrendIndex !== null && trendPoints[selectedTrendIndex] && (
                  <div className="pt-3 border-t border-[#EAEFEA] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-extrabold text-[#111C15] tabular-nums">
                      {trendPoints[selectedTrendIndex].date}
                    </span>
                    <span className="font-extrabold text-[#1B5E3A] tabular-nums">
                      {t.market.minLabel}: {t.market.pkrUnit}{" "}
                      {trendPoints[selectedTrendIndex].minPrice.toLocaleString()} ·{" "}
                      {t.market.maxLabel}: {t.market.pkrUnit}{" "}
                      {trendPoints[selectedTrendIndex].maxPrice.toLocaleString()} /{" "}
                      {trendPoints[selectedTrendIndex].unit}
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
