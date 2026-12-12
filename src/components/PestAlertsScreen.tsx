import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Crosshair,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Trash2,
  Upload,
  WifiOff,
} from "lucide-react";
import type { User } from "firebase/auth";
import { signInWithGoogle, signOutFirebase } from "../firebase";
import {
  addPestAlertToFirestore,
  approvePestAlertInFirestore,
  deletePestAlertFromFirestore,
  fetchPestAlertsFromFirestore,
} from "../services/firestoreData";
import {
  MAIN_CROPS,
  PAKISTAN_DISTRICTS,
  PROVINCE_NAMES,
  PROVINCE_ORDER,
} from "../data/pakistanData";
import type { FarmerProfile, PestAlertReport } from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";
import { prepareImageFile } from "../utils/imageUtils";

interface PestAlertsScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  isOnline: boolean;
  firebaseUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
}

type PestTab = "map" | "report" | "admin";

const PEST_CACHE_KEY = "kisan_dost_pests_last_v1";
const PEST_HEADER_IMG = "/src/assets/images/pest_field_scouting_1796988181873.jpg";

function loadCachedPests(): { reports: PestAlertReport[]; fetchedAt: number } | null {
  try {
    const raw = localStorage.getItem(PEST_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { reports?: PestAlertReport[]; fetchedAt?: number };
    if (!Array.isArray(parsed.reports)) return null;
    return {
      reports: parsed.reports,
      fetchedAt: Number(parsed.fetchedAt || Date.now()),
    };
  } catch {
    return null;
  }
}

function saveCachedPests(reports: PestAlertReport[], fetchedAt: number) {
  try {
    localStorage.setItem(PEST_CACHE_KEY, JSON.stringify({ reports, fetchedAt }));
  } catch {
    // Ignore storage quota errors
  }
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(r * c);
}

function buildMarkerIcon(verified: boolean): L.DivIcon {
  const fill = verified ? "#1B5E3A" : "#B45309";
  const ring = verified ? "#DCFCE7" : "#FEF3C7";
  const svg = `<svg width="30" height="38" viewBox="0 0 30 38" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M15 1C7.82 1 2 6.82 2 14C2 23.75 15 37 15 37C15 37 28 23.75 28 14C28 6.82 22.18 1 15 1Z" fill="${fill}" stroke="#FFFFFF" stroke-width="2.5"/>
    <circle cx="15" cy="14" r="5.5" fill="${ring}"/>
  </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [30, 38],
    iconAnchor: [15, 38],
    popupAnchor: [0, -34],
  });
}

function formatReportDate(ts: number, lang: FarmerProfile["language"]): string {
  try {
    const locale = lang === "ur" ? "ur-PK" : lang === "ps" ? "ps-AF" : "en-PK";
    return new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

export function PestAlertsScreen({
  profile,
  t,
  isOnline,
  firebaseUser,
  authReady,
  isAdmin,
}: PestAlertsScreenProps) {
  const lang = profile.language;

  const farmerDistrict = useMemo(() => {
    const byId = PAKISTAN_DISTRICTS.find((d) => d.id === profile.districtId);
    if (byId) return byId;
    const customQ = profile.customDistrict?.trim().toLowerCase();
    if (customQ) {
      const byName = PAKISTAN_DISTRICTS.find(
        (d) =>
          d.names.en.toLowerCase() === customQ ||
          d.names.ur === profile.customDistrict?.trim() ||
          d.names.ps === profile.customDistrict?.trim()
      );
      if (byName) return byName;
    }
    return PAKISTAN_DISTRICTS[0];
  }, [profile.customDistrict, profile.districtId]);

  const [activeTab, setActiveTab] = useState<PestTab>("map");
  const [reports, setReports] = useState<PestAlertReport[]>(
    () => loadCachedPests()?.reports ?? []
  );
  const [hasCloudDocs, setHasCloudDocs] = useState<boolean>(false);
  const [usingCache, setUsingCache] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [headerImgFailed, setHeaderImgFailed] = useState<boolean>(false);
  const [failedPhotoIds, setFailedPhotoIds] = useState<Record<string, boolean>>({});

  // Filters on map & list
  const [filterCrop, setFilterCrop] = useState<string>("all");
  const [nearMeOnly, setNearMeOnly] = useState<boolean>(false);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  // Report submission form state
  const [formCropId, setFormCropId] = useState<string>(
    profile.crops[0] || "wheat"
  );
  const [formDistrictId, setFormDistrictId] = useState<string>(
    farmerDistrict.id
  );
  const [formDescription, setFormDescription] = useState<string>("");
  const [formPhotoDataUrl, setFormPhotoDataUrl] = useState<string>("");
  const [formGpsCoords, setFormGpsCoords] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<string>("");
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string>("");
  const [gpsBusy, setGpsBusy] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>("");
  const [formSuccess, setFormSuccess] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const userEditedCropRef = useRef(false);
  const userEditedDistrictRef = useRef(false);

  useEffect(() => {
    if (!userEditedCropRef.current && profile.crops[0]) {
      setFormCropId(profile.crops[0]);
    }
  }, [profile.crops]);

  useEffect(() => {
    if (!userEditedDistrictRef.current) {
      setFormDistrictId(farmerDistrict.id);
    }
  }, [farmerDistrict.id]);

  // Auth & Admin state
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>("");
  const [adminToast, setAdminToast] = useState<string>("");
  const [adminError, setAdminError] = useState<string>("");
  const [adminBusyId, setAdminBusyId] = useState<string | null>(null);

  // Refs for file inputs & Leaflet map
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerByIdRef = useRef<Map<string, L.Marker>>(new Map());

  const getCropLabel = useCallback(
    (cropId: string) =>
      MAIN_CROPS.find((c) => c.id === cropId)?.names[lang] ?? cropId,
    [lang]
  );

  const getDistrictLabel = useCallback(
    (districtId: string, fallbackName: string) =>
      PAKISTAN_DISTRICTS.find((d) => d.id === districtId)?.names[lang] ??
      fallbackName,
    [lang]
  );

  const fetchReports = useCallback(async () => {
    setErrorMsg("");
    if (!isOnline) {
      const cached = loadCachedPests();
      if (cached && cached.reports.length > 0) {
        setReports(cached.reports);
        setUsingCache(true);
      } else {
        setReports([]);
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const result = await fetchPestAlertsFromFirestore();
      setReports(result.reports);
      setHasCloudDocs(result.hasCloudDocs);
      setUsingCache(false);
      saveCachedPests(result.reports, Date.now());
    } catch (err) {
      const cached = loadCachedPests();
      if (cached && cached.reports.length > 0) {
        setReports(cached.reports);
        setUsingCache(true);
      } else {
        setErrorMsg(err instanceof Error ? err.message : t.pest.errorTitle);
      }
    } finally {
      setLoading(false);
    }
  }, [isOnline, t.pest.errorTitle]);

  useEffect(() => {
    void fetchReports();
  }, [fetchReports]);

  const reportsWithDistance = useMemo(() => {
    return reports.map((r) => ({
      ...r,
      distKm: distanceKm(
        farmerDistrict.lat,
        farmerDistrict.lon,
        r.approxLat,
        r.approxLon
      ),
    }));
  }, [reports, farmerDistrict]);

  const nearbyAlerts = useMemo(() => {
    return reportsWithDistance
      .filter((r) => r.distKm <= 90)
      .sort((a, b) => a.distKm - b.distKm);
  }, [reportsWithDistance]);

  const filteredReports = useMemo(() => {
    return reportsWithDistance.filter((r) => {
      if (filterCrop !== "all" && r.cropId !== filterCrop) return false;
      if (nearMeOnly && r.distKm > 90) return false;
      return true;
    });
  }, [reportsWithDistance, filterCrop, nearMeOnly]);

  // Initialize Leaflet map
  useEffect(() => {
    if (activeTab !== "map" || loading || !mapContainerRef.current) {
      return;
    }

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      markerByIdRef.current.clear();
    }

    const map = L.map(mapContainerRef.current, {
      center: [farmerDistrict.lat, farmerDistrict.lon],
      zoom: 6,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 16,
      minZoom: 4,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      markerByIdRef.current.clear();
    };
  }, [activeTab, loading, farmerDistrict.lat, farmerDistrict.lon]);

  // Render markers and approximate 5 km zones
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markerByIdRef.current.clear();

    L.circleMarker([farmerDistrict.lat, farmerDistrict.lon], {
      radius: 7,
      color: "#1B5E3A",
      weight: 2,
      fillColor: "#1B5E3A",
      fillOpacity: 0.25,
    })
      .bindTooltip(farmerDistrict.names[lang])
      .addTo(layerGroup);

    for (const report of filteredReports) {
      const verified = report.status === "verified";
      const circleColor = verified ? "#1B5E3A" : "#B45309";

      L.circle([report.approxLat, report.approxLon], {
        radius: 5000,
        color: circleColor,
        weight: 1.5,
        fillColor: circleColor,
        fillOpacity: 0.16,
      }).addTo(layerGroup);

      const marker = L.marker([report.approxLat, report.approxLon], {
        icon: buildMarkerIcon(verified),
      });

      const popupEl = document.createElement("div");
      popupEl.dir = lang === "ur" || lang === "ps" ? "rtl" : "ltr";
      popupEl.style.maxWidth = "220px";
      popupEl.style.fontFamily = "inherit";

      if (report.photoDataUrl) {
        const img = document.createElement("img");
        img.src = report.photoDataUrl;
        img.alt = getCropLabel(report.cropId);
        img.referrerPolicy = "no-referrer";
        img.onerror = () => {
          img.style.display = "none";
        };
        img.style.width = "100%";
        img.style.height = "96px";
        img.style.objectFit = "cover";
        img.style.borderRadius = "8px";
        img.style.marginBottom = "6px";
        popupEl.appendChild(img);
      }

      const titleEl = document.createElement("div");
      titleEl.style.fontWeight = "700";
      titleEl.style.fontSize = "13px";
      titleEl.style.color = "#111C15";
      titleEl.textContent = `${getCropLabel(report.cropId)} · ${getDistrictLabel(
        report.districtId,
        report.districtName
      )}`;
      popupEl.appendChild(titleEl);

      const statusEl = document.createElement("div");
      statusEl.style.fontSize = "11px";
      statusEl.style.fontWeight = "700";
      statusEl.style.marginTop = "2px";
      statusEl.style.color = verified ? "#1B5E3A" : "#B45309";
      statusEl.textContent = `${
        verified ? t.pest.statusVerified : t.pest.statusUnverified
      } · ${t.pest.approxAreaLabel}`;
      popupEl.appendChild(statusEl);

      const descEl = document.createElement("p");
      descEl.style.fontSize = "12px";
      descEl.style.color = "#2E4035";
      descEl.style.margin = "6px 0 0 0";
      descEl.style.lineHeight = "1.35";
      descEl.textContent = report.description;
      popupEl.appendChild(descEl);

      marker.bindPopup(popupEl);
      marker.on("click", () => {
        setSelectedReportId(report.id);
      });
      marker.addTo(layerGroup);
      markerByIdRef.current.set(report.id, marker);
    }
  }, [
    filteredReports,
    farmerDistrict,
    lang,
    getCropLabel,
    getDistrictLabel,
    t.pest.statusVerified,
    t.pest.statusUnverified,
    t.pest.approxAreaLabel,
  ]);

  const handleFocusReport = (report: PestAlertReport) => {
    setSelectedReportId(report.id);
    const map = mapInstanceRef.current;
    const marker = markerByIdRef.current.get(report.id);
    if (map) {
      map.setView([report.approxLat, report.approxLon], 9, { animate: true });
      mapContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (marker) {
      marker.openPopup();
    }
  };

  const handleCenterDistrict = () => {
    mapInstanceRef.current?.setView(
      [farmerDistrict.lat, farmerDistrict.lon],
      8,
      { animate: true }
    );
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFormError("");
    try {
      let prepared = await prepareImageFile(file, 720, 0.72);
      if (prepared.dataUrl.length > 430000) {
        prepared = await prepareImageFile(file, 520, 0.6);
      }
      if (prepared.dataUrl.length > 445000) {
        setFormError(t.firebaseAuth.photoTooLargeError);
        return;
      }
      setFormPhotoDataUrl(prepared.dataUrl);
    } catch {
      setFormError(t.pest.photoRequiredError);
    }
  };

  const handleGetApproximateGps = () => {
    setGpsStatusMsg("");
    setGpsErrorMsg("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsErrorMsg(t.pest.gpsDeniedMsg);
      return;
    }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const roundedLat = Math.round(pos.coords.latitude * 20) / 20;
        const roundedLon = Math.round(pos.coords.longitude * 20) / 20;
        setFormGpsCoords({ lat: roundedLat, lon: roundedLon });
        setGpsStatusMsg(t.pest.gpsSetMsg);
        setGpsBusy(false);
      },
      () => {
        setGpsErrorMsg(t.pest.gpsDeniedMsg);
        setGpsBusy(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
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

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!isOnline) {
      setFormError(t.pest.offlineSubmitDisabled);
      return;
    }
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setFormError(t.firebaseAuth.pestSignInBody);
      return;
    }
    if (!formPhotoDataUrl) {
      setFormError(t.pest.photoRequiredError);
      return;
    }
    if (formPhotoDataUrl.length > 445000) {
      setFormError(t.firebaseAuth.photoTooLargeError);
      return;
    }
    const cleanDesc = formDescription.replace(/[<>]/g, "").trim();
    if (cleanDesc.length < 5) {
      setFormError(t.pest.descriptionRequiredError);
      return;
    }

    setSubmitting(true);
    try {
      const created = await addPestAlertToFirestore(
        {
          cropId: formCropId,
          districtId: formDistrictId,
          description: cleanDesc,
          photoDataUrl: formPhotoDataUrl,
          lat: formGpsCoords?.lat,
          lon: formGpsCoords?.lon,
        },
        firebaseUser.uid
      );

      setReports((prev) => {
        const base = hasCloudDocs ? prev : [];
        const next = [created, ...base];
        saveCachedPests(next, Date.now());
        return next;
      });
      setHasCloudDocs(true);
      setFormDescription("");
      setFormPhotoDataUrl("");
      setFormGpsCoords(null);
      setGpsStatusMsg("");
      setGpsErrorMsg("");
      setFormSuccess(t.pest.submitSuccess);
      setSelectedReportId(created.id);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.pest.errorTitle);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveReport = async (id: string) => {
    if (!firebaseUser || !isAdmin || !isOnline || !hasCloudDocs) return;
    setAdminBusyId(id);
    setAdminToast("");
    setAdminError("");
    try {
      await approvePestAlertInFirestore(id);
      setReports((prev) => {
        const next = prev.map((r) =>
          r.id === id ? { ...r, status: "verified" as const } : r
        );
        saveCachedPests(next, Date.now());
        return next;
      });
      setAdminToast(t.pest.approvedToast);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : t.pest.errorTitle);
    } finally {
      setAdminBusyId(null);
    }
  };

  const handleDeleteReport = async (id: string) => {
    if (!firebaseUser || !isAdmin || !isOnline || !hasCloudDocs) return;
    setAdminBusyId(id);
    setAdminToast("");
    setAdminError("");
    try {
      await deletePestAlertFromFirestore(id);
      await fetchReports();
      setAdminToast(t.pest.deletedToast);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : t.pest.errorTitle);
    } finally {
      setAdminBusyId(null);
    }
  };

  const cloudReports = hasCloudDocs ? reports : [];
  const unverifiedReports = useMemo(
    () => cloudReports.filter((r) => r.status === "unverified"),
    [cloudReports]
  );
  const verifiedReports = useMemo(
    () => cloudReports.filter((r) => r.status === "verified"),
    [cloudReports]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-5">
      {/* Realistic Field Scouting Header Banner */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#7F1D1D] to-[#92400E] text-white min-h-[164px] flex items-end shadow-sm">
        {!headerImgFailed && (
          <img
            src={PEST_HEADER_IMG}
            alt={t.pest.title}
            referrerPolicy="no-referrer"
            onError={() => setHeaderImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#19120B]/92 via-[#1D150D]/70 to-[#1D150D]/28"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-5 sm:p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#FCD34D]">
              <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-xs font-extrabold uppercase tracking-wider">
                {farmerDistrict.names[lang]}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{t.pest.title}</h1>
            <p className="text-sm sm:text-base text-[#F2EDE8]">{t.pest.subtitle}</p>
          </div>

          <div className="flex items-start gap-2 text-xs sm:text-sm font-semibold text-[#F4EFEA] max-w-md bg-black/35 backdrop-blur-xs rounded-2xl px-3.5 py-2.5 border border-white/15">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#9EE4BC]" aria-hidden="true" />
            <span>{t.pest.privacyBanner}</span>
          </div>
        </div>
      </section>

      {/* Mode Switcher Tabs */}
      <div className="grid grid-cols-3 gap-2 bg-[#E7ECE3] p-1.5 rounded-2xl max-w-xl">
        <button
          type="button"
          onClick={() => setActiveTab("map")}
          className={`min-h-[46px] px-2 sm:px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === "map"
              ? "bg-[#1B5E3A] text-white shadow-xs"
              : "text-[#2E4035] hover:bg-white/70"
          }`}
        >
          <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{t.pest.tabMap}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setFormSuccess("");
            setFormError("");
            setActiveTab("report");
          }}
          className={`min-h-[46px] px-2 sm:px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === "report"
              ? "bg-[#1B5E3A] text-white shadow-xs"
              : "text-[#2E4035] hover:bg-white/70"
          }`}
        >
          <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{t.pest.tabReport}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("admin")}
          className={`min-h-[46px] px-2 sm:px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
            activeTab === "admin"
              ? "bg-[#1B5E3A] text-white shadow-xs"
              : "text-[#2E4035] hover:bg-white/70"
          }`}
        >
          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {t.pest.tabAdmin}
            {unverifiedReports.length > 0 ? ` (${unverifiedReports.length})` : ""}
          </span>
        </button>
      </div>

      {/* Offline Banner */}
      {(!isOnline || usingCache) && reports.length > 0 && (
        <div
          role="status"
          className="rounded-2xl bg-[#FEF7E6] border border-[#F3D79B] px-4 py-3 text-xs sm:text-sm font-bold text-[#78350F] flex items-center gap-2.5"
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.pest.offlineBanner}</span>
        </div>
      )}

      {/* MAP & ALERTS TAB */}
      {activeTab === "map" && (
        <div className="space-y-5">
          {loading ? (
            <div className="space-y-4 animate-pulse" aria-busy="true" aria-label={t.pest.loadingReports}>
              <div className="kd-card rounded-3xl h-64 bg-[#E6ECE4]" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {[0, 1].map((idx) => (
                  <div key={idx} className="kd-card rounded-3xl p-4 flex gap-3">
                    <div className="w-20 h-20 rounded-2xl bg-[#E3EAE0] shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-28 rounded bg-[#E3EAE0]" />
                      <div className="h-3.5 w-full rounded bg-[#EDF2EA]" />
                      <div className="h-3.5 w-2/3 rounded bg-[#EDF2EA]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : !isOnline && reports.length === 0 ? (
            <div className="kd-card rounded-3xl p-8 text-center space-y-3">
              <WifiOff
                className="w-9 h-9 text-[#B45309] mx-auto"
                aria-hidden="true"
              />
              <p className="text-base font-bold text-[#111C15]">
                {t.pest.offlineEmpty}
              </p>
            </div>
          ) : errorMsg && reports.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#F3C6C6] p-8 text-center space-y-4">
              <AlertTriangle
                className="w-9 h-9 text-[#B91C1C] mx-auto"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-[#111C15]">
                  {t.pest.errorTitle}
                </h2>
                <p className="text-sm text-[#425449]">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={() => void fetchReports()}
                className="min-h-[48px] px-6 rounded-2xl bg-[#1B5E3A] text-white font-extrabold inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>{t.pest.retryButton}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Nearby District Warnings */}
              <section
                aria-labelledby="nearby-warnings-heading"
                className={`rounded-3xl border p-4 sm:p-5 space-y-3 ${
                  nearbyAlerts.length > 0
                    ? "bg-[#FFFBEB] border-[#FCD34D]"
                    : "bg-white border-[#DCE2D7]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle
                      className={`w-5 h-5 shrink-0 ${
                        nearbyAlerts.length > 0
                          ? "text-[#B45309]"
                          : "text-[#1B5E3A]"
                      }`}
                      aria-hidden="true"
                    />
                    <h2
                      id="nearby-warnings-heading"
                      className="text-base sm:text-lg font-extrabold text-[#111C15]"
                    >
                      {t.pest.nearbyTitle} ({farmerDistrict.names[lang]})
                    </h2>
                  </div>
                </div>

                {nearbyAlerts.length === 0 ? (
                  <p className="text-sm text-[#425449]">{t.pest.nearbyEmpty}</p>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {nearbyAlerts.slice(0, 4).map((alert) => {
                      const verified = alert.status === "verified";
                      return (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => handleFocusReport(alert)}
                          className="min-h-[58px] p-3 rounded-2xl bg-white border border-[#F3D79B] hover:border-[#B45309] text-start flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-sm font-extrabold text-[#111C15] truncate">
                              {getCropLabel(alert.cropId)} ·{" "}
                              {getDistrictLabel(alert.districtId, alert.districtName)}
                            </div>
                            <div className="text-xs text-[#425449] flex items-center gap-1.5">
                              {verified ? (
                                <CheckCircle2
                                  className="w-3.5 h-3.5 text-[#1B5E3A] shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Clock
                                  className="w-3.5 h-3.5 text-[#B45309] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className={
                                  verified
                                    ? "font-bold text-[#1B5E3A]"
                                    : "font-bold text-[#B45309]"
                                }
                              >
                                {verified
                                  ? t.pest.statusVerified
                                  : t.pest.statusUnverified}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                ~{alert.distKm} {t.pest.nearbyDistanceSuffix}
                              </span>
                            </div>
                          </div>
                          <MapPin
                            className="w-4 h-4 text-[#B45309] shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Desktop 2-column split: Map (7 cols) + Reports Feed (5 cols) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Leaflet + OpenStreetMap Map Card */}
                <section
                  aria-labelledby="pest-map-heading"
                  className="lg:col-span-7 kd-card rounded-3xl p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2
                        id="pest-map-heading"
                        className="text-lg font-extrabold text-[#111C15]"
                      >
                        {t.pest.mapTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#425449]">
                        {t.pest.mapSubtitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCenterDistrict}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] hover:bg-[#E7ECE3] text-xs sm:text-sm font-bold text-[#111C15] flex items-center gap-1.5"
                    >
                      <Crosshair className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
                      <span>{t.pest.resetMapBtn}</span>
                    </button>
                  </div>

                  {/* Filters */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label={t.pest.cropLabel}
                      value={filterCrop}
                      onChange={(e) => setFilterCrop(e.target.value)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#C7D1C0] bg-white text-sm font-bold text-[#111C15]"
                    >
                      <option value="all">{t.pest.filterAllCrops}</option>
                      {MAIN_CROPS.map((crop) => (
                        <option key={crop.id} value={crop.id}>
                          {crop.names[lang]}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setNearMeOnly((v) => !v)}
                      aria-pressed={nearMeOnly}
                      className={`min-h-[44px] px-4 rounded-xl border text-sm font-bold transition-colors ${
                        nearMeOnly
                          ? "bg-[#1B5E3A] border-[#1B5E3A] text-white"
                          : "bg-white border-[#C7D1C0] text-[#111C15] hover:bg-[#F4F5F0]"
                      }`}
                    >
                      {t.pest.filterDistrictOnly}
                    </button>
                  </div>

                  <div
                    ref={mapContainerRef}
                    dir="ltr"
                    className="relative z-0 w-full h-[320px] sm:h-[400px] rounded-2xl overflow-hidden border border-[#DCE2D7] bg-[#E8EFE6]"
                  />

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#425449]">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#1B5E3A]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.pest.statusVerified}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#B45309]">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {t.pest.statusUnverified}
                    </span>
                    <span>· {t.pest.mapLegendApprox}</span>
                  </div>
                </section>

                {/* Reports Feed */}
                <section
                  aria-labelledby="reports-list-heading"
                  className="lg:col-span-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      id="reports-list-heading"
                      className="text-lg font-extrabold text-[#111C15]"
                    >
                      {t.pest.reportsListTitle}
                    </h2>
                    <span className="text-xs font-extrabold text-[#425449] tabular-nums">
                      {filteredReports.length}
                    </span>
                  </div>

                  {filteredReports.length === 0 ? (
                    <div className="kd-card rounded-3xl p-8 text-center text-sm text-[#425449]">
                      {t.pest.emptyReports}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredReports.map((report) => {
                        const verified = report.status === "verified";
                        const isSelected = selectedReportId === report.id;
                        const photoFailed = failedPhotoIds[report.id] || !report.photoDataUrl;
                        return (
                          <article
                            key={report.id}
                            className={`kd-card rounded-3xl p-4 flex flex-col gap-3 transition-all ${
                              isSelected
                                ? "border-[#1B5E3A] ring-2 ring-[#1B5E3A]/20"
                                : ""
                            }`}
                          >
                            <div className="flex gap-3">
                              <div className="w-22 h-22 rounded-2xl overflow-hidden border border-[#DCE2D7] shrink-0 bg-gradient-to-br from-[#DDECE2] to-[#C8DFCE] flex items-center justify-center">
                                {!photoFailed ? (
                                  <img
                                    src={report.photoDataUrl}
                                    alt={`${getCropLabel(report.cropId)} - ${getDistrictLabel(
                                      report.districtId,
                                      report.districtName
                                    )}`}
                                    referrerPolicy="no-referrer"
                                    onError={() =>
                                      setFailedPhotoIds((prev) => ({
                                        ...prev,
                                        [report.id]: true,
                                      }))
                                    }
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Sprout
                                    className="w-6 h-6 text-[#1B5E3A] opacity-50"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                                  <span
                                    className={`inline-flex items-center gap-1 ${
                                      verified ? "text-[#1B5E3A]" : "text-[#B45309]"
                                    }`}
                                  >
                                    {verified ? (
                                      <CheckCircle2
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Clock
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                    )}
                                    {verified
                                      ? t.pest.statusVerified
                                      : t.pest.statusUnverified}
                                  </span>
                                  {report.isDemo && (
                                    <>
                                      <span className="text-[#88998F]" aria-hidden="true">
                                        ·
                                      </span>
                                      <span className="text-[#5B6D62]">
                                        {t.pest.demoTag}
                                      </span>
                                    </>
                                  )}
                                </div>

                                <h3 className="text-base font-extrabold text-[#111C15] leading-snug">
                                  {getCropLabel(report.cropId)} ·{" "}
                                  {getDistrictLabel(
                                    report.districtId,
                                    report.districtName
                                  )}
                                </h3>

                                <p className="text-xs text-[#425449] tabular-nums">
                                  ~{report.distKm} {t.pest.nearbyDistanceSuffix} ·{" "}
                                  {formatReportDate(report.createdAt, lang)}
                                </p>
                              </div>
                            </div>

                            <p className="text-sm text-[#2E4035] leading-relaxed">
                              {report.description}
                            </p>

                            <div className="flex items-center justify-between pt-2 border-t border-[#EAEFEA] text-xs text-[#5B6D62]">
                              <span>{t.pest.approxAreaLabel}</span>
                              <button
                                type="button"
                                onClick={() => handleFocusReport(report)}
                                className="min-h-[36px] px-3 rounded-xl font-extrabold text-[#1B5E3A] hover:bg-[#E4EFE8] inline-flex items-center gap-1"
                              >
                                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{t.pest.tabMap}</span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </div>
      )}

      {/* REPORT PEST TAB */}
      {activeTab === "report" && (
        <section className="kd-card rounded-3xl p-5 sm:p-6 space-y-5 max-w-3xl">
          <div className="space-y-1">
            <h2 className="text-xl font-extrabold text-[#111C15]">
              {t.pest.formTitle}
            </h2>
            <p className="text-sm text-[#425449]">{t.pest.formSubtitle}</p>
          </div>

          {!isOnline && (
            <div className="rounded-2xl bg-[#FEF7E6] border border-[#F3D79B] px-4 py-3 text-sm font-bold text-[#78350F] flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.pest.offlineSubmitDisabled}</span>
            </div>
          )}

          {!firebaseUser ? (
            <div className="rounded-2xl bg-[#EDF5F0] border border-[#BBD8C5] p-5 space-y-3">
              <h3 className="text-base font-extrabold text-[#111C15]">
                {t.firebaseAuth.pestSignInTitle}
              </h3>
              <p className="text-sm text-[#2E4035]">
                {t.firebaseAuth.pestSignInBody}
              </p>
              {authError && (
                <p role="alert" className="text-sm font-bold text-[#991B1B]">
                  {authError}
                </p>
              )}
              <button
                type="button"
                disabled={authBusy || !isOnline}
                onClick={() => void handleGoogleSignIn()}
                className="min-h-[50px] px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-50 text-white font-extrabold text-sm sm:text-base inline-flex items-center gap-2"
              >
                <LogIn className="w-5 h-5" aria-hidden="true" />
                <span>{t.firebaseAuth.signInGoogleBtn}</span>
              </button>
            </div>
          ) : (
            <>
              {formSuccess && (
                <div className="rounded-2xl bg-[#E4EFE8] border border-[#A7D3B7] px-4 py-3 text-sm font-extrabold text-[#14482C] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{formSuccess}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("map")}
                    className="min-h-[40px] px-3 rounded-xl bg-[#1B5E3A] text-white text-xs font-extrabold shrink-0"
                  >
                    {t.pest.tabMap}
                  </button>
                </div>
              )}

              {formError && (
                <div className="rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] px-4 py-3 text-sm font-bold text-[#991B1B]">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmitReport} className="space-y-4">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {/* Photo Picker */}
                <div className="space-y-2">
                  <label className="block text-sm font-extrabold text-[#111C15]">
                    {t.pest.photoLabel}
                  </label>
                  {formPhotoDataUrl ? (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                      <img
                        src={formPhotoDataUrl}
                        alt={t.pest.photoLabel}
                        referrerPolicy="no-referrer"
                        className="w-36 h-36 rounded-2xl object-cover border border-[#C7D1C0]"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => cameraInputRef.current?.click()}
                          className="min-h-[46px] px-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-sm font-bold text-[#111C15] inline-flex items-center gap-2"
                        >
                          <Camera className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
                          <span>{t.pest.changePhotoBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => uploadInputRef.current?.click()}
                          className="min-h-[46px] px-4 rounded-xl border border-[#C7D1C0] bg-white text-sm font-bold text-[#111C15] inline-flex items-center gap-2"
                        >
                          <Upload className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
                          <span>{t.pest.uploadPhotoBtn}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="min-h-[56px] px-4 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2"
                      >
                        <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{t.pest.takePhotoBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => uploadInputRef.current?.click()}
                        className="min-h-[56px] px-4 rounded-2xl border border-[#1B5E3A] bg-white hover:bg-[#EDF5F0] text-[#1B5E3A] font-extrabold text-sm sm:text-base flex items-center justify-center gap-2"
                      >
                        <Upload className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>{t.pest.uploadPhotoBtn}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Crop & District */}
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="pest-crop-select"
                      className="block text-sm font-extrabold text-[#111C15]"
                    >
                      {t.pest.cropLabel}
                    </label>
                    <select
                      id="pest-crop-select"
                      value={formCropId}
                      onChange={(e) => {
                        userEditedCropRef.current = true;
                        setFormCropId(e.target.value);
                      }}
                      className="w-full min-h-[48px] px-3.5 rounded-2xl border border-[#C7D1C0] bg-white text-base font-bold text-[#111C15]"
                    >
                      {MAIN_CROPS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.names[lang]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="pest-district-select"
                      className="block text-sm font-extrabold text-[#111C15]"
                    >
                      {t.pest.districtLabel}
                    </label>
                    <select
                      id="pest-district-select"
                      value={formDistrictId}
                      onChange={(e) => {
                        userEditedDistrictRef.current = true;
                        setFormDistrictId(e.target.value);
                      }}
                      className="w-full min-h-[48px] px-3.5 rounded-2xl border border-[#C7D1C0] bg-white text-base font-bold text-[#111C15]"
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
                    </select>
                  </div>
                </div>

                {/* Optional Approximate Location Button */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleGetApproximateGps}
                    disabled={gpsBusy}
                    className="min-h-[46px] px-4 rounded-2xl border border-[#C7D1C0] bg-[#F4F5F0] hover:bg-[#E7ECE3] text-sm font-bold text-[#111C15] inline-flex items-center gap-2"
                  >
                    {gpsBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Crosshair className="w-4 h-4 text-[#1B5E3A]" aria-hidden="true" />
                    )}
                    <span>{t.pest.gpsBtn}</span>
                  </button>
                  {gpsStatusMsg && (
                    <p className="text-xs font-bold text-[#1B5E3A]">{gpsStatusMsg}</p>
                  )}
                  {gpsErrorMsg && (
                    <p className="text-xs font-bold text-[#B45309]">{gpsErrorMsg}</p>
                  )}
                </div>

                {/* Description */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="pest-desc"
                    className="block text-sm font-extrabold text-[#111C15]"
                  >
                    {t.pest.descriptionLabel}
                  </label>
                  <textarea
                    id="pest-desc"
                    rows={3}
                    maxLength={300}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder={t.pest.descriptionPlaceholder}
                    className="w-full p-3.5 rounded-2xl border border-[#C7D1C0] bg-white text-base text-[#111C15] placeholder:text-[#718278]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isOnline}
                  className="w-full min-h-[54px] px-6 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-50 text-white font-extrabold text-base flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                      <span>{t.pest.submittingBtn}</span>
                    </>
                  ) : (
                    <span>{t.pest.submitBtn}</span>
                  )}
                </button>
              </form>
            </>
          )}
        </section>
      )}

      {/* ADMIN REVIEW TAB */}
      {activeTab === "admin" && (
        <section className="space-y-4">
          {!authReady ? (
            <div className="kd-card rounded-3xl p-6 text-sm font-bold text-[#425449]">
              {t.pest.loadingReports}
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
            <div className="space-y-4">
              <div className="kd-card rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#111C15]">
                    {t.pest.adminTitle}
                  </h2>
                  <p className="text-sm text-[#425449]">{t.pest.adminSubtitle}</p>
                </div>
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

              {adminToast && (
                <div className="rounded-2xl bg-[#E4EFE8] border border-[#A7D3B7] px-4 py-3 text-sm font-extrabold text-[#14482C]">
                  {adminToast}
                </div>
              )}
              {adminError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] px-4 py-3 text-sm font-bold text-[#991B1B]"
                >
                  {adminError}
                </div>
              )}

              {/* Pending Unverified Reports */}
              <div className="kd-card rounded-3xl p-4 sm:p-5 space-y-3">
                <h3 className="text-base font-extrabold text-[#B45309] flex items-center gap-2">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {t.pest.adminPendingHeading} ({unverifiedReports.length})
                  </span>
                </h3>

                {unverifiedReports.length === 0 ? (
                  <p className="text-sm text-[#425449]">{t.pest.noPendingMsg}</p>
                ) : (
                  <div className="divide-y divide-[#EAEFEA]">
                    {unverifiedReports.map((r) => (
                      <div
                        key={r.id}
                        className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#DCE2D7] shrink-0 bg-[#E4EFE8] flex items-center justify-center">
                            {r.photoDataUrl && !failedPhotoIds[`admin-${r.id}`] ? (
                              <img
                                src={r.photoDataUrl}
                                alt={getCropLabel(r.cropId)}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedPhotoIds((prev) => ({
                                    ...prev,
                                    [`admin-${r.id}`]: true,
                                  }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Sprout className="w-5 h-5 text-[#1B5E3A] opacity-50" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-sm font-extrabold text-[#111C15]">
                              {getCropLabel(r.cropId)} ·{" "}
                              {getDistrictLabel(r.districtId, r.districtName)}
                              {r.isDemo ? ` · ${t.pest.demoTag}` : ""}
                            </div>
                            <p className="text-xs sm:text-sm text-[#2E4035]">
                              {r.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={adminBusyId === r.id || !isOnline}
                            onClick={() => void handleApproveReport(r.id)}
                            className="min-h-[44px] px-4 rounded-xl bg-[#1B5E3A] hover:bg-[#13462A] disabled:opacity-50 text-white text-sm font-extrabold inline-flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>{t.pest.approveBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={adminBusyId === r.id || !isOnline}
                            onClick={() => void handleDeleteReport(r.id)}
                            className="min-h-[44px] px-3.5 rounded-xl border border-[#FCA5A5] bg-white hover:bg-[#FEF2F2] disabled:opacity-50 text-[#B91C1C] text-sm font-extrabold inline-flex items-center gap-1.5"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            <span>{t.pest.deleteBtn}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Verified Reports */}
              <div className="kd-card rounded-3xl p-4 sm:p-5 space-y-3">
                <h3 className="text-base font-extrabold text-[#1B5E3A] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {t.pest.adminApprovedHeading} ({verifiedReports.length})
                  </span>
                </h3>
                <div className="divide-y divide-[#EAEFEA]">
                  {verifiedReports.map((r) => (
                    <div
                      key={r.id}
                      className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#DCE2D7] shrink-0 bg-[#E4EFE8] flex items-center justify-center">
                          {r.photoDataUrl && !failedPhotoIds[`ver-${r.id}`] ? (
                            <img
                              src={r.photoDataUrl}
                              alt={getCropLabel(r.cropId)}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedPhotoIds((prev) => ({
                                  ...prev,
                                  [`ver-${r.id}`]: true,
                                }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Sprout className="w-5 h-5 text-[#1B5E3A] opacity-50" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-sm font-extrabold text-[#111C15]">
                            {getCropLabel(r.cropId)} ·{" "}
                            {getDistrictLabel(r.districtId, r.districtName)}
                            {r.isDemo ? ` · ${t.pest.demoTag}` : ""}
                          </div>
                          <p className="text-xs text-[#425449]">{r.description}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={adminBusyId === r.id || !isOnline}
                        onClick={() => void handleDeleteReport(r.id)}
                        className="min-h-[40px] px-3.5 rounded-xl border border-[#FCA5A5] bg-white hover:bg-[#FEF2F2] disabled:opacity-50 text-[#B91C1C] text-xs font-extrabold inline-flex items-center gap-1.5 self-start sm:self-center shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.pest.deleteBtn}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
