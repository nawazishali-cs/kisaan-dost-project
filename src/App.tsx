import { useCallback, useEffect, useState } from "react";
import { MotionConfig, motion, AnimatePresence } from "motion/react";
import { WifiOff } from "lucide-react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth, checkIsAdminUser } from "./firebase";
import {
  fetchFarmerProfileFromFirestore,
  saveFarmerProfileToFirestore,
} from "./services/firestoreData";
import { TRANSLATIONS } from "./i18n/translations";
import type {
  FarmerProfile,
  Language,
  SavedScan,
  ScreenId,
} from "./types/kisan";
import { TopBar } from "./components/TopBar";
import { BottomNav } from "./components/BottomNav";
import { OnboardingFlow } from "./components/OnboardingFlow";
import { HomeScreen } from "./components/HomeScreen";
import { CropDoctorScreen } from "./components/CropDoctorScreen";
import { WaterPlannerScreen } from "./components/WaterPlannerScreen";
import { MarketPricesScreen } from "./components/MarketPricesScreen";
import { PestAlertsScreen } from "./components/PestAlertsScreen";
import { DiseaseReferenceScreen } from "./components/DiseaseReferenceScreen";
import { FarmProfileScreen } from "./components/FarmProfileScreen";
import { VoiceAssistantScreen } from "./components/VoiceAssistantScreen";
import { CropCalendarScreen } from "./components/CropCalendarScreen";
import { FertilizerCalculatorScreen } from "./components/FertilizerCalculatorScreen";
import { OfflineLibraryScreen } from "./components/OfflineLibraryScreen";

const PROFILE_STORAGE_KEY = "kisan_dost_profile_v1";
const SCANS_STORAGE_KEY = "kisan_dost_scans_v1";

const DEFAULT_PROFILE: FarmerProfile = {
  language: "en",
  districtId: "multan",
  customDistrict: "",
  crops: ["wheat", "cotton"],
  onboardingDone: false,
};

