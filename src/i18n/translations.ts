import type { ConfidenceLevel, Language, SeverityLevel } from "../types/kisan";

export interface TranslationBundle {
  appName: string;
  tagline: string;
  offlineBanner: string;
  backLabel: string;
  navHome: string;
  navDoctor: string;
  navWater: string;
  navPrices: string;
  navAlerts: string;
  navFarm: string;
  onboarding: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    stepLanguage: string;
    stepDistrict: string;
    stepCrops: string;
    stepCount: string;
    searchDistrictPlaceholder: string;
    customDistrictLabel: string;
    customDistrictPlaceholder: string;
    selectCropsHint: string;
    nextButton: string;
    backButton: string;
    finishButton: string;
    selectDistrictError: string;
    selectCropError: string;
  };
  home: {
    greetingPrefix: string;
    farmContextEmpty: string;
    editFarm: string;
    primaryTitle: string;
    primarySubtitle: string;
    openDoctorBtn: string;
    toolsHeading: string;
    cards: {
      crop_doctor: { title: string; subtitle: string; status: string };
      water_planner: { title: string; subtitle: string; status: string };
      market_prices: { title: string; subtitle: string; status: string };
      pest_alerts: { title: string; subtitle: string; status: string };
    };
    upcomingModal: {
      badge: string;
      descriptionWater: string;
      descriptionMarket: string;
      descriptionPest: string;
      ctaTryDoctor: string;
      close: string;
    };
  };
  doctor: {
    title: string;
    subtitle: string;
    takePhoto: string;
    uploadPhoto: string;
    samplesLabel: string;
    cameraCaptureTitle: string;
    cameraSnap: string;
    cameraCancel: string;
    cameraDenied: string;
    cameraDeniedHint: string;
    analyzingTitle: string;
    analyzingSubtitle: string;
    analyzeAnother: string;
    retryPhoto: string;
    photoTipsTitle: string;
    photoTips: string[];
    poorQualityBadge: {
      blurry: string;
      not_plant: string;
      low_confidence: string;
    };
    poorQualityTitle: string;
    cropLabel: string;
    problemLabel: string;
    healthyStatus: string;
    confidenceLabel: string;
    severityLabel: string;
    listenResult: string;
    stopListening: string;
    loadingAudio: string;
    treatmentTitle: string;
    preventionTitle: string;
    safetyTitle: string;
    askTitle: string;
    askSubtitle: string;
    recordVoice: string;
    stopRecording: string;
    transcribing: string;
    micDenied: string;
    askPlaceholder: string;
    sendQuestion: string;
    thinkingAnswer: string;
    listenAnswer: string;
    quickQuestions: string[];
    recentScansTitle: string;
    emptyScansHint: string;
    errorOffline: string;
    errorGeneric: string;
    retryAction: string;
    openDiseaseRefBtn: string;
    refVerifiedTitle: string;
    refVerifiedBody: string;
    refNeedsReviewTitle: string;
    refNeedsReviewBody: string;
    refNotVerifiedTitle: string;
    refNotVerifiedBody: string;
    refGuidanceLabel: string;
  };
  water: {
    title: string;
    subtitle: string;
    estimateNote: string;
    cropLabel: string;
    sowingDateLabel: string;
    soilTypeLabel: string;
    districtLabel: string;
    soils: {
      sandy: { label: string; hint: string };
      loamy: { label: string; hint: string };
      clay: { label: string; hint: string };
    };
    getPlanButton: string;
    refreshButton: string;
    loadingTitle: string;
    offlineSavedBanner: string;
    offlineEmpty: string;
    errorTitle: string;
    retryButton: string;
    calendarTitle: string;
    lastUpdatedLabel: string;
    stageLabel: string;
    stages: {
      early: string;
      vegetative: string;
      flowering: string;
      maturity: string;
    };
    irrigateBadge: string;
    skipBadge: string;
    rainLabel: string;
    evapLabel: string;
    tempLabel: string;
    reasons: {
      rain_expected: string;
      heavy_rain: string;
      high_evap_dry: string;
      soil_moisture_ok: string;
      sandy_dry: string;
      clay_holds: string;
      harvest_stage: string;
    };
    summaryWaterDays: string;
    summaryNoWaterDays: string;
  };
  market: {
    title: string;
    subtitle: string;
    adminToggleBtn: string;
    backToRatesBtn: string;
    filterCropLabel: string;
    filterMandiLabel: string;
    allCropsOption: string;
    allMandisOption: string;
    demoTag: string;
    outdatedTag: string;
    minLabel: string;
    maxLabel: string;
    unitLabel: string;
    sourceLabel: string;
    dateLabel: string;
    compareTitle: string;
    compareSubtitle: string;
    trendTitle: string;
    trendSubtitle: string;
    trendNotEnough: string;
    ratesListTitle: string;
    emptyRates: string;
    loadingRates: string;
    offlineBanner: string;
    offlineEmpty: string;
    errorTitle: string;
    retryButton: string;
    pkrUnit: string;
    admin: {
      title: string;
      subtitle: string;
      claimTitle: string;
      claimSubtitle: string;
      loginTitle: string;
      loginSubtitle: string;
      passwordLabel: string;
      confirmPasswordLabel: string;
      passwordPlaceholder: string;
      claimBtn: string;
      loginBtn: string;
      logoutBtn: string;
      passwordMismatch: string;
      passwordTooShort: string;
      singleEntryTitle: string;
      cropLabel: string;
      mandiLabel: string;
      minPriceLabel: string;
      maxPriceLabel: string;
      unitLabel: string;
      sourceLabel: string;
      dateLabel: string;
      submitRateBtn: string;
      rateSavedMsg: string;
      csvTitle: string;
      csvHint: string;
      csvFileBtn: string;
      csvSampleBtn: string;
      csvPlaceholder: string;
      uploadCsvBtn: string;
      csvImportedMsg: string;
      deleteRateLabel: string;
      importAmisTitle: string;
      importAmisHint: string;
    };
  };
  pest: {
    title: string;
    subtitle: string;
    privacyBanner: string;
    tabMap: string;
    tabReport: string;
    tabAdmin: string;
    nearbyTitle: string;
    nearbyEmpty: string;
    nearbyDistanceSuffix: string;
    mapTitle: string;
    mapSubtitle: string;
    mapLegendApprox: string;
    resetMapBtn: string;
    filterAllCrops: string;
    filterDistrictOnly: string;
    statusVerified: string;
    statusUnverified: string;
    demoTag: string;
    approxAreaLabel: string;
    reportsListTitle: string;
    emptyReports: string;
    loadingReports: string;
    offlineBanner: string;
    offlineEmpty: string;
    errorTitle: string;
    retryButton: string;
    formTitle: string;
    formSubtitle: string;
    photoLabel: string;
    takePhotoBtn: string;
    uploadPhotoBtn: string;
    changePhotoBtn: string;
    cropLabel: string;
    districtLabel: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    gpsBtn: string;
    gpsSetMsg: string;
    gpsDeniedMsg: string;
    submitBtn: string;
    submittingBtn: string;
    submitSuccess: string;
    photoRequiredError: string;
    descriptionRequiredError: string;
    offlineSubmitDisabled: string;
    adminTitle: string;
    adminSubtitle: string;
    adminPendingHeading: string;
    adminApprovedHeading: string;
    approveBtn: string;
    deleteBtn: string;
    approvedToast: string;
    deletedToast: string;
    noPendingMsg: string;
  };
  farm: {
    title: string;
    subtitle: string;
    languageSection: string;
    districtSection: string;
    cropsSection: string;
    saveButton: string;
    savedMessage: string;
    clearHistoryTitle: string;
    clearHistoryButton: string;
    clearedMessage: string;
    diseaseRefTitle: string;
    diseaseRefSubtitle: string;
    diseaseRefButton: string;
  };
  diseaseRef: {
    title: string;
    subtitle: string;
    reviewNotice: string;
    tabBrowse: string;
    tabAdmin: string;
    allCropsFilter: string;
    statusConfirmed: string;
    statusNeedsReview: string;
    symptomsLabel: string;
    guidanceLabel: string;
    aliasesLabel: string;
    emptyList: string;
    loadingList: string;
    offlineBanner: string;
    offlineEmpty: string;
    errorTitle: string;
    retryButton: string;
    adminTitle: string;
    adminSubtitle: string;
    addFormTitle: string;
    editFormTitle: string;
    cropFieldLabel: string;
    nameFieldLabel: string;
    namePlaceholder: string;
    aliasesFieldLabel: string;
    aliasesPlaceholder: string;
    symptomsFieldLabel: string;
    symptomsPlaceholder: string;
    guidanceFieldLabel: string;
    guidancePlaceholder: string;
    saveEntryBtn: string;
    updateEntryBtn: string;
    cancelEditBtn: string;
    confirmEntryBtn: string;
    editEntryBtn: string;
    deleteEntryBtn: string;
    savedToast: string;
    confirmedToast: string;
    deletedToast: string;
    offlineAdminDisabled: string;
  };
  firebaseAuth: {
    accountTitle: string;
    accountSubtitle: string;
    signInGoogleBtn: string;
    signOutBtn: string;
    signedInAs: string;
    cloudSyncedMsg: string;
    adminBadge: string;
    adminSignInTitle: string;
    adminSignInSubtitle: string;
    notAdminTitle: string;
    notAdminBody: string;
    pestSignInTitle: string;
    pestSignInBody: string;
    seedDemoRatesBtn: string;
    seedStarterDiseasesBtn: string;
    seededMsg: string;
    photoTooLargeError: string;
    authPopupError: string;
  };
  confidenceValues: Record<ConfidenceLevel, string>;
  severityValues: Record<SeverityLevel, string>;
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    appName: "Kisan Dost",
    tagline: "Your Farming Helper",
    offlineBanner: "No internet connection. Saved scans are visible below.",
    backLabel: "Back",
    navHome: "Home",
    navDoctor: "Crop Doctor",
    navWater: "Water",
    navPrices: "Prices",
    navAlerts: "Alerts",
    navFarm: "My Farm",
    onboarding: {
      welcomeTitle: "Assalam-o-Alaikum, Farmer!",
      welcomeSubtitle: "Set up Kisan Dost in 3 quick steps.",
      stepLanguage: "Choose Your Language",
      stepDistrict: "Where is Your Farm?",
      stepCrops: "What Crops Do You Grow?",
      stepCount: "Step",
      searchDistrictPlaceholder: "Search your district...",
      customDistrictLabel: "Or type another district",
      customDistrictPlaceholder: "e.g. Vehari, Rajanpur, Haripur",
      selectCropsHint: "Tap one or more main crops",
      nextButton: "Continue",
      backButton: "Back",
      finishButton: "Start Using Kisan Dost",
      selectDistrictError: "Please choose or type your district.",
      selectCropError: "Please choose at least one crop.",
    },
    home: {
      greetingPrefix: "Salam",
      farmContextEmpty: "Tap My Farm to set district & crops",
      editFarm: "Edit",
      primaryTitle: "Check a Sick Leaf Now",
      primarySubtitle: "Take a close-up photo in daylight to check your crop and hear advice aloud.",
      openDoctorBtn: "Open Crop Doctor",
      toolsHeading: "Farm Tools",
      cards: {
        crop_doctor: {
          title: "Crop Doctor",
          subtitle: "Photo check & voice advice",
          status: "Ready",
        },
        water_planner: {
          title: "Water Planner",
          subtitle: "7-day watering guide",
          status: "Ready",
        },
        market_prices: {
          title: "Market Prices",
          subtitle: "Nearby mandi rates",
          status: "Ready",
        },
        pest_alerts: {
          title: "Pest Alerts",
          subtitle: "Nearby farm warnings",
          status: "Ready",
        },
      },
      upcomingModal: {
        badge: "Planned Next Step",
        descriptionWater: "Water Planner will use live weather forecasts for your district to suggest a 7-day watering calendar once approved.",
        descriptionMarket: "Market Prices will compare nearby mandi crop rates and price trends once approved.",
        descriptionPest: "Pest Alerts will show nearby farmer reports on a map without sharing personal details once approved.",
        ctaTryDoctor: "Open Crop Doctor",
        close: "Close",
      },
    },
    doctor: {
      title: "Crop Doctor",
      subtitle: "Take a clear photo of one leaf in bright light.",
      takePhoto: "Take Photo",
      uploadPhoto: "Upload Photo",
      samplesLabel: "Or try a sample leaf:",
      cameraCaptureTitle: "Point Camera at Leaf",
      cameraSnap: "Capture Leaf",
      cameraCancel: "Cancel",
      cameraDenied: "Camera access was blocked.",
      cameraDeniedHint: "Please allow camera permission in your browser, or tap Upload Photo instead.",
      analyzingTitle: "Checking your leaf photo...",
      analyzingSubtitle: "Looking closely at leaf color, spots, and health.",
      analyzeAnother: "Check Another Leaf",
      retryPhoto: "Take Clearer Photo",
      photoTipsTitle: "Tips for a clear photo",
      photoTips: [
        "Stand in bright daylight, not heavy shadow.",
        "Hold phone steady close to one leaf.",
        "Make sure spots or damage are clearly in focus.",
      ],
      poorQualityBadge: {
        blurry: "Photo Unclear",
        not_plant: "Not a Plant Photo",
        low_confidence: "Uncertain Result",
      },
      poorQualityTitle: "We need a clearer leaf photo",
      cropLabel: "Crop",
      problemLabel: "Finding",
      healthyStatus: "Healthy Leaf",
      confidenceLabel: "Confidence",
      severityLabel: "Severity",
      listenResult: "Listen Aloud",
      stopListening: "Stop Audio",
      loadingAudio: "Preparing voice...",
      treatmentTitle: "What To Do Now",
      preventionTitle: "How To Protect Nearby Crops",
      safetyTitle: "Spray Safety Reminder",
      askTitle: "Ask Crop Doctor",
      askSubtitle: "Tap the mic to speak your question, or type below.",
      recordVoice: "Ask by Voice",
      stopRecording: "Tap When Done",
      transcribing: "Listening to your voice...",
      micDenied: "Microphone access was blocked. You can still type your question below.",
      askPlaceholder: "Ask about watering, spread, or care...",
      sendQuestion: "Ask",
      thinkingAnswer: "Finding answer...",
      listenAnswer: "Listen",
      quickQuestions: [
        "Can this spread to nearby plants?",
        "Should I water the field today?",
        "When should I call an agriculture officer?",
      ],
      recentScansTitle: "Recent Leaf Checks",
      emptyScansHint: "Your checked leaves are saved on this phone for quick review.",
      errorOffline: "You are offline. Connect to the internet to check a new leaf photo.",
      errorGeneric: "Could not check the photo right now.",
      retryAction: "Try Again",
      openDiseaseRefBtn: "Disease Reference",
      refVerifiedTitle: "In Verified Disease Reference",
      refVerifiedBody: "This matches a confirmed entry in Kisan Dost's disease reference list.",
      refNeedsReviewTitle: "Reference Entry Needs Review",
      refNeedsReviewBody: "This matches an entry in our disease list, but it is still marked Needs review until a person confirms it.",
      refNotVerifiedTitle: "Not in Verified Disease List",
      refNotVerifiedBody: "This result is not in our verified disease reference list yet. Please verify with a local agriculture officer before acting.",
      refGuidanceLabel: "Reference Guidance",
    },
    water: {
      title: "Water Planner",
      subtitle: "7-day watering plan using district weather and water loss.",
      estimateNote: "Estimate only — always check soil moisture in your field with your hand before watering.",
      cropLabel: "Crop",
      sowingDateLabel: "Sowing Date",
      soilTypeLabel: "Soil Type",
      districtLabel: "District",
      soils: {
        sandy: { label: "Sandy", hint: "Drains fast" },
        loamy: { label: "Loamy", hint: "Balanced" },
        clay: { label: "Clay", hint: "Holds water" },
      },
      getPlanButton: "Get 7-Day Water Plan",
      refreshButton: "Refresh Forecast",
      loadingTitle: "Fetching 7-day weather & evapotranspiration...",
      offlineSavedBanner: "Offline mode: showing your last saved weather & watering estimate.",
      offlineEmpty: "You are offline and no weather plan is saved yet. Connect once to load your district forecast.",
      errorTitle: "Could not load weather forecast",
      retryButton: "Try Again",
      calendarTitle: "7-Day Watering Calendar (Estimate)",
      lastUpdatedLabel: "Updated",
      stageLabel: "Crop Stage",
      stages: {
        early: "Early Growth",
        vegetative: "Growing Stage",
        flowering: "Flowering / Grain Fill",
        maturity: "Near Harvest",
      },
      irrigateBadge: "Irrigate",
      skipBadge: "Skip Water",
      rainLabel: "Rain",
      evapLabel: "Water Loss (ET₀)",
      tempLabel: "Temp",
      reasons: {
        rain_expected: "Enough rain expected — skip watering to save water.",
        heavy_rain: "Heavy rain forecast — do not irrigate and keep drainage clear.",
        high_evap_dry: "Dry, warm weather is drying the soil fast — watering recommended.",
        soil_moisture_ok: "Soil still holds enough moisture from recent rain or watering.",
        sandy_dry: "Sandy soil drains quickly and water loss is rising — light watering needed.",
        clay_holds: "Clay soil still retains moisture — wait before the next irrigation.",
        harvest_stage: "Crop is near maturity and needs less water now.",
      },
      summaryWaterDays: "Recommended watering days",
      summaryNoWaterDays: "No irrigation needed in the next 7 days",
    },
    market: {
      title: "Market Prices",
      subtitle: "Compare wholesale mandi rates across Pakistan.",
      adminToggleBtn: "Admin Rates",
      backToRatesBtn: "View Prices",
      filterCropLabel: "Crop",
      filterMandiLabel: "Mandi",
      allCropsOption: "All Crops",
      allMandisOption: "All Mandis",
      demoTag: "Demo data",
      outdatedTag: "Outdated (>7 days)",
      minLabel: "Min",
      maxLabel: "Max",
      unitLabel: "Unit",
      sourceLabel: "Source",
      dateLabel: "Date",
      compareTitle: "Compare Mandis",
      compareSubtitle: "Latest min–max wholesale range per mandi",
      trendTitle: "Price Trend",
      trendSubtitle: "Historical max and min rates by date",
      trendNotEnough: "Select a crop with 2 or more dates to view the trend line.",
      ratesListTitle: "Reported Mandi Rates",
      emptyRates: "No rates match the selected crop and mandi.",
      loadingRates: "Loading market rates...",
      offlineBanner: "Offline mode: showing your last saved mandi rates.",
      offlineEmpty: "You are offline and no mandi rates are saved yet.",
      errorTitle: "Could not load market prices",
      retryButton: "Try Again",
      pkrUnit: "Rs.",
      admin: {
        title: "Admin Rate Manager",
        subtitle: "Enter verified mandi rates or upload a CSV file.",
        claimTitle: "Set First-Run Admin Password",
        claimSubtitle: "Create an admin password to protect rate entry on this server.",
        loginTitle: "Admin Sign In",
        loginSubtitle: "Enter the admin password to add or edit market rates.",
        passwordLabel: "Admin Password",
        confirmPasswordLabel: "Confirm Password",
        passwordPlaceholder: "Enter at least 6 characters",
        claimBtn: "Set Admin Password",
        loginBtn: "Sign In",
        logoutBtn: "Sign Out",
        passwordMismatch: "Passwords do not match.",
        passwordTooShort: "Password must be at least 6 characters.",
        singleEntryTitle: "Add New Mandi Rate",
        cropLabel: "Crop",
        mandiLabel: "Mandi",
        minPriceLabel: "Min Price (Rs.)",
        maxPriceLabel: "Max Price (Rs.)",
        unitLabel: "Unit",
        sourceLabel: "Source (e.g. AMIS Punjab / Market Committee)",
        dateLabel: "Rate Date",
        submitRateBtn: "Save Rate",
        rateSavedMsg: "Market rate saved.",
        csvTitle: "Bulk Upload via CSV",
        csvHint: "Columns: crop,mandi,minPrice,maxPrice,unit,source,date",
        csvFileBtn: "Choose CSV File",
        csvSampleBtn: "Load Sample CSV",
        csvPlaceholder: "crop,mandi,minPrice,maxPrice,unit,source,date\nwheat,multan,4400,4650,40 kg,AMIS Punjab,2026-12-10",
        uploadCsvBtn: "Validate & Import CSV",
        csvImportedMsg: "CSV rates imported.",
        deleteRateLabel: "Delete",
        importAmisTitle: "Note on Sample Data",
        importAmisHint: "Sample rows based on public AMIS Pakistan ranges are clearly labelled Demo data until replaced by verified rates.",
      },
    },
    pest: {
      title: "Pest Alerts",
      subtitle: "See nearby crop pest warnings and report outbreaks safely.",
      privacyBanner: "Privacy protected: only approximate areas (~5 km) are stored. Exact farm coordinates and personal details are never shared.",
      tabMap: "Map & Alerts",
      tabReport: "Report Pest",
      tabAdmin: "Admin Review",
      nearbyTitle: "Warnings Near Your District",
      nearbyEmpty: "No pest alerts reported within 90 km of your district right now.",
      nearbyDistanceSuffix: "km away",
      mapTitle: "Pakistan Pest Map",
      mapSubtitle: "Tap any shaded area or pin to view crop photo and details",
      mapLegendApprox: "Shaded circle = ~5 km approximate area",
      resetMapBtn: "Center on My District",
      filterAllCrops: "All Crops",
      filterDistrictOnly: "Near Me Only",
      statusVerified: "Verified",
      statusUnverified: "Unverified",
      demoTag: "Demo data",
      approxAreaLabel: "Approx. area (~5 km)",
      reportsListTitle: "Recent Pest Reports",
      emptyReports: "No pest reports match this filter yet.",
      loadingReports: "Loading pest alerts...",
      offlineBanner: "Offline mode: showing your last saved pest alerts.",
      offlineEmpty: "You are offline and no pest alerts are saved yet.",
      errorTitle: "Could not load pest alerts",
      retryButton: "Try Again",
      formTitle: "Report a Pest Outbreak",
      formSubtitle: "New reports stay marked Unverified until reviewed by an admin.",
      photoLabel: "Pest or Damaged Leaf Photo",
      takePhotoBtn: "Take Photo",
      uploadPhotoBtn: "Upload Photo",
      changePhotoBtn: "Change Photo",
      cropLabel: "Affected Crop",
      districtLabel: "District",
      descriptionLabel: "What did you see?",
      descriptionPlaceholder: "e.g. Whiteflies under cotton leaves, or caterpillars eating young shoots...",
      gpsBtn: "Use Approximate GPS Area",
      gpsSetMsg: "Approximate area added (rounded to protect your privacy).",
      gpsDeniedMsg: "Location permission was denied. Your selected district area will be used instead.",
      submitBtn: "Submit Pest Report",
      submittingBtn: "Sending Report...",
      submitSuccess: "Pest report submitted and added to the map as Unverified.",
      photoRequiredError: "Please take or upload a photo of the pest or damaged crop.",
      descriptionRequiredError: "Please describe what you saw (at least 5 characters).",
      offlineSubmitDisabled: "Connect to the internet to submit a new pest report.",
      adminTitle: "Admin Pest Review",
      adminSubtitle: "Approve real farmer reports or remove incorrect entries.",
      adminPendingHeading: "Needs Approval (Unverified)",
      adminApprovedHeading: "Verified Alerts",
      approveBtn: "Approve",
      deleteBtn: "Delete",
      approvedToast: "Report marked as Verified.",
      deletedToast: "Report removed.",
      noPendingMsg: "All current pest reports have been reviewed.",
    },
    farm: {
      title: "My Farm Profile",
      subtitle: "Update your language, district, and crops anytime.",
      languageSection: "Language",
      districtSection: "District",
      cropsSection: "Main Crops",
      saveButton: "Save Changes",
      savedMessage: "Farm details saved.",
      clearHistoryTitle: "Saved Leaf Checks",
      clearHistoryButton: "Clear Saved Checks",
      clearedMessage: "Saved leaf history cleared.",
      diseaseRefTitle: "Crop Disease Reference",
      diseaseRefSubtitle: "Browse or manage common diseases for wheat, maize, rice, tomato, and potato.",
      diseaseRefButton: "Open Disease Reference",
    },
    diseaseRef: {
      title: "Disease Reference",
      subtitle: "Common diseases of wheat, maize, rice, tomato, and potato.",
      reviewNotice: "Entries marked Needs review have not yet been confirmed by a human reviewer. Crop Doctor flags diagnoses not in the verified list.",
      tabBrowse: "Disease List",
      tabAdmin: "Admin Edit",
      allCropsFilter: "All 5 Crops",
      statusConfirmed: "Verified",
      statusNeedsReview: "Needs review",
      symptomsLabel: "Key Symptoms",
      guidanceLabel: "Safe Action",
      aliasesLabel: "Other / Local Names",
      emptyList: "No diseases match this crop yet.",
      loadingList: "Loading disease reference...",
      offlineBanner: "Offline mode: showing your last saved disease reference.",
      offlineEmpty: "You are offline and no disease reference is saved yet.",
      errorTitle: "Could not load disease reference",
      retryButton: "Try Again",
      adminTitle: "Manage Disease Reference",
      adminSubtitle: "Add, edit, or confirm entries before Crop Doctor treats them as verified.",
      addFormTitle: "Add Disease Entry",
      editFormTitle: "Edit Disease Entry",
      cropFieldLabel: "Crop",
      nameFieldLabel: "Disease Name",
      namePlaceholder: "e.g. Wheat Leaf Rust",
      aliasesFieldLabel: "Local / Other Names (optional, comma-separated)",
      aliasesPlaceholder: "e.g. Brown rust, بھوری کنگی",
      symptomsFieldLabel: "Main Symptoms",
      symptomsPlaceholder: "Describe leaf spots, powder, wilting, or patterns...",
      guidanceFieldLabel: "Safe Next Step",
      guidancePlaceholder: "Describe field hygiene & when to consult an agriculture officer...",
      saveEntryBtn: "Save as Needs review",
      updateEntryBtn: "Update (Marks Needs review)",
      cancelEditBtn: "Cancel",
      confirmEntryBtn: "Confirm Verified",
      editEntryBtn: "Edit",
      deleteEntryBtn: "Delete",
      savedToast: "Disease entry saved as Needs review.",
      confirmedToast: "Entry confirmed as Verified.",
      deletedToast: "Disease entry removed.",
      offlineAdminDisabled: "Connect to the internet to edit or confirm entries.",
    },
    firebaseAuth: {
      accountTitle: "Cloud Sync (Google Account)",
      accountSubtitle: "Sign in with Google to save your farm profile across devices and submit pest reports.",
      signInGoogleBtn: "Sign In with Google",
      signOutBtn: "Sign Out",
      signedInAs: "Signed in as",
      cloudSyncedMsg: "Your farm language, district, and crops are synced to Firebase.",
      adminBadge: "Verified Admin",
      adminSignInTitle: "Admin Google Sign In",
      adminSignInSubtitle: "Sign in with an authorized admin Google account to manage rates, pest approvals, or disease entries.",
      notAdminTitle: "Admin Access Required",
      notAdminBody: "Your Google account is signed in, but it does not have admin permissions for this panel.",
      pestSignInTitle: "Sign In to Submit a Pest Report",
      pestSignInBody: "Please sign in with Google once so genuine farmer reports stay protected while your exact location remains hidden.",
      seedDemoRatesBtn: "Save Starter Demo Rates to Cloud",
      seedStarterDiseasesBtn: "Save Default 10 Diseases to Cloud",
      seededMsg: "Starter entries saved to Firebase.",
      photoTooLargeError: "Photo is too large to save. Please try a clearer close-up photo.",
      authPopupError: "Google sign-in popup was closed or blocked. Please allow popups and try again.",
    },
    confidenceValues: {
      High: "High",
      Medium: "Medium",
      Low: "Low",
    },
    severityValues: {
      None: "None",
      Mild: "Mild",
      Moderate: "Moderate",
      Severe: "Severe",
    },
  },
  ur: {
    appName: "کسان دوست",
    tagline: "آپ کا زرعی مددگار",
    offlineBanner: "انٹرنیٹ بند ہے۔ پہلے سے محفوظ پتے نیچے دیکھیں۔",
    backLabel: "واپس",
    navHome: "ہوم",
    navDoctor: "فصل ڈاکٹر",
    navWater: "پانی",
    navPrices: "منڈی نرخ",
    navAlerts: "کیڑوں الرٹ",
    navFarm: "میرا کھیت",
    onboarding: {
      welcomeTitle: "السلام علیکم کسان بھائی!",
      welcomeSubtitle: "صرف 3 آسان مرحلوں میں کسان دوست شروع کریں۔",
      stepLanguage: "اپنی زبان منتخب کریں",
      stepDistrict: "آپ کا کھیت کس ضلع میں ہے؟",
      stepCrops: "آپ کون سی فصلیں اگاتے ہیں؟",
      stepCount: "مرحلہ",
      searchDistrictPlaceholder: "اپنا ضلع تلاش کریں...",
      customDistrictLabel: "یا اپنا ضلع خود لکھیں",
      customDistrictPlaceholder: "مثلاً وہاڑی، راجن پور، ہری پور",
      selectCropsHint: "ایک یا زیادہ فصلیں چنیں",
      nextButton: "آگے بڑھیں",
      backButton: "پیچھے",
      finishButton: "کسان دوست شروع کریں",
      selectDistrictError: "براہ کرم اپنا ضلع چنیں یا لکھیں۔",
      selectCropError: "براہ کرم کم از کم ایک فصل چنیں۔",
    },
    home: {
      greetingPrefix: "سلام",
      farmContextEmpty: "ضلع اور فصلیں سیٹ کرنے کے لیے میرا کھیت دبائیں",
      editFarm: "تبدیل کریں",
      primaryTitle: "بیمار پتے کی جانچ کریں",
      primarySubtitle: "دن کی روشنی میں پتے کی قریب سے تصویر لیں اور آسان مشورہ سنیں۔",
      openDoctorBtn: "فصل ڈاکٹر کھولیں",
      toolsHeading: "زرعی سہولیات",
      cards: {
        crop_doctor: {
          title: "فصل ڈاکٹر",
          subtitle: "تصویر سے بیماری اور آواز میں مشورہ",
          status: "تیار ہے",
        },
        water_planner: {
          title: "پانی کا منصوبہ",
          subtitle: "7 دن کا آبپاشی شیڈول",
          status: "تیار ہے",
        },
        market_prices: {
          title: "منڈی کے نرخ",
          subtitle: "قریبی منڈیوں کی قیمتیں",
          status: "تیار ہے",
        },
        pest_alerts: {
          title: "کیڑوں کا الرٹ",
          subtitle: "قریبی کھیتوں کی خبرداری",
          status: "تیار ہے",
        },
      },
      upcomingModal: {
        badge: "اگلا منصوبہ",
        descriptionWater: "آپ کی منظوری کے بعد پانی کا منصوبہ آپ کے ضلع کے موسم کے مطابق 7 دن کا آبپاشی شیڈول دکھائے گا۔",
        descriptionMarket: "آپ کی منظوری کے بعد منڈی کے نرخ قریبی منڈیوں کی قیمتیں اور رجحان دکھائیں گے۔",
        descriptionPest: "آپ کی منظوری کے بعد کیڑوں کا الرٹ بغیر ذاتی معلومات کے نقشے پر قریبی خطرات دکھائے گا۔",
        ctaTryDoctor: "فصل ڈاکٹر کھولیں",
        close: "بند کریں",
      },
    },
    doctor: {
      title: "فصل ڈاکٹر",
      subtitle: "دن کی روشنی میں ایک پتے کی صاف تصویر لیں۔",
      takePhoto: "تصویر لیں",
      uploadPhoto: "گیلری سے تصویر چنیں",
      samplesLabel: "یا نمونہ پتا آزمائیں:",
      cameraCaptureTitle: "کیمرہ پتے کے سامنے رکھیں",
      cameraSnap: "تصویر کھینچیں",
      cameraCancel: "منسوخ کریں",
      cameraDenied: "کیمرہ چلانے کی اجازت نہیں ملی۔",
      cameraDeniedHint: "براؤزر میں کیمرے کی اجازت دیں، یا گیلری سے تصویر چنیں۔",
      analyzingTitle: "آپ کے پتے کی جانچ ہو رہی ہے...",
      analyzingSubtitle: "پتے کا رنگ، دھبے اور صحت دیکھی جا رہی ہے۔",
      analyzeAnother: "دوسرا پتا چیک کریں",
      retryPhoto: "صاف تصویر دوبارہ لیں",
      photoTipsTitle: "صاف تصویر لینے کا طریقہ",
      photoTips: [
        "تیز سایے کے بجائے کھلی روشنی میں تصویر لیں۔",
        "فون کو ایک پتے کے قریب اور سیدھا رکھیں۔",
        "دھبے یا خرابی صاف نظر آنی چاہیے۔",
      ],
      poorQualityBadge: {
        blurry: "تصویر دھندلی ہے",
        not_plant: "پودے کی تصویر نہیں",
        low_confidence: "یقین کم ہے",
      },
      poorQualityTitle: "براہ کرم پتے کی صاف تصویر لیں",
      cropLabel: "فصل",
      problemLabel: "نتیجہ",
      healthyStatus: "صحت مند پتا",
      confidenceLabel: "اعتماد",
      severityLabel: "شدت",
      listenResult: "آواز میں سنیں",
      stopListening: "آواز بند کریں",
      loadingAudio: "آواز تیار ہو رہی ہے...",
      treatmentTitle: "اب کیا کرنا چاہیے",
      preventionTitle: "باقی فصل کو کیسے بچائیں",
      safetyTitle: "سپرے کی احتیاط",
      askTitle: "فصل ڈاکٹر سے سوال پوچھیں",
      askSubtitle: "مائیک بٹن دبا کر بولیں یا نیچے لکھ کر پوچھیں۔",
      recordVoice: "آواز میں سوال پوچھیں",
      stopRecording: "بولنے کے بعد دبائیں",
      transcribing: "آپ کی آواز سنی جا رہی ہے...",
      micDenied: "مائیک کی اجازت نہیں ملی۔ آپ نیچے لکھ کر سوال پوچھ سکتے ہیں۔",
      askPlaceholder: "پانی، پھیلاؤ یا دیکھ بھال کے بارے میں پوچھیں...",
      sendQuestion: "پوچھیں",
      thinkingAnswer: "جواب تیار ہو رہا ہے...",
      listenAnswer: "سنیں",
      quickQuestions: [
        "کیا یہ بیماری ساتھ والے پودوں کو لگ سکتی ہے؟",
        "کیا آج کھیت کو پانی دینا چاہیے؟",
        "زرعی افسر کو کب بلائیں؟",
      ],
      recentScansTitle: "پچھلے چیک کیے گئے پتے",
      emptyScansHint: "آپ کے چیک کیے گئے پتے اس فون میں محفوظ رہتے ہیں۔",
      errorOffline: "انٹرنیٹ نہیں ہے۔ نیا پتا چیک کرنے کے لیے انٹرنیٹ چلائیں۔",
      errorGeneric: "اس وقت تصویر کی جانچ نہیں ہو سکی۔",
      retryAction: "دوبارہ کوشش کریں",
      openDiseaseRefBtn: "بیماریوں کی فہرست",
      refVerifiedTitle: "تصدیق شدہ فہرست میں شامل",
      refVerifiedBody: "یہ نتیجہ کسان دوست کی تصدیق شدہ بیماریوں کی فہرست سے میل کھاتا ہے۔",
      refNeedsReviewTitle: "فہرست میں شامل (جانچ باقی ہے)",
      refNeedsReviewBody: "یہ بیماری فہرست میں ہے مگر ابھی اس پر 'جانچ کی ضرورت ہے' درج ہے۔ براہ کرم زرعی افسر سے تصدیق کریں۔",
      refNotVerifiedTitle: "تصدیق شدہ بیماریوں کی فہرست میں شامل نہیں",
      refNotVerifiedBody: "یہ نتیجہ ابھی ہماری تصدیق شدہ بیماریوں کی فہرست میں موجود نہیں ہے۔ کسی بھی قدم سے پہلے زرعی افسر سے ضرور مشورہ کریں۔",
      refGuidanceLabel: "فہرست کا مشورہ",
    },
    water: {
      title: "پانی کا منصوبہ",
      subtitle: "آپ کے ضلع کے موسم اور بخارات کے حساب سے 7 دن کا شیڈول۔",
      estimateNote: "یہ صرف ایک اندازہ ہے — پانی دینے سے پہلے کھیت کی مٹی ہاتھ سے ضرور چیک کریں۔",
      cropLabel: "فصل",
      sowingDateLabel: "بوائی کی تاریخ",
      soilTypeLabel: "زمین کی قسم",
      districtLabel: "ضلع",
      soils: {
        sandy: { label: "ریتلی", hint: "جلد خشک ہوتی ہے" },
        loamy: { label: "میرا", hint: "متوازن نمی" },
        clay: { label: "چکنی", hint: "پانی روکتی ہے" },
      },
      getPlanButton: "7 دن کا منصوبہ دیکھیں",
      refreshButton: "تازہ موسم دیکھیں",
      loadingTitle: "7 دن کا موسم اور پانی کا حساب لایا جا رہا ہے...",
      offlineSavedBanner: "آف لائن موڈ: آخری محفوظ موسم اور پانی کا اندازہ دکھایا جا رہا ہے۔",
      offlineEmpty: "انٹرنیٹ بند ہے اور کوئی موسم محفوظ نہیں۔ اپنے ضلع کا موسم لوڈ کرنے کے لیے ایک بار انٹرنیٹ چلائیں۔",
      errorTitle: "موسم کی معلومات نہیں مل سکیں",
      retryButton: "دوبارہ کوشش کریں",
      calendarTitle: "7 دن کا آبپاشی کیلنڈر (اندازہ)",
      lastUpdatedLabel: "آخری اپ ڈیٹ",
      stageLabel: "فصل کا مرحلہ",
      stages: {
        early: "ابتدائی نشوونما",
        vegetative: "بڑھوتری کا مرحلہ",
        flowering: "پھول / دانہ بننے کا وقت",
        maturity: "پکنے کے قریب",
      },
      irrigateBadge: "پانی دیں",
      skipBadge: "پانی نہ دیں",
      rainLabel: "بارش",
      evapLabel: "پانی کا ضیاع (ET₀)",
      tempLabel: "درجہ حرارت",
      reasons: {
        rain_expected: "بارش متوقع ہے — پانی بچانے کے لیے آج آبپاشی نہ کریں۔",
        heavy_rain: "تیز بارش کا امکان ہے — پانی نہ لگائیں اور نکاسی کا خیال رکھیں۔",
        high_evap_dry: "گرمی اور خشکی سے زمین خشک ہو رہی ہے — پانی دینا بہتر ہے۔",
        soil_moisture_ok: "پچھلی بارش یا پانی سے مٹی میں ابھی نمی موجود ہے۔",
        sandy_dry: "ریتلی زمین جلدی خشک ہوتی ہے — ہلکا پانی لگانا ضروری ہے۔",
        clay_holds: "چکنی زمین میں نمی باقی ہے — اگلے پانی کا انتظار کریں۔",
        harvest_stage: "فصل پکنے کے قریب ہے، اب کم پانی کی ضرورت ہے۔",
      },
      summaryWaterDays: "پانی لگانے کے تجویز کردہ دن",
      summaryNoWaterDays: "اگلے 7 دن میں پانی لگانے کی ضرورت نہیں",
    },
    market: {
      title: "منڈی کے نرخ",
      subtitle: "پاکستان کی منڈیوں میں فصلوں کی قیمتوں کا موازنہ کریں۔",
      adminToggleBtn: "ایڈمن نرخ",
      backToRatesBtn: "نرخ دیکھیں",
      filterCropLabel: "فصل",
      filterMandiLabel: "منڈی",
      allCropsOption: "تمام فصلیں",
      allMandisOption: "تمام منڈیاں",
      demoTag: "ڈیمو ڈیٹا",
      outdatedTag: "پرانا ریٹ (>7 دن)",
      minLabel: "کم از کم",
      maxLabel: "زیادہ سے زیادہ",
      unitLabel: "وزن",
      sourceLabel: "ذریعہ",
      dateLabel: "تاریخ",
      compareTitle: "منڈیوں کا موازنہ",
      compareSubtitle: "ہر منڈی کا تازہ کم و بیش ریٹ",
      trendTitle: "قیمت کا رجحان",
      trendSubtitle: "تاریخ کے حساب سے اتار چڑھاؤ",
      trendNotEnough: "رجحان دیکھنے کے لیے کم از کم 2 تاریخوں والی فصل چنیں۔",
      ratesListTitle: "منڈی کے درج شدہ نرخ",
      emptyRates: "منتخب فصل اور منڈی کے لیے کوئی نرخ نہیں ملے۔",
      loadingRates: "منڈی کے نرخ لوڈ ہو رہے ہیں...",
      offlineBanner: "آف لائن موڈ: آخری محفوظ منڈی نرخ دکھائے جا رہے ہیں۔",
      offlineEmpty: "انٹرنیٹ بند ہے اور کوئی منڈی نرخ محفوظ نہیں ہیں۔",
      errorTitle: "منڈی کے نرخ لوڈ نہیں ہو سکے",
      retryButton: "دوبارہ کوشش کریں",
      pkrUnit: "روپے",
      admin: {
        title: "ایڈمن ریٹ پینل",
        subtitle: "تصدیق شدہ نرخ درج کریں یا CSV فائل اپلوڈ کریں۔",
        claimTitle: "ایڈمن پاس ورڈ سیٹ کریں",
        claimSubtitle: "نرخ محفوظ رکھنے کے لیے پہلی بار ایڈمن پاس ورڈ بنائیں۔",
        loginTitle: "ایڈمن لاگ ان",
        loginSubtitle: "نرخ شامل کرنے یا بدلنے کے لیے پاس ورڈ لکھیں۔",
        passwordLabel: "ایڈمن پاس ورڈ",
        confirmPasswordLabel: "پاس ورڈ کی تصدیق کریں",
        passwordPlaceholder: "کم از کم 6 حروف لکھیں",
        claimBtn: "پاس ورڈ محفوظ کریں",
        loginBtn: "لاگ ان کریں",
        logoutBtn: "لاگ آؤٹ",
        passwordMismatch: "دونوں پاس ورڈ ایک جیسے نہیں ہیں۔",
        passwordTooShort: "پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔",
        singleEntryTitle: "نیا منڈی ریٹ شامل کریں",
        cropLabel: "فصل",
        mandiLabel: "منڈی",
        minPriceLabel: "کم از کم قیمت (روپے)",
        maxPriceLabel: "زیادہ سے زیادہ قیمت (روپے)",
        unitLabel: "وزن",
        sourceLabel: "ذریعہ (مثلاً AMIS پنجاب / مارکیٹ کمیٹی)",
        dateLabel: "تاریخ",
        submitRateBtn: "ریٹ محفوظ کریں",
        rateSavedMsg: "منڈی ریٹ محفوظ ہو گیا۔",
        csvTitle: "CSV فائل سے نرخ اپلوڈ کریں",
        csvHint: "کالم: crop,mandi,minPrice,maxPrice,unit,source,date",
        csvFileBtn: "CSV فائل چنیں",
        csvSampleBtn: "نمونہ CSV بھریں",
        csvPlaceholder: "crop,mandi,minPrice,maxPrice,unit,source,date\nwheat,multan,4400,4650,40 kg,AMIS Punjab,2026-12-10",
        uploadCsvBtn: "CSV چیک اور شامل کریں",
        csvImportedMsg: "CSV نرخ شامل ہو گئے۔",
        deleteRateLabel: "حذف کریں",
        importAmisTitle: "نمونہ ڈیٹا کی وضاحت",
        importAmisHint: "تصدیق شدہ نرخ درج ہونے تک عوامی رپورٹس پر مبنی نمونہ نرخ واضح طور پر ڈیمو ڈیٹا کے طور پر دکھائے جاتے ہیں۔",
      },
    },
    pest: {
      title: "کیڑوں کا الرٹ",
      subtitle: "قریبی کھیتوں میں کیڑوں کے حملے دیکھیں اور محفوظ طریقے سے اطلاع دیں۔",
      privacyBanner: "رازداری محفوظ ہے: صرف تقریباً 5 کلومیٹر کا علاقہ محفوظ کیا جاتا ہے۔ اصل مقام یا ذاتی معلومات کبھی نہیں دکھائی جاتیں۔",
      tabMap: "نقشہ اور الرٹ",
      tabReport: "اطلاع دیں",
      tabAdmin: "ایڈمن جانچ",
      nearbyTitle: "آپ کے ضلع کے قریب خطرات",
      nearbyEmpty: "اس وقت آپ کے ضلع کے 90 کلومیٹر کے اندر کوئی الرٹ درج نہیں ہے۔",
      nearbyDistanceSuffix: "کلومیٹر دور",
      mapTitle: "پاکستان کیڑوں کا نقشہ",
      mapSubtitle: "تصویر اور تفصیل دیکھنے کے لیے نقشے پر کسی بھی نشان کو دبائیں",
      mapLegendApprox: "دائرہ = تقریباً 5 کلومیٹر کا علاقہ",
      resetMapBtn: "اپنے ضلع پر لائیں",
      filterAllCrops: "تمام فصلیں",
      filterDistrictOnly: "صرف میرے قریب",
      statusVerified: "تصدیق شدہ",
      statusUnverified: "غیر تصدیق شدہ",
      demoTag: "ڈیمو ڈیٹا",
      approxAreaLabel: "تقریبی علاقہ (~5 کلومیٹر)",
      reportsListTitle: "تازہ کیڑوں کی رپورٹس",
      emptyReports: "اس فلٹر کے مطابق کوئی رپورٹ نہیں ملی۔",
      loadingReports: "کیڑوں کے الرٹ لوڈ ہو رہے ہیں...",
      offlineBanner: "آف لائن موڈ: آخری محفوظ کیڑوں کے الرٹ دکھائے جا رہے ہیں۔",
      offlineEmpty: "انٹرنیٹ بند ہے اور کوئی الرٹ محفوظ نہیں ہے۔",
      errorTitle: "کیڑوں کے الرٹ لوڈ نہیں ہو سکے",
      retryButton: "دوبارہ کوشش کریں",
      formTitle: "کیڑے کے حملے کی اطلاع دیں",
      formSubtitle: "نئی رپورٹس ایڈمن کی منظوری تک غیر تصدیق شدہ رہتی ہیں۔",
      photoLabel: "کیڑے یا متاثرہ پتے کی تصویر",
      takePhotoBtn: "تصویر لیں",
      uploadPhotoBtn: "گیلری سے چنیں",
      changePhotoBtn: "تصویر بدلیں",
      cropLabel: "متاثرہ فصل",
      districtLabel: "ضلع",
      descriptionLabel: "آپ نے کیا دیکھا؟",
      descriptionPlaceholder: "مثلاً کپاس کے پتوں کے نیچے سفید مکھی، یا سنڈی نئے پتوں کو کھا رہی ہے...",
      gpsBtn: "تقریبی لوکیشن استعمال کریں",
      gpsSetMsg: "تقریبی علاقہ شامل ہو گیا (رازداری کے لیے مقام گول کر دیا گیا ہے)۔",
      gpsDeniedMsg: "لوکیشن کی اجازت نہیں ملی۔ آپ کے منتخب ضلع کا علاقہ استعمال ہوگا۔",
      submitBtn: "رپورٹ جمع کریں",
      submittingBtn: "رپورٹ بھیجی جا رہی ہے...",
      submitSuccess: "رپورٹ جمع ہو گئی اور نقشے پر غیر تصدیق شدہ کے طور پر شامل کر دی گئی۔",
      photoRequiredError: "براہ کرم کیڑے یا متاثرہ فصل کی تصویر لیں یا اپلوڈ کریں۔",
      descriptionRequiredError: "براہ کرم مختصر تفصیل لکھیں (کم از کم 5 حروف)۔",
      offlineSubmitDisabled: "نئی رپورٹ بھیجنے کے لیے انٹرنیٹ چلائیں۔",
      adminTitle: "ایڈمن کیڑوں کی جانچ",
      adminSubtitle: "درست کسان رپورٹس منظور کریں یا غلط اندراج حذف کریں۔",
      adminPendingHeading: "منظوری کی منتظر (غیر تصدیق شدہ)",
      adminApprovedHeading: "تصدیق شدہ الرٹ",
      approveBtn: "منظور کریں",
      deleteBtn: "حذف کریں",
      approvedToast: "رپورٹ تصدیق شدہ کر دی گئی۔",
      deletedToast: "رپورٹ حذف کر دی گئی۔",
      noPendingMsg: "تمام رپورٹس کی جانچ مکمل ہو چکی ہے۔",
    },
    farm: {
      title: "میرا کھیت",
      subtitle: "اپنی زبان، ضلع اور فصلیں کسی بھی وقت تبدیل کریں۔",
      languageSection: "زبان",
      districtSection: "ضلع",
      cropsSection: "بنیادی فصلیں",
      saveButton: "محفوظ کریں",
      savedMessage: "کھیت کی معلومات محفوظ ہو گئیں۔",
      clearHistoryTitle: "محفوظ پتے",
      clearHistoryButton: "محفوظ ریکارڈ صاف کریں",
      clearedMessage: "محفوظ ریکارڈ صاف ہو گیا۔",
      diseaseRefTitle: "بیماریوں کی مستند فہرست",
      diseaseRefSubtitle: "گندم، مکئی، چاول، ٹماٹر اور آلو کی عام بیماریاں دیکھیں یا اپ ڈیٹ کریں۔",
      diseaseRefButton: "بیماریوں کی فہرست کھولیں",
    },
    diseaseRef: {
      title: "بیماریوں کی فہرست",
      subtitle: "گندم، مکئی، چاول، ٹماٹر اور آلو کی عام بیماریاں۔",
      reviewNotice: "جن بیماریوں پر 'جانچ کی ضرورت ہے' لکھا ہے ان کی ابھی انسانی تصدیق باقی ہے۔ فصل ڈاکٹر تصدیق شدہ فہرست سے باہر نتائج کی نشاندہی کرتا ہے۔",
      tabBrowse: "فہرست دیکھیں",
      tabAdmin: "ایڈمن ترمیم",
      allCropsFilter: "تمام 5 فصلیں",
      statusConfirmed: "تصدیق شدہ",
      statusNeedsReview: "جانچ کی ضرورت ہے",
      symptomsLabel: "اہم علامات",
      guidanceLabel: "محفوظ اقدام",
      aliasesLabel: "دیگر / مقامی نام",
      emptyList: "اس فصل کے لیے ابھی کوئی بیماری درج نہیں۔",
      loadingList: "بیماریوں کی فہرست لوڈ ہو رہی ہے...",
      offlineBanner: "آف لائن موڈ: آخری محفوظ بیماریوں کی فہرست دکھائی جا رہی ہے۔",
      offlineEmpty: "انٹرنیٹ بند ہے اور کوئی فہرست محفوظ نہیں ہے۔",
      errorTitle: "بیماریوں کی فہرست لوڈ نہیں ہو سکی",
      retryButton: "دوبارہ کوشش کریں",
      adminTitle: "بیماریوں کی فہرست میں ترمیم",
      adminSubtitle: "نئی بیماریاں شامل کریں، تبدیل کریں یا تصدیق کریں۔",
      addFormTitle: "نئی بیماری شامل کریں",
      editFormTitle: "بیماری کی تفصیل بدلیں",
      cropFieldLabel: "فصل",
      nameFieldLabel: "بیماری کا نام",
      namePlaceholder: "مثلاً گندم کی بھوری کنگی",
      aliasesFieldLabel: "مقامی یا دیگر نام (اختیاری، کوما سے الگ کریں)",
      aliasesPlaceholder: "مثلاً Leaf Rust, کنگی",
      symptomsFieldLabel: "اہم علامات",
      symptomsPlaceholder: "پتوں پر دھبے، پاؤڈر، مرجھانا وغیرہ لکھیں...",
      guidanceFieldLabel: "محفوظ مشورہ",
      guidancePlaceholder: "کھیت کی صفائی اور زرعی افسر سے کب رابطہ کریں...",
      saveEntryBtn: "محفوظ کریں (جانچ باقی)",
      updateEntryBtn: "اپ ڈیٹ کریں (جانچ باقی)",
      cancelEditBtn: "منسوخ کریں",
      confirmEntryBtn: "تصدیق کریں",
      editEntryBtn: "ترمیم",
      deleteEntryBtn: "حذف کریں",
      savedToast: "بیماری کی معلومات محفوظ ہو گئیں (جانچ باقی)۔",
      confirmedToast: "بیماری کی تصدیق مکمل ہو گئی۔",
      deletedToast: "اندراج حذف کر دیا گیا۔",
      offlineAdminDisabled: "ترمیم یا تصدیق کے لیے انٹرنیٹ چلائیں۔",
    },
    firebaseAuth: {
      accountTitle: "کلاؤڈ بیک اپ (گوگل اکاؤنٹ)",
      accountSubtitle: "اپنے کھیت کی تفصیلات محفوظ رکھنے اور کیڑوں کی رپورٹ بھیجنے کے لیے گوگل سے سائن ان کریں۔",
      signInGoogleBtn: "گوگل سے سائن ان کریں",
      signOutBtn: "سائن آؤٹ",
      signedInAs: "سائن ان شدہ اکاؤنٹ",
      cloudSyncedMsg: "آپ کی زبان، ضلع اور فصلیں کلاؤڈ (Firebase) میں محفوظ ہیں۔",
      adminBadge: "تصدیق شدہ ایڈمن",
      adminSignInTitle: "ایڈمن گوگل سائن ان",
      adminSignInSubtitle: "منڈی نرخ، کیڑوں کی منظوری یا بیماریوں کی فہرست بدلنے کے لیے مجاز ایڈمن گوگل اکاؤنٹ سے سائن ان کریں۔",
      notAdminTitle: "ایڈمن اجازت درکار ہے",
      notAdminBody: "آپ گوگل سے سائن ان ہیں، لیکن اس اکاؤنٹ کو ایڈمن اختیارات حاصل نہیں ہیں۔",
      pestSignInTitle: "کیڑے کی رپورٹ بھیجنے کے لیے سائن ان کریں",
      pestSignInBody: "براہ کرم ایک بار گوگل سے سائن ان کریں۔ آپ کا اصل مقام ہمیشہ پوشیدہ رہے گا۔",
      seedDemoRatesBtn: "بنیادی ڈیمو نرخ کلاؤڈ میں محفوظ کریں",
      seedStarterDiseasesBtn: "10 بنیادی بیماریاں کلاؤڈ میں محفوظ کریں",
      seededMsg: "بنیادی ڈیٹا کلاؤڈ میں محفوظ ہو گیا۔",
      photoTooLargeError: "تصویر بہت بڑی ہے۔ براہ کرم قریب سے صاف تصویر دوبارہ لیں۔",
      authPopupError: "گوگل سائن ان ونڈو بند ہو گئی یا بلاک تھی۔ براہ کرم پاپ اپ کی اجازت دے کر دوبارہ کوشش کریں۔",
    },
    confidenceValues: {
      High: "زیادہ",
      Medium: "درمیانہ",
      Low: "کم",
    },
    severityValues: {
      None: "کوئی نہیں",
      Mild: "ہلکی",
      Moderate: "درمیانی",
      Severe: "شدید",
    },
  },
  ps: {
    appName: "کسان دوست",
    tagline: "ستاسو د کرنې مرستندوی",
    offlineBanner: "انټرنیټ نشته. مخکینۍ خوندي شوې پاڼې لاندې وګورئ.",
    backLabel: "شاته",
    navHome: "کور",
    navDoctor: "د فصل ډاکټر",
    navWater: "اوبه",
    navPrices: "نرخونه",
    navAlerts: "خبرتیاوې",
    navFarm: "زما پټی",
    onboarding: {
      welcomeTitle: "السلام علیکم بزګر وروره!",
      welcomeSubtitle: "په ۳ اسانه ګامونو کې کسان دوست چمتو کړئ.",
      stepLanguage: "خپله ژبه وټاکئ",
      stepDistrict: "ستاسو پټی په کومه ولسوالۍ/ضلع کې دی؟",
      stepCrops: "تاسو کوم فصلونه کرئ؟",
      stepCount: "ګام",
      searchDistrictPlaceholder: "خپله ضلع ولټوئ...",
      customDistrictLabel: "یا خپله ضلع ولیکئ",
      customDistrictPlaceholder: "لکه چارسده، سوات، بنو",
      selectCropsHint: "یو یا څو مهم فصلونه وټاکئ",
      nextButton: "مخکې لاړ شئ",
      backButton: "شاته",
      finishButton: "کسان دوست پیل کړئ",
      selectDistrictError: "مهرباني وکړئ خپله ضلع وټاکئ یا ولیکئ.",
      selectCropError: "مهرباني وکړئ لږ تر لږه یو فصل وټاکئ.",
    },
    home: {
      greetingPrefix: "سلام",
      farmContextEmpty: "د ضلع او فصلونو لپاره زما پټی کېکاږئ",
      editFarm: "بدلون",
      primaryTitle: "ناروغه پاڼه همدا اوس وګورئ",
      primarySubtitle: "په رڼا ورځ کې د پاڼې نږدې انځور واخلئ او مشوره واورئ.",
      openDoctorBtn: "د فصل ډاکټر پرانیزئ",
      toolsHeading: "د کرنې وسایل",
      cards: {
        crop_doctor: {
          title: "د فصل ډاکټر",
          subtitle: "انځور او غږیزه مشوره",
          status: "چمتو دی",
        },
        water_planner: {
          title: "د اوبو پلان",
          subtitle: "د ۷ ورځو د اوبخور مهالویش",
          status: "چمتو دی",
        },
        market_prices: {
          title: "د منډۍ نرخونه",
          subtitle: "نږدې منډیو بیې",
          status: "چمتو دی",
        },
        pest_alerts: {
          title: "د حشراتو خبرتیا",
          subtitle: "د نږدې پټو خبرداری",
          status: "چمتو دی",
        },
      },
      upcomingModal: {
        badge: "راتلونکی پلان",
        descriptionWater: "ستاسو له تایید وروسته به د اوبو پلان ستاسو د سیمې د هوا له مخې د ۷ ورځو د اوبخور مهالویش وښيي.",
        descriptionMarket: "ستاسو له تایید وروسته به د منډۍ نرخونه نږدې بازارونو بیې او بدلون وښيي.",
        descriptionPest: "ستاسو له تایید وروسته به د حشراتو خبرتیا په نقشه کې پرته له شخصي معلوماتو نږدې خطرونه وښيي.",
        ctaTryDoctor: "د فصل ډاکټر پرانیزئ",
        close: "بندول",
      },
    },
    doctor: {
      title: "د فصل ډاکټر",
      subtitle: "په روښانه رڼا کې د یوې پاڼې صفا انځور واخلئ.",
      takePhoto: "انځور واخلئ",
      uploadPhoto: "له ګالري انځور واخلئ",
      samplesLabel: "یا بېلګه پاڼه وازمویئ:",
      cameraCaptureTitle: "کیمره پاڼې ته ونیسئ",
      cameraSnap: "انځور واخلئ",
      cameraCancel: "لغوه کول",
      cameraDenied: "کیمرې ته اجازه ورنه کړل شوه.",
      cameraDeniedHint: "په براوزر کې د کیمرې اجازه ورکړئ، یا له ګالري انځور واخلئ.",
      analyzingTitle: "ستاسو د پاڼې معاینه روانه ده...",
      analyzingSubtitle: "د پاڼې رنګ، داغونه او روغتیا کتل کیږي.",
      analyzeAnother: "بله پاڼه وګورئ",
      retryPhoto: "صفا انځور واخلئ",
      photoTipsTitle: "د صفا انځور لارښوونې",
      photoTips: [
        "په روښانه ورځ رڼا کې انځور واخلئ، په سیوري کې مه کوئ.",
        "موبایل یوې پاڼې ته نږدې او کلک ونیسئ.",
        "داغونه یا زیان باید صفا ښکاره شي.",
      ],
      poorQualityBadge: {
        blurry: "انځور تت دی",
        not_plant: "د بوټي انځور نه دی",
        low_confidence: "باور کم دی",
      },
      poorQualityTitle: "مهرباني وکړئ د پاڼې صفا انځور واخلئ",
      cropLabel: "فصل",
      problemLabel: "پایلې",
      healthyStatus: "روغه پاڼه",
      confidenceLabel: "باور",
      severityLabel: "شدت",
      listenResult: "په غږ واورئ",
      stopListening: "غږ بند کړئ",
      loadingAudio: "غږ چمتو کیږي...",
      treatmentTitle: "اوس څه وکړئ",
      preventionTitle: "نږدې فصل څنګه وساتئ",
      safetyTitle: "د دوا شیندلو احتیاط",
      askTitle: "له ډاکټر پوښتنه وکړئ",
      askSubtitle: "مایک تڼۍ کېکاږئ او پوښتنه وکړئ، یا لاندې ولیکئ.",
      recordVoice: "په غږ پوښتنه وکړئ",
      stopRecording: "کله مو چې خبرې خلاصې شوې کېکاږئ",
      transcribing: "ستاسو غږ اوریدل کیږي...",
      micDenied: "مایک ته اجازه نشته. تاسو کولی شئ لاندې خپله پوښتنه ولیکئ.",
      askPlaceholder: "د اوبو، خپریدو یا پاملرنې په اړه وپوښتئ...",
      sendQuestion: "وپوښتئ",
      thinkingAnswer: "ځواب چمتو کیږي...",
      listenAnswer: "واورئ",
      quickQuestions: [
        "ایا دا ناروغي نږدې بوټو ته خپریدای شي؟",
        "ایا نن پټي ته اوبه ورکړم؟",
        "کله باید کرنیز افسر ته زنګ ووهم؟",
      ],
      recentScansTitle: "وروستۍ کتل شوې پاڼې",
      emptyScansHint: "ستاسو کتل شوې پاڼې په دې موبایل کې خوندي پاتې کیږي.",
      errorOffline: "انټرنیټ نشته. د نوې پاڼې د کتلو لپاره انټرنیټ چالان کړئ.",
      errorGeneric: "دا مهال انځور ونه کتل شو.",
      retryAction: "بیا هڅه وکړئ",
      openDiseaseRefBtn: "د ناروغیو لارښود",
      refVerifiedTitle: "په تایید شوي لېست کې شامل دی",
      refVerifiedBody: "دا پایله د کسان دوست د ناروغیو له تایید شوي لېست سره سمون لري.",
      refNeedsReviewTitle: "دا برخه لا بیاکتنې ته اړتیا لري",
      refNeedsReviewBody: "دا ناروغي په لېست کې شته خو تر اوسه 'بیاکتنې ته اړتیا لري' نښه شوې ده. مهرباني وکړئ له کرنیز افسر سره یې تایید کړئ.",
      refNotVerifiedTitle: "په تایید شوي لېست کې نشته",
      refNotVerifiedBody: "دا پایله لا زموږ د ناروغیو په تایید شوي لېست کې نشته. د کوم اقدام مخکې له کرنیز افسر سره مشوره وکړئ.",
      refGuidanceLabel: "د لېست لارښوونه",
    },
    water: {
      title: "د اوبو پلان",
      subtitle: "ستاسو د ضلع د هوا او تبخیر له مخې د ۷ ورځو د اوبو مهالویش.",
      estimateNote: "دا یوازې یو اټکل دی — د اوبو ورکولو مخکې د پټي خاوره په لاس خامخا وګورئ.",
      cropLabel: "فصل",
      sowingDateLabel: "د کرلو نېټه",
      soilTypeLabel: "د خاورې ډول",
      districtLabel: "ضلع",
      soils: {
        sandy: { label: "شګلنه", hint: "ژر وچېږي" },
        loamy: { label: "منځنۍ (لوم)", hint: "متوازنه لمدبل" },
        clay: { label: "خټینه", hint: "اوبه ساتي" },
      },
      getPlanButton: "د ۷ ورځو پلان وګورئ",
      refreshButton: "تازه هوا وګورئ",
      loadingTitle: "د ۷ ورځو هوا او د اوبو اړتیا راوړل کېږي...",
      offlineSavedBanner: "آفلاین حالت: وروستۍ خوندي شوې هوا او د اوبو اټکل ښودل کېږي.",
      offlineEmpty: "انټرنیټ نشته او مخکینی پلان خوندي شوی نه دی. د هوا د راوړلو لپاره یو ځل انټرنیټ چالان کړئ.",
      errorTitle: "د هوا معلومات ترلاسه نه شول",
      retryButton: "بیا هڅه وکړئ",
      calendarTitle: "د ۷ ورځو د اوبخور مهالویش (اټکل)",
      lastUpdatedLabel: "وروستی تازه والی",
      stageLabel: "د فصل پړاو",
      stages: {
        early: "لومړنۍ وده",
        vegetative: "د ودې پړاو",
        flowering: "ګل / دانه نیولو وخت",
        maturity: "پخېدو ته نږدې",
      },
      irrigateBadge: "اوبه ورکړئ",
      skipBadge: "اوبه مه ورکوئ",
      rainLabel: "باران",
      evapLabel: "د اوبو ضایع (ET₀)",
      tempLabel: "تودوخه",
      reasons: {
        rain_expected: "باران تمه کېږي — د اوبو سپما لپاره مه اوبوئ.",
        heavy_rain: "د تېز باران اټکل شته — اوبه مه ورکوئ او لښتي صفا وساتئ.",
        high_evap_dry: "وچه او ګرمه هوا خاوره ژر وچوي — اوبه ورکول ښه دي.",
        soil_moisture_ok: "د وروستي باران یا اوبو له امله خاوره لا لنده ده.",
        sandy_dry: "شګلنه خاوره ژر وچېږي — لږې اوبه ورکول اړین دي.",
        clay_holds: "خټینه خاوره اوبه ساتي — تر بل اوبخور پورې صبر وکړئ.",
        harvest_stage: "فصل پخېدو ته نږدې دی او اوس لږو اوبو ته اړتیا لري.",
      },
      summaryWaterDays: "د اوبخور وړاندیز شوې ورځې",
      summaryNoWaterDays: "په راتلونکو ۷ ورځو کې اوبو ته اړتیا نشته",
    },
    market: {
      title: "د منډۍ نرخونه",
      subtitle: "د پاکستان په بېلابېلو منډیو کې د فصلونو بیې پرتله کړئ.",
      adminToggleBtn: "اداره / نرخونه",
      backToRatesBtn: "نرخونه وګورئ",
      filterCropLabel: "فصل",
      filterMandiLabel: "منډۍ",
      allCropsOption: "ټول فصلونه",
      allMandisOption: "ټولې منډۍ",
      demoTag: "ډیمو ډیټا",
      outdatedTag: "زوړ نرخ (>۷ ورځې)",
      minLabel: "لږ تر لږه",
      maxLabel: "تر ټولو لوړ",
      unitLabel: "وزن",
      sourceLabel: "سرچینه",
      dateLabel: "نېټه",
      compareTitle: "د منډیو پرتله",
      compareSubtitle: "په هره منډۍ کې وروستۍ لږ او لوړه بیه",
      trendTitle: "د بیې بدلون",
      trendSubtitle: "د نېټې له مخې د نرخونو پورته او ښکته کېدل",
      trendNotEnough: "د کرښې لیدو لپاره د ۲ یا ډېرو نېټو فصل وټاکئ.",
      ratesListTitle: "ثبت شوي د منډۍ نرخونه",
      emptyRates: "د ټاکل شوي فصل او منډۍ لپاره کوم نرخ ونه موندل شو.",
      loadingRates: "د منډۍ نرخونه راوړل کېږي...",
      offlineBanner: "آفلاین حالت: وروستي خوندي شوي نرخونه ښودل کېږي.",
      offlineEmpty: "انټرنیټ نشته او مخکیني نرخونه خوندي نه دي.",
      errorTitle: "د منډۍ نرخونه ترلاسه نه شول",
      retryButton: "بیا هڅه وکړئ",
      pkrUnit: "روپۍ",
      admin: {
        title: "د نرخونو اداري برخه",
        subtitle: "تایید شوي نرخونه دننه کړئ یا CSV فایل پورته کړئ.",
        claimTitle: "لومړی اداري پټنوم وټاکئ",
        claimSubtitle: "د نرخونو د خوندي ساتلو لپاره اداري پټنوم جوړ کړئ.",
        loginTitle: "اداري ننوتل",
        loginSubtitle: "د نرخونو اضافه کولو یا بدلولو لپاره پټنوم ولیکئ.",
        passwordLabel: "اداري پټنوم",
        confirmPasswordLabel: "پټنوم تایید کړئ",
        passwordPlaceholder: "لږ تر لږه ۶ توري ولیکئ",
        claimBtn: "پټنوم خوندي کړئ",
        loginBtn: "ننوتل",
        logoutBtn: "وتل",
        passwordMismatch: "پټنومونه سره یو شان نه دي.",
        passwordTooShort: "پټنوم باید لږ تر لږه ۶ توري ولري.",
        singleEntryTitle: "نوی د منډۍ نرخ اضافه کړئ",
        cropLabel: "فصل",
        mandiLabel: "منډۍ",
        minPriceLabel: "لږ تر لږه بیه (روپۍ)",
        maxPriceLabel: "لوړه بیه (روپۍ)",
        unitLabel: "وزن",
        sourceLabel: "سرچینه (لکه AMIS پنجاب / مارکیټ کمیټي)",
        dateLabel: "نېټه",
        submitRateBtn: "نرخ خوندي کړئ",
        rateSavedMsg: "د منډۍ نرخ خوندي شو.",
        csvTitle: "د CSV له لارې نرخونه پورته کړئ",
        csvHint: "ستنې: crop,mandi,minPrice,maxPrice,unit,source,date",
        csvFileBtn: "CSV فایل وټاکئ",
        csvSampleBtn: "بېلګه CSV ډکه کړئ",
        csvPlaceholder: "crop,mandi,minPrice,maxPrice,unit,source,date\nwheat,multan,4400,4650,40 kg,AMIS Punjab,2026-12-10",
        uploadCsvBtn: "CSV وګورئ او اضافه کړئ",
        csvImportedMsg: "د CSV نرخونه اضافه شول.",
        deleteRateLabel: "پاکول",
        importAmisTitle: "د بېلګه معلوماتو یادونه",
        importAmisHint: "تر هغه چې تایید شوي نرخونه نه وي داخل شوي، د عامه راپورونو پر بنسټ بېلګه نرخونه په روښانه توګه د ډیمو ډیټا په نوم ښودل کېږي.",
      },
    },
    pest: {
      title: "د حشراتو خبرتیا",
      subtitle: "نږدې پټو کې د حشراتو خطر وګورئ او په خوندي ډول راپور ورکړئ.",
      privacyBanner: "محرمیت خوندي دی: یوازې نږدې شاوخوا سیمه (~۵ کیلومتره) ساتل کېږي. دقیق ځای او شخصي معلومات هیڅکله نه ښودل کېږي.",
      tabMap: "نقشه او خبرتیاوې",
      tabReport: "راپور ورکړئ",
      tabAdmin: "اداري کتنه",
      nearbyTitle: "ستاسو ضلع ته نږدې خبرداري",
      nearbyEmpty: "دا مهال ستاسو د ضلع په ۹۰ کیلومترۍ کې د حشراتو کوم راپور نشته.",
      nearbyDistanceSuffix: "کیلومتره لرې",
      mapTitle: "د پاکستان د حشراتو نقشه",
      mapSubtitle: "د انځور او تفصیل لیدو لپاره په نښه یا سیوري شوې سیمه کلیک وکړئ",
      mapLegendApprox: "سیوري شوې دایره = ~۵ کیلومتره نږدې سیمه",
      resetMapBtn: "زما ضلع ته راوستل",
      filterAllCrops: "ټول فصلونه",
      filterDistrictOnly: "یوازې زما نږدې",
      statusVerified: "تایید شوی",
      statusUnverified: "ناتایید شوی",
      demoTag: "ډیمو ډیټا",
      approxAreaLabel: "نږدې سیمه (~۵ کیلومتره)",
      reportsListTitle: "د حشراتو وروستي راپورونه",
      emptyReports: "د دې فلټر سره سم کوم راپور ونه موندل شو.",
      loadingReports: "د حشراتو خبرتیاوې راوړل کېږي...",
      offlineBanner: "آفلاین حالت: وروستۍ خوندي شوې خبرتیاوې ښودل کېږي.",
      offlineEmpty: "انټرنیټ نشته او کومه خبرتیا خوندي نه ده.",
      errorTitle: "د حشراتو خبرتیاوې ترلاسه نه شوې",
      retryButton: "بیا هڅه وکړئ",
      formTitle: "د حشراتو د برید راپور ورکړئ",
      formSubtitle: "نوي راپورونه د اداري کتنې تر وخته ناتایید شوي پاتې کېږي.",
      photoLabel: "د حشراتو یا زیانمنې پاڼې انځور",
      takePhotoBtn: "انځور واخلئ",
      uploadPhotoBtn: "له ګالري پورته کړئ",
      changePhotoBtn: "انځور بدل کړئ",
      cropLabel: "زیانمن شوی فصل",
      districtLabel: "ضلع",
      descriptionLabel: "تاسو څه ولیدل؟",
      descriptionPlaceholder: "لکه د پنبې د پاڼو لاندې سپینه مچۍ، یا چینجي نوې پاڼې خوري...",
      gpsBtn: "نږدې GPS سیمه وکاروئ",
      gpsSetMsg: "نږدې سیمه اضافه شوه (د محرمیت لپاره موقعیت گرد شوی دی).",
      gpsDeniedMsg: "د موقعیت اجازه رد شوه. پر ځای به ستاسو ټاکل شوې ضلع وکارول شي.",
      submitBtn: "راپور ولېږئ",
      submittingBtn: "راپور لېږل کېږي...",
      submitSuccess: "راپور ثبت شو او په نقشه کې د ناتایید شوي په توګه اضافه شو.",
      photoRequiredError: "مهرباني وکړئ د حشراتو یا فصل انځور واخلئ یا پورته کړئ.",
      descriptionRequiredError: "مهرباني وکړئ لنډ وضاحت ولیکئ (لږ تر لږه ۵ توري).",
      offlineSubmitDisabled: "د نوي راپور لېږلو لپاره انټرنیټ چالان کړئ.",
      adminTitle: "اداري د حشراتو کتنه",
      adminSubtitle: "د بزګرانو رښتیني راپورونه تایید کړئ یا ناسم راپورونه پاک کړئ.",
      adminPendingHeading: "د تایید په تمه (ناتایید شوی)",
      adminApprovedHeading: "تایید شوې خبرتیاوې",
      approveBtn: "تایید کړئ",
      deleteBtn: "پاکول",
      approvedToast: "راپور تایید شوی وګڼل شو.",
      deletedToast: "راپور پاک شو.",
      noPendingMsg: "ټول اوسني راپورونه کتل شوي دي.",
    },
    farm: {
      title: "زما پټی",
      subtitle: "خپله ژبه، ضلع او فصلونه هر وخت بدلولی شئ.",
      languageSection: "ژبه",
      districtSection: "ضلع",
      cropsSection: "مهم فصلونه",
      saveButton: "خوندي کول",
      savedMessage: "د پټي معلومات خوندي شول.",
      clearHistoryTitle: "خوندي شوې پاڼې",
      clearHistoryButton: "خوندي ریکارډ پاک کړئ",
      clearedMessage: "خوندي ریکارډ پاک شو.",
      diseaseRefTitle: "د فصلونو د ناروغیو لېست",
      diseaseRefSubtitle: "د غنمو، جوارو، وریجو، ټماټرو او الوګانو عامې ناروغۍ وګورئ یا سمې کړئ.",
      diseaseRefButton: "د ناروغیو لېست پرانیزئ",
    },
    diseaseRef: {
      title: "د ناروغیو لارښود",
      subtitle: "د غنمو، جوارو، وریجو، ټماټرو او الوګانو عامې ناروغۍ.",
      reviewNotice: "کومې ناروغۍ چې 'بیاکتنې ته اړتیا لري' نښه شوي، تر اوسه د انسان لخوا تایید شوې نه دي. د فصل ډاکټر هغه پایلې په ګوته کوي چې په تایید شوي لېست کې نه وي.",
      tabBrowse: "د ناروغیو لېست",
      tabAdmin: "اداري سمون",
      allCropsFilter: "ټول ۵ فصلونه",
      statusConfirmed: "تایید شوی",
      statusNeedsReview: "بیاکتنې ته اړتیا لري",
      symptomsLabel: "مهمې نښې",
      guidanceLabel: "خوندي اقدام",
      aliasesLabel: "نور / سیمه ییز نومونه",
      emptyList: "د دې فصل لپاره لا کومه ناروغي نه ده ثبت شوې.",
      loadingList: "د ناروغیو لېست راوړل کېږي...",
      offlineBanner: "آفلاین حالت: وروستی خوندي شوی د ناروغیو لېست ښودل کېږي.",
      offlineEmpty: "انټرنیټ نشته او کوم لېست خوندي شوی نه دی.",
      errorTitle: "د ناروغیو لېست ترلاسه نه شو",
      retryButton: "بیا هڅه وکړئ",
      adminTitle: "د ناروغیو لېست اداره کول",
      adminSubtitle: "ناروغۍ اضافه کړئ، سمې کړئ یا یې تایید کړئ.",
      addFormTitle: "نوې ناروغي اضافه کړئ",
      editFormTitle: "د ناروغۍ معلومات بدل کړئ",
      cropFieldLabel: "فصل",
      nameFieldLabel: "د ناروغۍ نوم",
      namePlaceholder: "لکه د غنمو پاڼو زنګ",
      aliasesFieldLabel: "سیمه ییز یا نور نومونه (اختیاري، په کامه جلا کړئ)",
      aliasesPlaceholder: "لکه Leaf Rust, زنګ",
      symptomsFieldLabel: "مهمې نښې",
      symptomsPlaceholder: "د پاڼو داغونه، دوړه، وچېدل وغیره ولیکئ...",
      guidanceFieldLabel: "خوندي مشوره",
      guidancePlaceholder: "د پټي پاکوالی او کله کرنیز افسر ته مراجعه وشي...",
      saveEntryBtn: "خوندي کړئ (بیاکتنې ته اړتیا لري)",
      updateEntryBtn: "تازه کړئ (بیاکتنې ته اړتیا لري)",
      cancelEditBtn: "لغوه کول",
      confirmEntryBtn: "تایید کړئ",
      editEntryBtn: "سمون",
      deleteEntryBtn: "پاکول",
      savedToast: "د ناروغۍ معلومات خوندي شول (بیاکتنې ته اړتیا لري).",
      confirmedToast: "دا ناروغي تایید شوه.",
      deletedToast: "ناروغي له لېست پاکه شوه.",
      offlineAdminDisabled: "د سمون یا تایید لپاره انټرنیټ چالان کړئ.",
    },
    firebaseAuth: {
      accountTitle: "کلاوډ خوندي کول (ګوګل اکاونټ)",
      accountSubtitle: "د خپل پټي معلوماتو خوندي ساتلو او د حشراتو راپور لېږلو لپاره په ګوګل ننوځئ.",
      signInGoogleBtn: "په ګوګل ننوځئ",
      signOutBtn: "وتل",
      signedInAs: "ننوتی اکاونټ",
      cloudSyncedMsg: "ستاسو ژبه، ضلع او فصلونه په کلاوډ (Firebase) کې خوندي دي.",
      adminBadge: "تایید شوی اډمین",
      adminSignInTitle: "د اډمین ګوګل ننوتل",
      adminSignInSubtitle: "د نرخونو، راپورونو تایید یا د ناروغیو لېست بدلولو لپاره په مجاز اډمین ګوګل اکاونټ ننوځئ.",
      notAdminTitle: "د اډمین اجازه پکار ده",
      notAdminBody: "ستاسو ګوګل اکاونټ ننوتی دی، خو د دې برخې لپاره د اډمین اجازه نلري.",
      pestSignInTitle: "د حشراتو راپور لپاره ننوځئ",
      pestSignInBody: "مهرباني وکړئ یو ځل په ګوګل ننوځئ. ستاسو دقیق ځای به تل پټ پاتې وي.",
      seedDemoRatesBtn: "لومړني ډیمو نرخونه کلاوډ ته پورته کړئ",
      seedStarterDiseasesBtn: "۱۰ لومړنۍ ناروغۍ کلاوډ ته پورته کړئ",
      seededMsg: "لومړني معلومات په کلاوډ کې خوندي شول.",
      photoTooLargeError: "انځور ډېر لوی دی. مهرباني وکړئ نږدې صفا انځور واخلئ.",
      authPopupError: "د ګوګل ننوتلو کړکۍ بنده شوه یا بندیز پرې و. مهرباني وکړئ پاپ اپ خلاص کړئ او بیا هڅه وکړئ.",
    },
    confidenceValues: {
      High: "لوړ",
      Medium: "منځنی",
      Low: "کم",
    },
    severityValues: {
      None: "هیڅ نه",
      Mild: "لږ",
      Moderate: "منځنی",
      Severe: "سخت",
    },
  },
};
