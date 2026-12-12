import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Cloud,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
  Sprout,
  Trash2,
} from "lucide-react";
import type { User } from "firebase/auth";
import { signInWithGoogle, signOutFirebase } from "../firebase";
import {
  MAIN_CROPS,
  PAKISTAN_DISTRICTS,
  PAKISTAN_MANDIS,
  PROVINCE_NAMES,
  PROVINCE_ORDER,
} from "../data/pakistanData";
import type { FarmerProfile, Language } from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";

interface FarmProfileScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  isOnline: boolean;
  firebaseUser: User | null;
  isAdmin: boolean;
  savedScanCount: number;
  onSaveProfile: (updated: FarmerProfile) => void;
  onClearHistory: () => void;
  onOpenDiseaseRef?: () => void;
}

export function FarmProfileScreen({
  profile,
  t,
  isOnline,
  firebaseUser,
  isAdmin,
  savedScanCount,
  onSaveProfile,
  onClearHistory,
  onOpenDiseaseRef,
}: FarmProfileScreenProps) {
  const [districtId, setDistrictId] = useState(profile.districtId);
  const [customDistrict, setCustomDistrict] = useState(profile.customDistrict || "");
  const [crops, setCrops] = useState<string[]>(profile.crops);
  const [areaAcres, setAreaAcres] = useState(() =>
    profile.cultivatedAreaAcres ? String(profile.cultivatedAreaAcres) : ""
  );
  const [primarySowingDate, setPrimarySowingDate] = useState(
    profile.primarySowingDate || ""
  );
  const [savedToast, setSavedToast] = useState(false);
  const [clearedToast, setClearedToast] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const dirtyRef = useRef(false);

  const lang = profile.language;

  useEffect(() => {
    if (dirtyRef.current) return;
    setDistrictId(profile.districtId);
    setCustomDistrict(profile.customDistrict || "");
    setCrops(profile.crops);
    setAreaAcres(profile.cultivatedAreaAcres ? String(profile.cultivatedAreaAcres) : "");
    setPrimarySowingDate(profile.primarySowingDate || "");
  }, [
    profile.districtId,
    profile.customDistrict,
    profile.crops,
    profile.cultivatedAreaAcres,
    profile.primarySowingDate,
  ]);

  const districtLabel = (() => {
    if (customDistrict.trim()) return customDistrict.trim();
    const match = PAKISTAN_DISTRICTS.find((d) => d.id === districtId);
    return match ? match.names[lang] : "";
  })();

  const toggleCrop = (id: string) => {
    dirtyRef.current = true;
    setSavedToast(false);
    setCrops((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleSave = () => {
    dirtyRef.current = false;
    const parsedArea = Number(areaAcres);
    const validArea =
      Number.isFinite(parsedArea) && parsedArea >= 0.1 && parsedArea <= 1000
        ? Number(parsedArea.toFixed(2))
        : undefined;

    onSaveProfile({
      ...profile,
      districtId: customDistrict.trim() ? "custom" : districtId,
      customDistrict: customDistrict.trim(),
      crops: crops.length > 0 ? crops : profile.crops,
      cultivatedAreaAcres: validArea,
      primarySowingDate: /^\d{4}-\d{2}-\d{2}$/.test(primarySowingDate)
        ? primarySowingDate
        : undefined,
      onboardingDone: true,
    });
    setSavedToast(true);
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

  const languageButtons: Array<{ code: Language; label: string }> = [
    { code: "en", label: "English" },
    { code: "ur", label: "اردو" },
    { code: "ps", label: "پښتو" },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-6">
      {/* Farmer Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C15]">
          {t.farm.title}
        </h1>
        <p className="text-sm sm:text-base text-[#425449]">{t.farm.subtitle}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs sm:text-sm text-[#2E4035]">
          <MapPin className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
          <span className="font-bold text-[#111C15]">{districtLabel}</span>
          <span aria-hidden="true">·</span>
          <Sprout className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
          <span className="tabular-nums font-semibold">{crops.length}</span>
        </div>
      </div>

      {/* Firebase Cloud Sync & Google Account */}
      <div className="kd-card rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#E4EFE8] text-[#1B5E3A] flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
                {t.firebaseAuth.accountTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#425449]">
                {firebaseUser
                  ? t.firebaseAuth.cloudSyncedMsg
                  : t.firebaseAuth.accountSubtitle}
              </p>
            </div>
          </div>

          {firebaseUser ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignOut()}
              className="min-h-[44px] px-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] hover:bg-[#E7ECE3] text-sm font-extrabold text-[#111C15] inline-flex items-center gap-2 disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{t.firebaseAuth.signOutBtn}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy || !isOnline}
              onClick={() => void handleGoogleSignIn()}
              className="min-h-[46px] px-5 rounded-xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{t.firebaseAuth.signInGoogleBtn}</span>
            </button>
          )}
        </div>

        {firebaseUser && (
          <div className="pt-3 border-t border-[#EAEFEA] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="text-[#2E4035]">
              {t.firebaseAuth.signedInAs}:{" "}
              <strong className="text-[#111C15]">
                {firebaseUser.email || firebaseUser.displayName}
              </strong>
            </span>
            {isAdmin && (
              <span className="inline-flex items-center gap-1 font-extrabold text-[#1B5E3A]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{t.firebaseAuth.adminBadge}</span>
              </span>
            )}
          </div>
        )}

        {authError && (
          <p
            role="alert"
            className="text-xs sm:text-sm font-bold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-3"
          >
            {authError}
          </p>
        )}
      </div>

      {/* Main Profile Settings Card */}
      <div className="kd-card rounded-3xl p-5 sm:p-6 space-y-6">
        {/* Language */}
        <div className="space-y-2.5">
          <h2 className="text-base font-extrabold text-[#111C15]">
            {t.farm.languageSection}
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            {languageButtons.map((btn) => {
              const active = lang === btn.code;
              return (
                <button
                  key={btn.code}
                  type="button"
                  onClick={() =>
                    onSaveProfile({
                      ...profile,
                      language: btn.code,
                    })
                  }
                  className={`min-h-[48px] px-3 rounded-xl border-2 font-extrabold text-sm sm:text-base transition-colors ${
                    active
                      ? "border-[#1B5E3A] bg-[#EDF5F0] text-[#1B5E3A]"
                      : "border-[#DCE2D7] bg-white text-[#111C15] hover:bg-[#F7F8F5]"
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* District */}
        <div className="pt-4 border-t border-[#EAEFEA] space-y-2.5">
          <label
            htmlFor="farm-district-select"
            className="block text-base font-extrabold text-[#111C15]"
          >
            {t.farm.districtSection}
          </label>
          <select
            id="farm-district-select"
            value={customDistrict.trim() ? "custom" : districtId}
            onChange={(e) => {
              dirtyRef.current = true;
              setDistrictId(e.target.value);
              if (e.target.value !== "custom") {
                setCustomDistrict("");
              }
              setSavedToast(false);
            }}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold text-[#111C15]"
          >
            {PROVINCE_ORDER.map((prov) => (
              <optgroup key={prov} label={PROVINCE_NAMES[prov][lang]}>
                {PAKISTAN_DISTRICTS.filter((d) => d.province === prov).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.names[lang]}
                  </option>
                ))}
              </optgroup>
            ))}
            <option value="custom">{t.onboarding.customDistrictLabel}</option>
          </select>

          <input
            type="text"
            list="farm-district-suggestions"
            value={customDistrict}
            onChange={(e) => {
              dirtyRef.current = true;
              setCustomDistrict(e.target.value);
              setSavedToast(false);
            }}
            placeholder={t.onboarding.customDistrictPlaceholder}
            className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-white text-base text-[#111C15] placeholder:text-[#5B6D62]"
          />
          <datalist id="farm-district-suggestions">
            {PAKISTAN_MANDIS.map((m) => (
              <option key={m.id} value={m.names[lang]} />
            ))}
          </datalist>
        </div>

        {/* Main Crops */}
        <div className="pt-4 border-t border-[#EAEFEA] space-y-2.5">
          <h2 className="text-base font-extrabold text-[#111C15]">
            {t.farm.cropsSection}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {MAIN_CROPS.map((crop) => {
              const selected = crops.includes(crop.id);
              return (
                <button
                  key={crop.id}
                  type="button"
                  onClick={() => toggleCrop(crop.id)}
                  aria-pressed={selected}
                  className={`min-h-[48px] px-3.5 py-2 rounded-xl border-2 flex items-center justify-between gap-2 text-start font-bold transition-colors ${
                    selected
                      ? "border-[#1B5E3A] bg-[#EDF5F0] text-[#111C15]"
                      : "border-[#DCE2D7] bg-white text-[#111C15] hover:bg-[#F7F8F5]"
                  }`}
                >
                  <span>{crop.names[lang]}</span>
                  {selected && (
                    <Check className="w-4 h-4 text-[#1B5E3A] shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cultivated Area & Sowing Date */}
        <div className="pt-4 border-t border-[#EAEFEA] grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="farm-area-acres"
              className="block text-base font-extrabold text-[#111C15]"
            >
              {t.farm.areaSection}
            </label>
            <input
              id="farm-area-acres"
              type="number"
              min="0.25"
              step="0.25"
              max="1000"
              value={areaAcres}
              onChange={(e) => {
                dirtyRef.current = true;
                setAreaAcres(e.target.value);
                setSavedToast(false);
              }}
              placeholder={t.farm.areaPlaceholder}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-white text-base font-bold text-[#111C15] tabular-nums"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="farm-sowing-date"
              className="block text-base font-extrabold text-[#111C15]"
            >
              {t.farm.sowingDateSection}
            </label>
            <input
              id="farm-sowing-date"
              type="date"
              value={primarySowingDate}
              onChange={(e) => {
                dirtyRef.current = true;
                setPrimarySowingDate(e.target.value);
                setSavedToast(false);
              }}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-white text-base font-bold text-[#111C15] tabular-nums"
            />
          </div>
        </div>

        {savedToast && (
          <p className="px-4 py-3 rounded-xl bg-[#EDF5F0] border border-[#BBD8C5] text-[#1B5E3A] text-sm font-extrabold">
            {t.farm.savedMessage}
          </p>
        )}

        <button
          type="button"
          onClick={handleSave}
          className="min-h-[52px] w-full px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-base transition-colors"
        >
          {t.farm.saveButton}
        </button>
      </div>

      {/* Saved Checks & Disease Reference */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="kd-card rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-base font-extrabold text-[#111C15]">
                {t.farm.clearHistoryTitle}
              </div>
              <div className="text-sm text-[#425449] tabular-nums">
                {savedScanCount}
              </div>
            </div>
            <button
              type="button"
              disabled={savedScanCount === 0}
              onClick={() => {
                onClearHistory();
                setClearedToast(true);
              }}
              className="min-h-[44px] px-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] font-bold text-sm flex items-center gap-2 disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>{t.farm.clearHistoryButton}</span>
            </button>
          </div>
          {clearedToast && (
            <p className="text-sm font-bold text-[#425449]">{t.farm.clearedMessage}</p>
          )}
        </div>

        {onOpenDiseaseRef && (
          <div className="kd-card rounded-3xl p-5 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-base font-extrabold text-[#111C15]">
                {t.farm.diseaseRefTitle}
              </div>
              <div className="text-sm text-[#425449]">
                {t.farm.diseaseRefSubtitle}
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenDiseaseRef}
              className="min-h-[46px] px-4 rounded-xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-sm flex items-center gap-2 shrink-0"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>{t.farm.diseaseRefButton}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