function loadProfile(): FarmerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<FarmerProfile>;
    const areaVal = Number(parsed.cultivatedAreaAcres);
    const sowingVal = typeof parsed.primarySowingDate === "string" ? parsed.primarySowingDate : "";
    return {
      language:
        parsed.language === "ur" || parsed.language === "ps" || parsed.language === "en"
          ? parsed.language
          : "en",
      districtId: parsed.districtId || "multan",
      customDistrict: parsed.customDistrict || "",
      crops: Array.isArray(parsed.crops) ? parsed.crops : ["wheat"],
      onboardingDone: Boolean(parsed.onboardingDone),
      cultivatedAreaAcres:
        Number.isFinite(areaVal) && areaVal >= 0.1 && areaVal <= 1000 ? areaVal : undefined,
      primarySowingDate: /^\d{4}-\d{2}-\d{2}$/.test(sowingVal) ? sowingVal : undefined,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadScans(): SavedScan[] {
  try {
    const raw = localStorage.getItem(SCANS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedScan[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [profile, setProfile] = useState<FarmerProfile>(loadProfile);
  const [savedScans, setSavedScans] = useState<SavedScan[]>(loadScans);
  const [screen, setScreen] = useState<ScreenId>("home");
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const t = TRANSLATIONS[profile.language];

  // Sync HTML dir and lang attributes for RTL Urdu & Pashto
  useEffect(() => {
    const isRtl = profile.language === "ur" || profile.language === "ps";
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    document.documentElement.lang = profile.language;
  }, [profile.language]);

  // Persist farmer profile locally
  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  // Persist recent scans locally
  useEffect(() => {
    try {
      localStorage.setItem(SCANS_STORAGE_KEY, JSON.stringify(savedScans));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedScans]);

  // Track connectivity for offline banner and API guards
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Subscribe to Firebase Auth & sync farmer profile + admin role
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setIsAdmin(false);
        return;
      }

      try {
        const adminFlag = await checkIsAdminUser(user);
        setIsAdmin(adminFlag);
      } catch {
        setIsAdmin(false);
      }

      if (user.emailVerified && navigator.onLine) {
        try {
          const cloudProfile = await fetchFarmerProfileFromFirestore(user.uid);
          if (cloudProfile) {
            setProfile(cloudProfile);
          } else {
            const currentLocal = loadProfile();
            if (currentLocal.onboardingDone) {
              await saveFarmerProfileToFirestore(user.uid, currentLocal);
            }
          }
        } catch {
          // Offline or transient Firestore check error handled safely
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const syncProfileToCloud = useCallback(
    (nextProfile: FarmerProfile) => {
      if (
        firebaseUser &&
        firebaseUser.emailVerified &&
        nextProfile.onboardingDone &&
        isOnline
      ) {
        void saveFarmerProfileToFirestore(firebaseUser.uid, nextProfile).catch(
          () => undefined
        );
      }
    },
    [firebaseUser, isOnline]
  );

  const handleLanguageChange = (language: Language) => {
    setProfile((prev) => {
      const updated = { ...prev, language };
      syncProfileToCloud(updated);
      return updated;
    });
  };

  const handleSaveScan = (scan: SavedScan) => {
    setSavedScans((prev) => [scan, ...prev].slice(0, 8));
  };

  const handleClearHistory = () => {
    setSavedScans([]);
    try {
      localStorage.removeItem(SCANS_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const showBack = profile.onboardingDone && screen !== "home";

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh flex flex-col bg-[#F4F5F0] text-[#111C15]">
        <TopBar
          language={profile.language}
          t={t}
          showBack={showBack}
          showFarmShortcut={profile.onboardingDone && screen !== "farm"}
          onBack={() => setScreen("home")}
          onOpenFarm={() => {
            setScreen("farm");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onSelectLanguage={handleLanguageChange}
        />

        {!isOnline && (
          <div
            role="status"
            className="bg-[#FEF7E6] border-b border-[#F3D79B] px-4 py-2 text-xs sm:text-sm font-semibold text-[#78350F] flex items-center justify-center gap-2"
          >
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.offlineBanner}</span>
          </div>
        )}

        <main
          className={`flex-1 ${
            profile.onboardingDone ? "pb-[84px]" : "pb-8"
          }`}
        >
          {!profile.onboardingDone ? (
            <OnboardingFlow
              profile={profile}
              t={t}
              onChangeLanguage={handleLanguageChange}
              onComplete={(updated) => {
                setProfile(updated);
                syncProfileToCloud(updated);
                setScreen("home");
              }}
            />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={screen}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {screen === "home" && (
                  <HomeScreen
                    profile={profile}
                    t={t}
                    isOnline={isOnline}
                    onNavigate={(next) => {
                      setScreen(next);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                )}

                {screen === "voice_assistant" && (
                  <VoiceAssistantScreen
                    profile={profile}
                    t={t}
                    isOnline={isOnline}
                  />
                )}

                {screen === "crop_calendar" && (
                  <CropCalendarScreen
                    profile={profile}
                    t={t}
                    onNavigate={(next) => {
                      setScreen(next);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                )}

                {screen === "fertilizer_calculator" && (
                  <FertilizerCalculatorScreen profile={profile} t={t} />
                )}

                {screen === "offline_library" && (
                  <OfflineLibraryScreen
                    profile={profile}
                    t={t}
                    savedScans={savedScans}
                  />
                )}

                {screen === "crop_doctor" && (
                  <CropDoctorScreen
                    profile={profile}
                    t={t}
                    isOnline={isOnline}
                    savedScans={savedScans}
                    onSaveScan={handleSaveScan}
                    onOpenDiseaseRef={() => {
                      setScreen("disease_reference");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                )}

                {screen === "water_planner" && (
                  <WaterPlannerScreen
                    profile={profile}
                    t={t}
                    isOnline={isOnline}
                  />
                )}

                {screen === "market_prices" && (
                  <MarketPricesScreen
                    profile={profile}
                    t={t}
                    isOnline={isOnline}
                    firebaseUser={firebaseUser}
                    authReady={authReady}
                    isAdmin={isAdmin}
                  />
                )}

                {screen === "pest_alerts" && (
                  <PestAlertsScreen
                    profile={profile}
                    t={t}
                    isOnline={isOnline}
                    firebaseUser={firebaseUser}
                    authReady={authReady}
                    isAdmin={isAdmin}
                  />
                )}

                {screen === "disease_reference" && (
                  <DiseaseReferenceScreen
                    profile={profile}
                    t={t}
                    isOnline={isOnline}
                    firebaseUser={firebaseUser}
                    authReady={authReady}
                    isAdmin={isAdmin}
                  />
                )}

                {screen === "farm" && (
                  <FarmProfileScreen
                    profile={profile}
                    t={t}
                    isOnline={isOnline}
                    firebaseUser={firebaseUser}
                    isAdmin={isAdmin}
                    savedScanCount={savedScans.length}
                    onSaveProfile={(updated) => {
                      setProfile(updated);
                      syncProfileToCloud(updated);
                    }}
                    onClearHistory={handleClearHistory}
                    onOpenDiseaseRef={() => {
                      setScreen("disease_reference");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>

        {profile.onboardingDone && (
          <BottomNav
            activeScreen={screen}
            t={t}
            onNavigate={(next) => {
              setScreen(next);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
      </div>
    </MotionConfig>
  );
}
