import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  CloudUpload,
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
} from "lucide-react";
import type { User } from "firebase/auth";
import { signInWithGoogle, signOutFirebase } from "../firebase";
import {
  addMarketRateToFirestore,
  batchImportMarketRatesToFirestore,
  deleteMarketRateFromFirestore,
  fetchMarketRatesFromFirestore,
  seedDemoMarketRatesToFirestore,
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

const PRICES_CACHE_KEY = "kisan_dost_prices_last_v1";
const MANDI_HEADER_IMG = "/src/assets/images/pakistani_mandi_harvest_1796988165672.jpg";

interface CachedPrices {
  rates: MarketRate[];
  fetchedAt: number;
}

function localIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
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
  const [hasCloudDocs, setHasCloudDocs] = useState(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(
    () => loadCachedPrices()?.fetchedAt ?? null
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [usingSavedOffline, setUsingSavedOffline] = useState(false);
  const [headerImgFailed, setHeaderImgFailed] = useState(false);

  // Filters
  const [cropFilter, setCropFilter] = useState<string>(profile.crops[0] || "wheat");
  const userSelectedCropRef = useRef(false);
  const [mandiFilter, setMandiFilter] = useState<string>("all");
  const [selectedTrendIndex, setSelectedTrendIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!userSelectedCropRef.current && profile.crops[0]) {
      setCropFilter(profile.crops[0]);
    }
  }, [profile.crops]);

  // Admin panel mode
  const [adminMode, setAdminMode] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // Admin Single Rate Form
  const [entryCrop, setEntryCrop] = useState("wheat");
  const [entryMandi, setEntryMandi] = useState("Multan");
  const [entryMin, setEntryMin] = useState("");
  const [entryMax, setEntryMax] = useState("");
  const [entryUnit, setEntryUnit] = useState<"40 kg" | "100 kg">("40 kg");
  const [entrySource, setEntrySource] = useState("AMIS Punjab");
  const [entryDate, setEntryDate] = useState(() => localIsoDate());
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

  const fetchRates = useCallback(async () => {
    setErrorMsg("");
    if (!isOnline) {
      const cached = loadCachedPrices();
      if (cached) {
        setRates(cached.rates);
        setLastFetchedAt(cached.fetchedAt);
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
      const result = await fetchMarketRatesFromFirestore();
      const fetchedAt = Date.now();
      setRates(result.rates);
      setHasCloudDocs(result.hasCloudDocs);
      setLastFetchedAt(fetchedAt);
      try {
        localStorage.setItem(
          PRICES_CACHE_KEY,
          JSON.stringify({ rates: result.rates, fetchedAt })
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

  const cropName = useCallback(
    (cropId: string) =>
      MAIN_CROPS.find((c) => c.id === cropId)?.names[lang] ?? cropId,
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
        map.set(r.mandiId, mandiDisplayName(r.mandiId, r.mandiName));
      }
    }
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [mandiDisplayName, rates]);

  const filteredRates = useMemo(() => {
    return rates.filter((r) => {
      if (cropFilter !== "all" && r.cropId !== cropFilter) return false;
      if (mandiFilter !== "all" && r.mandiId !== mandiFilter) return false;
      return true;
    });
  }, [cropFilter, mandiFilter, rates]);

  const compareCropId = useMemo(() => {
    if (cropFilter !== "all") return cropFilter;
    return filteredRates[0]?.cropId || "wheat";
  }, [cropFilter, filteredRates]);

  const primaryCompareUnit = useMemo(() => {
    const matching = rates
      .filter((r) => r.cropId === compareCropId)
      .sort((a, b) => b.date.localeCompare(a.date));
    return matching[0]?.unit || "40 kg";
  }, [compareCropId, rates]);

  const mandiComparisonRows = useMemo(() => {
    const cropRows = rates.filter(
      (r) => r.cropId === compareCropId && r.unit === primaryCompareUnit
    );
    const latestByMandi = new Map<string, MarketRate>();
    for (const row of cropRows) {
      const existing = latestByMandi.get(row.mandiId);
      if (!existing || row.date > existing.date) {
        latestByMandi.set(row.mandiId, row);
      }
    }
    return Array.from(latestByMandi.values()).sort(
      (a, b) => b.maxPrice - a.maxPrice
    );
  }, [compareCropId, primaryCompareUnit, rates]);

  const compareMaxCeiling = useMemo(() => {
    const maxVal = mandiComparisonRows.reduce(
      (acc, r) => Math.max(acc, r.maxPrice),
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
    const activeUnit =
      matching
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))[0]?.unit ||
      primaryCompareUnit;
    const sourceRows = matching.filter((r) => r.unit === activeUnit);
    const byDate = new Map<
      string,
      { date: string; minSum: number; maxSum: number; count: number; unit: string }
    >();
    for (const r of sourceRows) {
      const cur = byDate.get(r.date) ?? {
        date: r.date,
        minSum: 0,
        maxSum: 0,
        count: 0,
        unit: r.unit,
      };
      cur.minSum += r.minPrice;
      cur.maxSum += r.maxPrice;
      cur.count += 1;
      byDate.set(r.date, cur);
    }
    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({
        date: d.date,
        minPrice: Math.round(d.minSum / d.count),
        maxPrice: Math.round(d.maxSum / d.count),
        unit: d.unit,
      }));
  }, [compareCropId, mandiFilter, primaryCompareUnit, rates]);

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
                className="min-h-[44px] px-4 rounded-xl border border-[#C7D1C0] bg-white hover:bg-[#F4F5F0] text-[#111C15] text-sm font-bold flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>{t.firebaseAuth.signOutBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setAdminMode(false)}
              className="min-h-[44px] px-4 rounded-xl bg-[#1B5E3A] text-white text-sm font-extrabold flex items-center gap-2"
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
              className="min-h-[46px] px-5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-sm font-bold text-[#111C15] inline-flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t.firebaseAuth.signOutBtn}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Signed-in admin status */}
            <div className="kd-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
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
                  className="min-h-[42px] px-4 rounded-xl border border-[#1B5E3A] bg-[#EDF5F0] text-[#1B5E3A] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CloudUpload className="w-4 h-4" aria-hidden="true" />
                  <span>{t.firebaseAuth.seedDemoRatesBtn}</span>
                </button>
              )}
            </div>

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
                    required
                    value={entryMandi}
                    onChange={(e) => setEntryMandi(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base"
                  />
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
                  className="min-h-[44px] px-4 rounded-xl border border-[#1B5E3A] bg-[#EDF5F0] text-[#111C15] text-sm font-extrabold flex items-center gap-2"
                >
                  <Upload className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
                  <span>{t.market.admin.csvFileBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const today = localIsoDate();
                    setCsvText(
                      `crop,mandi,minPrice,maxPrice,unit,source,date\nwheat,Multan,4420,4680,40 kg,AMIS Punjab,${today}\npotato,Okara,2200,2750,40 kg,AMIS Punjab,${today}`
                    );
                    setCsvError("");
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-[#C7D1C0] bg-white text-[#111C15] text-sm font-bold"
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

            {/* Existing Rates Management */}
            <div className="kd-card rounded-3xl p-5 sm:p-6 space-y-3">
              <div className="text-sm text-[#425449]">
                <strong className="text-[#111C15]">{t.market.admin.importAmisTitle}: </strong>
                {t.market.admin.importAmisHint}
              </div>

              <div className="divide-y divide-[#EAEFEA]">
                {rates.slice(0, 20).map((r) => (
                  <div
                    key={r.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#111C15]">
                        {cropName(r.cropId)} ·{" "}
                        {mandiDisplayName(r.mandiId, r.mandiName)}
                      </div>
                      <div className="text-xs text-[#425449] tabular-nums">
                        {t.market.pkrUnit} {r.minPrice.toLocaleString()}–
                        {r.maxPrice.toLocaleString()} / {r.unit} · {r.source} ·{" "}
                        {r.date}
                        {r.isDemo ? ` · ${t.market.demoTag}` : ""}
                      </div>
                    </div>
                    {hasCloudDocs && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteRate(r.id)}
                        aria-label={t.market.admin.deleteRateLabel}
                        className="min-h-[40px] px-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] text-xs font-extrabold flex items-center gap-1.5 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.market.admin.deleteRateLabel}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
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
            className="min-h-[44px] px-4 rounded-xl bg-white/95 hover:bg-white text-[#111C15] text-sm font-extrabold flex items-center gap-2 shrink-0 shadow-sm"
          >
            <Lock className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
            <span>{t.market.adminToggleBtn}</span>
          </button>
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

      {/* Filter Controls */}
      <section className="kd-card rounded-3xl p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
              onChange={(e) => {
                userSelectedCropRef.current = true;
                setCropFilter(e.target.value);
              }}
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

      {/* Compare Mandis + Trend Chart */}
      {rates.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Mandi Comparison Card */}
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
                  const leftPct = Math.round(
                    (row.minPrice / compareMaxCeiling) * 100
                  );
                  const widthPct = Math.max(
                    8,
                    Math.round(
                      ((row.maxPrice - row.minPrice) / compareMaxCeiling) * 100
                    )
                  );
                  return (
                    <div key={row.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-extrabold text-[#111C15]">
                          {mandiDisplayName(row.mandiId, row.mandiName)}
                        </span>
                        <span className="font-extrabold text-[#1B5E3A] tabular-nums">
                          {t.market.pkrUnit} {row.minPrice.toLocaleString()}–
                          {row.maxPrice.toLocaleString()} / {row.unit}
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-[#E9EFE5] relative overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#2E7D52] to-[#1B5E3A]"
                          style={{
                            marginInlineStart: `${Math.min(88, leftPct)}%`,
                            width: `${Math.min(100 - Math.min(88, leftPct), widthPct)}%`,
                          }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6D62]">
                        <span className="tabular-nums">{row.date}</span>
                        {row.isDemo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-[#425449]">
                              {t.market.demoTag}
                            </span>
                          </>
                        )}
                        {row.isOutdated && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-extrabold text-[#92400E]">
                              {t.market.outdatedTag}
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

                  {/* Area under Max curve */}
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
                        {/* Larger invisible touch target */}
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

      {/* Full Filtered Rate Cards */}
      <section className="space-y-3">
        <h2 className="text-lg sm:text-xl font-extrabold text-[#111C15]">
          {t.market.ratesListTitle}
        </h2>

        {filteredRates.length === 0 ? (
          <div className="kd-card rounded-3xl p-6 text-sm text-[#425449]">
            {t.market.emptyRates}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredRates.map((rate) => (
              <div
                key={rate.id}
                className="kd-card rounded-3xl p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base sm:text-lg font-extrabold text-[#111C15]">
                      {cropName(rate.cropId)} ·{" "}
                      {mandiDisplayName(rate.mandiId, rate.mandiName)}
                    </div>
                    <div className="text-xs sm:text-sm text-[#425449] mt-0.5">
                      {t.market.sourceLabel}: {rate.source}
                    </div>
                  </div>
                  <div className="text-end shrink-0">
                    <div className="text-xs text-[#5B6D62]">{t.market.unitLabel}</div>
                    <div className="text-sm font-extrabold text-[#111C15] tabular-nums">
                      {rate.unit}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EAEFEA] grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs text-[#5B6D62]">{t.market.minLabel}</div>
                    <div className="text-lg sm:text-xl font-extrabold text-[#111C15] tabular-nums">
                      {t.market.pkrUnit} {rate.minPrice.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5B6D62]">{t.market.maxLabel}</div>
                    <div className="text-lg sm:text-xl font-extrabold text-[#1B5E3A] tabular-nums">
                      {t.market.pkrUnit} {rate.maxPrice.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#EAEFEA] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#425449] tabular-nums">
                    {t.market.dateLabel}: {rate.date}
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
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
