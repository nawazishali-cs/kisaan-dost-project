import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  CloudUpload,
  Edit3,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import type { User } from "firebase/auth";
import { signInWithGoogle, signOutFirebase } from "../firebase";
import {
  addDiseaseEntryInFirestore,
  confirmDiseaseEntryInFirestore,
  deleteDiseaseEntryFromFirestore,
  fetchDiseaseEntriesFromFirestore,
  seedStarterDiseasesInFirestore,
  updateDiseaseEntryInFirestore,
} from "../services/firestoreData";
import { MAIN_CROPS } from "../data/pakistanData";
import type {
  DiseaseReferenceCropId,
  DiseaseReferenceEntry,
  FarmerProfile,
} from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";

interface DiseaseReferenceScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  isOnline: boolean;
  firebaseUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
}

type RefTab = "browse" | "admin";

const REF_CROPS: DiseaseReferenceCropId[] = [
  "wheat",
  "maize",
  "rice",
  "tomato",
  "potato",
];

const DISEASE_CACHE_KEY = "kisan_dost_disease_ref_v1";

function loadCachedEntries(): DiseaseReferenceEntry[] | null {
  try {
    const raw = localStorage.getItem(DISEASE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { entries?: DiseaseReferenceEntry[] };
    return Array.isArray(parsed.entries) ? parsed.entries : null;
  } catch {
    return null;
  }
}

function saveCachedEntries(entries: DiseaseReferenceEntry[]) {
  try {
    localStorage.setItem(
      DISEASE_CACHE_KEY,
      JSON.stringify({ entries, fetchedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function DiseaseReferenceScreen({
  profile,
  t,
  isOnline,
  firebaseUser,
  authReady,
  isAdmin,
}: DiseaseReferenceScreenProps) {
  const lang = profile.language;

  const [tab, setTab] = useState<RefTab>("browse");
  const [entries, setEntries] = useState<DiseaseReferenceEntry[]>(
    () => loadCachedEntries() ?? []
  );
  const [hasCloudDocs, setHasCloudDocs] = useState<boolean>(false);
  const [usingCache, setUsingCache] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [cropFilter, setCropFilter] = useState<"all" | DiseaseReferenceCropId>("all");

  // Admin Auth state
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>("");

  // Admin Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCropId, setFormCropId] = useState<DiseaseReferenceCropId>("wheat");
  const [formName, setFormName] = useState<string>("");
  const [formAliases, setFormAliases] = useState<string>("");
  const [formSymptoms, setFormSymptoms] = useState<string>("");
  const [formGuidance, setFormGuidance] = useState<string>("");
  const [formError, setFormError] = useState<string>("");
  const [formToast, setFormToast] = useState<string>("");
  const [adminActionError, setAdminActionError] = useState<string>("");
  const [savingForm, setSavingForm] = useState<boolean>(false);
  const [seedBusy, setSeedBusy] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const getCropLabel = useCallback(
    (cropId: DiseaseReferenceCropId) =>
      MAIN_CROPS.find((c) => c.id === cropId)?.names[lang] ?? cropId,
    [lang]
  );

  const fetchEntries = useCallback(async () => {
    setErrorMsg("");
    if (!isOnline) {
      const cached = loadCachedEntries();
      if (cached && cached.length > 0) {
        setEntries(cached);
        setUsingCache(true);
      } else {
        setEntries([]);
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const result = await fetchDiseaseEntriesFromFirestore();
      setEntries(result.entries);
      setHasCloudDocs(result.hasCloudDocs);
      setUsingCache(false);
      saveCachedEntries(result.entries);
    } catch (err) {
      const cached = loadCachedEntries();
      if (cached && cached.length > 0) {
        setEntries(cached);
        setUsingCache(true);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : t.diseaseRef.errorTitle
        );
      }
    } finally {
      setLoading(false);
    }
  }, [isOnline, t.diseaseRef.errorTitle]);

  useEffect(() => {
    void fetchEntries();
  }, [fetchEntries]);

  const filteredEntries = useMemo(() => {
    if (cropFilter === "all") return entries;
    return entries.filter((e) => e.cropId === cropFilter);
  }, [entries, cropFilter]);

  const resetForm = () => {
    setEditingId(null);
    setFormCropId("wheat");
    setFormName("");
    setFormAliases("");
    setFormSymptoms("");
    setFormGuidance("");
    setFormError("");
  };

  const startEditing = (entry: DiseaseReferenceEntry) => {
    setEditingId(entry.id);
    setFormCropId(entry.cropId);
    setFormName(entry.diseaseName);
    setFormAliases(entry.aliases);
    setFormSymptoms(entry.symptoms);
    setFormGuidance(entry.guidance);
    setFormError("");
    setFormToast("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleGoogleSignIn = async () => {
    setAuthError("");
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError(t.firebaseAuth.authPopupError);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthError("");
    setAuthBusy(true);
    try {
      await signOutFirebase();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSeedStarters = async () => {
    if (!firebaseUser || !isAdmin || !isOnline) return;
    setSeedBusy(true);
    setFormToast("");
    setAdminActionError("");
    try {
      await seedStarterDiseasesInFirestore(firebaseUser.uid);
      setFormToast(t.firebaseAuth.seededMsg);
      await fetchEntries();
    } catch (err) {
      setAdminActionError(
        err instanceof Error ? err.message : t.diseaseRef.errorTitle
      );
    } finally {
      setSeedBusy(false);
    }
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !isAdmin || !isOnline) return;
    setFormError("");
    setFormToast("");
    setAdminActionError("");

    const cleanName = formName.replace(/[<>]/g, "").trim();
    const cleanAliases = formAliases.replace(/[<>]/g, "").trim();
    const cleanSymptoms = formSymptoms.replace(/[<>]/g, "").trim();
    const cleanGuidance = formGuidance.replace(/[<>]/g, "").trim();

    if (cleanName.length < 3 || cleanSymptoms.length < 5 || cleanGuidance.length < 5) {
      setFormError(
        "Please enter a disease name (3+ chars), symptoms (5+ chars), and safe guidance (5+ chars)."
      );
      return;
    }

    setSavingForm(true);
    try {
      if (editingId && hasCloudDocs) {
        await updateDiseaseEntryInFirestore(
          editingId,
          {
            cropId: formCropId,
            diseaseName: cleanName,
            aliases: cleanAliases,
            symptoms: cleanSymptoms,
            guidance: cleanGuidance,
          },
          firebaseUser.uid
        );
      } else {
        await addDiseaseEntryInFirestore(
          {
            cropId: formCropId,
            diseaseName: cleanName,
            aliases: cleanAliases,
            symptoms: cleanSymptoms,
            guidance: cleanGuidance,
          },
          firebaseUser.uid
        );
      }
      resetForm();
      setFormToast(t.diseaseRef.savedToast);
      await fetchEntries();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save disease entry."
      );
    } finally {
      setSavingForm(false);
    }
  };

  const handleConfirmEntry = async (id: string) => {
    if (!firebaseUser || !isAdmin || !isOnline || !hasCloudDocs) return;
    setBusyId(id);
    setFormToast("");
    setAdminActionError("");
    try {
      await confirmDiseaseEntryInFirestore(id, firebaseUser.uid);
      setFormToast(t.diseaseRef.confirmedToast);
      await fetchEntries();
    } catch (err) {
      setAdminActionError(
        err instanceof Error ? err.message : t.diseaseRef.errorTitle
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!firebaseUser || !isAdmin || !isOnline || !hasCloudDocs) return;
    setBusyId(id);
    setFormToast("");
    setAdminActionError("");
    try {
      await deleteDiseaseEntryFromFirestore(id);
      if (editingId === id) {
        resetForm();
      }
      setFormToast(t.diseaseRef.deletedToast);
      await fetchEntries();
    } catch (err) {
      setAdminActionError(
        err instanceof Error ? err.message : t.diseaseRef.errorTitle
      );
    } finally {
      setBusyId(null);
    }
  };

  const needsReviewCount = useMemo(
    () => entries.filter((e) => e.status === "needs_review").length,
    [entries]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-5">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-[#1B5E3A]">
          <BookOpen className="w-6 h-6 shrink-0" aria-hidden="true" />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C15]">
            {t.diseaseRef.title}
          </h1>
        </div>
        <p className="text-sm sm:text-base text-[#425449]">
          {t.diseaseRef.subtitle}
        </p>
      </div>

      {/* Browse vs Admin Edit switcher */}
      <div className="grid grid-cols-2 gap-2 bg-[#E7ECE3] p-1.5 rounded-2xl max-w-md">
        <button
          type="button"
          onClick={() => setTab("browse")}
          className={`min-h-[46px] px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-colors ${
            tab === "browse"
              ? "bg-[#1B5E3A] text-white shadow-xs"
              : "text-[#2E4035] hover:bg-white/70"
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.diseaseRef.tabBrowse}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("admin")}
          className={`min-h-[46px] px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-colors ${
            tab === "admin"
              ? "bg-[#1B5E3A] text-white shadow-xs"
              : "text-[#2E4035] hover:bg-white/70"
          }`}
        >
          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {t.diseaseRef.tabAdmin}
            {needsReviewCount > 0 ? ` (${needsReviewCount})` : ""}
          </span>
        </button>
      </div>

      {/* Human Review Notice */}
      <div className="rounded-2xl bg-[#FEF7E6] border border-[#F3D79B] px-4 py-3 text-xs sm:text-sm text-[#78350F] flex items-start gap-2.5">
        <Clock className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
        <span className="leading-relaxed font-medium">{t.diseaseRef.reviewNotice}</span>
      </div>

      {/* Offline Banner */}
      {(!isOnline || usingCache) && entries.length > 0 && (
        <div
          role="status"
          className="rounded-2xl bg-[#FEF7E6] border border-[#F3D79B] px-4 py-3 text-xs sm:text-sm font-bold text-[#78350F] flex items-center gap-2"
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.diseaseRef.offlineBanner}</span>
        </div>
      )}

      {/* Crop Filter Buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCropFilter("all")}
          className={`min-h-[44px] px-4 rounded-xl border text-sm font-extrabold transition-colors ${
            cropFilter === "all"
              ? "bg-[#1B5E3A] border-[#1B5E3A] text-white"
              : "bg-white border-[#C7D1C0] text-[#111C15] hover:bg-[#F4F5F0]"
          }`}
        >
          {t.diseaseRef.allCropsFilter}
        </button>
        {REF_CROPS.map((cropId) => (
          <button
            key={cropId}
            type="button"
            onClick={() => setCropFilter(cropId)}
            className={`min-h-[44px] px-4 rounded-xl border text-sm font-extrabold transition-colors ${
              cropFilter === cropId
                ? "bg-[#1B5E3A] border-[#1B5E3A] text-white"
                : "bg-white border-[#C7D1C0] text-[#111C15] hover:bg-[#F4F5F0]"
            }`}
          >
            {getCropLabel(cropId)}
          </button>
        ))}
      </div>

      {/* BROWSE TAB */}
      {tab === "browse" && (
        <>
          {loading ? (
            <div className="space-y-3 animate-pulse" aria-busy="true" aria-label={t.diseaseRef.loadingList}>
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="kd-card rounded-3xl p-5 space-y-2.5">
                  <div className="flex justify-between">
                    <div className="h-5 w-48 rounded bg-[#E3EAE0]" />
                    <div className="h-4 w-20 rounded bg-[#E3EAE0]" />
                  </div>
                  <div className="h-3.5 w-full rounded bg-[#EDF2EA]" />
                  <div className="h-3.5 w-4/5 rounded bg-[#EDF2EA]" />
                </div>
              ))}
            </div>
          ) : !isOnline && entries.length === 0 ? (
            <div className="kd-card rounded-3xl p-8 text-center space-y-3">
              <WifiOff className="w-9 h-9 text-[#B45309] mx-auto" aria-hidden="true" />
              <p className="text-base font-bold text-[#111C15]">
                {t.diseaseRef.offlineEmpty}
              </p>
            </div>
          ) : errorMsg && entries.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#F3C6C6] p-8 text-center space-y-4">
              <AlertTriangle className="w-9 h-9 text-[#B91C1C] mx-auto" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-[#111C15]">
                  {t.diseaseRef.errorTitle}
                </h2>
                <p className="text-sm text-[#425449]">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={() => void fetchEntries()}
                className="min-h-[48px] px-6 rounded-2xl bg-[#1B5E3A] text-white font-extrabold inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>{t.diseaseRef.retryButton}</span>
              </button>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="kd-card rounded-3xl p-8 text-center text-sm text-[#425449]">
              {t.diseaseRef.emptyList}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredEntries.map((entry) => {
                const confirmed = entry.status === "confirmed";
                return (
                  <article
                    key={entry.id}
                    className="kd-card rounded-3xl p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
                        <span className="text-[#1B5E3A]">
                          {getCropLabel(entry.cropId)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 ${
                            confirmed ? "text-[#1B5E3A]" : "text-[#B45309]"
                          }`}
                        >
                          {confirmed ? (
                            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Clock className="w-4 h-4" aria-hidden="true" />
                          )}
                          {confirmed
                            ? t.diseaseRef.statusConfirmed
                            : t.diseaseRef.statusNeedsReview}
                        </span>
                      </div>

                      <h2 className="text-lg font-extrabold text-[#111C15] leading-snug">
                        {entry.diseaseName}
                      </h2>

                      <div className="pt-2.5 border-t border-[#EAEFEA] space-y-2 text-sm text-[#2E4035]">
                        <div>
                          <span className="font-extrabold text-[#111C15]">
                            {t.diseaseRef.symptomsLabel}:{" "}
                          </span>
                          <span>{entry.symptoms}</span>
                        </div>
                        <div>
                          <span className="font-extrabold text-[#111C15]">
                            {t.diseaseRef.guidanceLabel}:{" "}
                          </span>
                          <span>{entry.guidance}</span>
                        </div>
                      </div>
                    </div>

                    {entry.aliases && (
                      <div className="pt-2.5 border-t border-[#EAEFEA] text-xs text-[#5B6D62]">
                        <span className="font-bold">{t.diseaseRef.aliasesLabel}: </span>
                        <span>{entry.aliases}</span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ADMIN TAB */}
      {tab === "admin" && (
        <section className="space-y-5">
          {!authReady ? (
            <div className="kd-card rounded-3xl p-6 text-sm font-bold text-[#425449]">
              {t.diseaseRef.loadingList}
            </div>
          ) : !firebaseUser ? (
            <div className="kd-card rounded-3xl p-5 sm:p-6 space-y-4 max-w-lg">
              <div className="space-y-1">
                <h2 className="text-xl font-extrabold text-[#111C15]">
                  {t.firebaseAuth.adminSignInTitle}
                </h2>
                <p className="text-sm text-[#425449]">
                  {t.firebaseAuth.adminSignInSubtitle}
                </p>
              </div>

              {authError && (
                <div className="rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] px-4 py-3 text-sm font-bold text-[#991B1B]">
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={authBusy || !isOnline}
                onClick={() => void handleGoogleSignIn()}
                className="w-full min-h-[50px] px-5 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-50 text-white font-extrabold text-base flex items-center justify-center gap-2"
              >
                <LogIn className="w-5 h-5" aria-hidden="true" />
                <span>{t.firebaseAuth.signInGoogleBtn}</span>
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="rounded-3xl bg-white border border-[#FECACA] p-6 max-w-lg space-y-4">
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
                className="min-h-[44px] px-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-sm font-bold text-[#111C15] inline-flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>{t.firebaseAuth.signOutBtn}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Admin Header Bar */}
              <div className="kd-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#111C15]">
                    {t.diseaseRef.adminTitle}
                  </h2>
                  <p className="text-sm text-[#425449]">{t.diseaseRef.adminSubtitle}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!hasCloudDocs && (
                    <button
                      type="button"
                      disabled={seedBusy || !isOnline}
                      onClick={() => void handleSeedStarters()}
                      className="min-h-[44px] px-4 rounded-xl border border-[#1B5E3A] bg-[#EDF5F0] text-[#1B5E3A] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <CloudUpload className="w-4 h-4" aria-hidden="true" />
                      <span>{t.firebaseAuth.seedStarterDiseasesBtn}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleGoogleSignOut()}
                    className="min-h-[44px] px-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-sm font-bold text-[#111C15] inline-flex items-center gap-1.5"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>{t.firebaseAuth.signOutBtn}</span>
                  </button>
                </div>
              </div>

              {!isOnline && (
                <div className="rounded-2xl bg-[#FEF7E6] border border-[#F3D79B] px-4 py-3 text-sm font-bold text-[#78350F]">
                  {t.diseaseRef.offlineAdminDisabled}
                </div>
              )}

              {formToast && (
                <div className="rounded-2xl bg-[#E4EFE8] border border-[#A7D3B7] px-4 py-3 text-sm font-extrabold text-[#14482C]">
                  {formToast}
                </div>
              )}
              {adminActionError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] px-4 py-3 text-sm font-bold text-[#991B1B]"
                >
                  {adminActionError}
                </div>
              )}

              {/* Add / Edit Form */}
              <form
                onSubmit={handleSaveEntry}
                className="kd-card rounded-3xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base sm:text-lg font-extrabold text-[#111C15] flex items-center gap-2">
                    {editingId ? (
                      <Edit3 className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
                    ) : (
                      <Plus className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
                    )}
                    <span>
                      {editingId
                        ? t.diseaseRef.editFormTitle
                        : t.diseaseRef.addFormTitle}
                    </span>
                  </h3>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="min-h-[38px] px-3 rounded-xl border border-[#C7D1C0] text-xs font-extrabold text-[#425449] inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.diseaseRef.cancelEditBtn}</span>
                    </button>
                  )}
                </div>

                {formError && (
                  <div className="rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] px-4 py-3 text-sm font-bold text-[#991B1B]">
                    {formError}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="ref-crop-select"
                      className="block text-sm font-extrabold text-[#111C15]"
                    >
                      {t.diseaseRef.cropFieldLabel}
                    </label>
                    <select
                      id="ref-crop-select"
                      value={formCropId}
                      onChange={(e) =>
                        setFormCropId(e.target.value as DiseaseReferenceCropId)
                      }
                      className="w-full min-h-[48px] px-3.5 rounded-2xl border border-[#C7D1C0] bg-white text-base font-bold text-[#111C15]"
                    >
                      {REF_CROPS.map((c) => (
                        <option key={c} value={c}>
                          {getCropLabel(c)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="ref-name-input"
                      className="block text-sm font-extrabold text-[#111C15]"
                    >
                      {t.diseaseRef.nameFieldLabel}
                    </label>
                    <input
                      id="ref-name-input"
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder={t.diseaseRef.namePlaceholder}
                      className="w-full min-h-[48px] px-3.5 rounded-2xl border border-[#C7D1C0] bg-white text-base text-[#111C15]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="ref-aliases-input"
                    className="block text-sm font-extrabold text-[#111C15]"
                  >
                    {t.diseaseRef.aliasesFieldLabel}
                  </label>
                  <input
                    id="ref-aliases-input"
                    type="text"
                    value={formAliases}
                    onChange={(e) => setFormAliases(e.target.value)}
                    placeholder={t.diseaseRef.aliasesPlaceholder}
                    className="w-full min-h-[46px] px-3.5 rounded-2xl border border-[#C7D1C0] bg-white text-sm sm:text-base text-[#111C15]"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="ref-symptoms-input"
                      className="block text-sm font-extrabold text-[#111C15]"
                    >
                      {t.diseaseRef.symptomsFieldLabel}
                    </label>
                    <textarea
                      id="ref-symptoms-input"
                      rows={3}
                      value={formSymptoms}
                      onChange={(e) => setFormSymptoms(e.target.value)}
                      placeholder={t.diseaseRef.symptomsPlaceholder}
                      className="w-full p-3.5 rounded-2xl border border-[#C7D1C0] bg-white text-sm sm:text-base text-[#111C15]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="ref-guidance-input"
                      className="block text-sm font-extrabold text-[#111C15]"
                    >
                      {t.diseaseRef.guidanceFieldLabel}
                    </label>
                    <textarea
                      id="ref-guidance-input"
                      rows={3}
                      value={formGuidance}
                      onChange={(e) => setFormGuidance(e.target.value)}
                      placeholder={t.diseaseRef.guidancePlaceholder}
                      className="w-full p-3.5 rounded-2xl border border-[#C7D1C0] bg-white text-sm sm:text-base text-[#111C15]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingForm || !isOnline}
                  className="min-h-[50px] px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-50 text-white font-extrabold text-base"
                >
                  {editingId
                    ? t.diseaseRef.updateEntryBtn
                    : t.diseaseRef.saveEntryBtn}
                </button>
              </form>

              {/* Editable Entries List */}
              <div className="space-y-3">
                {filteredEntries.map((entry) => {
                  const confirmed = entry.status === "confirmed";
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-3xl border p-4 sm:p-5 flex flex-col gap-3 ${
                        confirmed
                          ? "bg-white border-[#DCE2D7]"
                          : "bg-[#FFFBEB] border-[#F3D79B]"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 text-xs font-extrabold">
                            <span className="text-[#1B5E3A]">
                              {getCropLabel(entry.cropId)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center gap-1 ${
                                confirmed ? "text-[#1B5E3A]" : "text-[#B45309]"
                              }`}
                            >
                              {confirmed ? (
                                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              {confirmed
                                ? t.diseaseRef.statusConfirmed
                                : t.diseaseRef.statusNeedsReview}
                            </span>
                          </div>
                          <h4 className="text-base sm:text-lg font-extrabold text-[#111C15]">
                            {entry.diseaseName}
                          </h4>
                        </div>

                        {hasCloudDocs && (
                          <div className="flex flex-wrap items-center gap-2">
                            {!confirmed && (
                              <button
                                type="button"
                                disabled={busyId === entry.id || !isOnline}
                                onClick={() => void handleConfirmEntry(entry.id)}
                                className="min-h-[42px] px-3.5 rounded-xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                <span>{t.diseaseRef.confirmEntryBtn}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === entry.id || !isOnline}
                              onClick={() => startEditing(entry)}
                              className="min-h-[42px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white hover:bg-[#F4F5F0] disabled:opacity-50 text-[#111C15] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5"
                            >
                              <Edit3 className="w-4 h-4" aria-hidden="true" />
                              <span>{t.diseaseRef.editEntryBtn}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === entry.id || !isOnline}
                              onClick={() => void handleDeleteEntry(entry.id)}
                              className="min-h-[42px] px-3 rounded-xl border border-[#FCA5A5] bg-white hover:bg-[#FEF2F2] disabled:opacity-50 text-[#B91C1C] text-xs sm:text-sm font-extrabold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                              <span>{t.diseaseRef.deleteEntryBtn}</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-[#2E4035]">
                        <strong>{t.diseaseRef.symptomsLabel}:</strong>{" "}
                        {entry.symptoms}
                      </p>
                      <p className="text-xs sm:text-sm text-[#2E4035]">
                        <strong>{t.diseaseRef.guidanceLabel}:</strong>{" "}
                        {entry.guidance}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
