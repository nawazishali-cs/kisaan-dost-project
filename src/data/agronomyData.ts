import type { Language, SoilNutrientLevel } from "../types/kisan";

export interface CropFertilizerSpec {
  cropId: string;
  // Standard recommended nutrient dose in kg per acre (PARC / NARC / Punjab Agri Dept guidelines)
  nKgPerAcre: number;
  pKgPerAcre: number;
  kKgPerAcre: number;
  sourceLabel: Record<Language, string>;
  splits: Array<{
    stage: Record<Language, string>;
    timing: Record<Language, string>;
    nShare: number; // fraction of Urea/N
    pShare: number; // fraction of DAP/P
    kShare: number; // fraction of SOP/K
    tip: Record<Language, string>;
  }>;
}

export const CROP_FERTILIZER_SPECS: Record<string, CropFertilizerSpec> = {
  wheat: {
    cropId: "wheat",
    nKgPerAcre: 52,
    pKgPerAcre: 34,
    kKgPerAcre: 25,
    sourceLabel: {
      en: "PARC / Punjab Agri Dept standard irrigated wheat dose",
      ur: "پی اے آر سی / محکمہ زراعت پنجاب کی آبپاش گندم کی سفارش",
      ps: "د PARC / کرنې ادارې د اوبیزو غنمو معیاري سپارښتنه",
    },
    splits: [
      {
        stage: { en: "At Sowing (Basal)", ur: "بوائی کے وقت", ps: "د کرلو پر مهال" },
        timing: { en: "Day 0", ur: "دن 0", ps: "ورځ 0" },
        nShare: 0.35,
        pShare: 1.0,
        kShare: 1.0,
        tip: {
          en: "Apply all DAP & SOP plus first Urea/DAP nitrogen in seedbed before sowing.",
          ur: "بوائی سے پہلے پوری ڈی اے پی، پوٹاش اور پہلی نائٹروجن کھاد زمین میں ملا دیں۔",
          ps: "له کرلو مخکې ټول DAP او پوټاش د نایټروجن له لومړۍ برخې سره په خاوره کې ورکړئ.",
        },
      },
      {
        stage: { en: "1st Irrigation (Crown Root)", ur: "پہلے پانی پر (20-25 دن)", ps: "لومړی اوبو خور (20-25 ورځې)" },
        timing: { en: "20–25 days after sowing", ur: "بوائی کے 20 تا 25 دن بعد", ps: "له کرلو 20 تر 25 ورځې وروسته" },
        nShare: 0.4,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Broadcast top-dress Urea evenly before first irrigation for strong tillering.",
          ur: "پہلے پانی سے پہلے یوریا چھٹا کریں تاکہ پودے زیادہ شاخیں نکالیں۔",
          ps: "له لومړي اوبو خور مخکې یوریا وشیندئ ترڅو بوټي ډېرې څانګې وکړي.",
        },
      },
      {
        stage: { en: "2nd–3rd Irrigation (Booting)", ur: "دوسرے یا تیسرے پانی پر (45-55 دن)", ps: "دویم یا دریم اوبو خور (45-55 ورځې)" },
        timing: { en: "45–55 days after sowing", ur: "بوائی کے 45 تا 55 دن بعد", ps: "له کرلو 45 تر 55 ورځې وروسته" },
        nShare: 0.25,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Apply remaining Urea before booting; avoid late excess nitrogen to prevent rust & lodging.",
          ur: "سٹا نکلنے سے پہلے باقی یوریا ڈالیں؛ دیر سے زیادہ یوریا کنگی اور فصل گرنے کا خطرہ بڑھاتی ہے۔",
          ps: "د وږي راوتلو مخکې پاتې یوریا واچوئ؛ ناوخته ډېره یوریا د زنګ او لوېدو خطر زیاتوي.",
        },
      },
    ],
  },
  cotton: {
    cropId: "cotton",
    nKgPerAcre: 60,
    pKgPerAcre: 30,
    kKgPerAcre: 25,
    sourceLabel: {
      en: "CCRI Multan / Punjab Agri Dept cotton recommendation",
      ur: "سی سی آر آئی ملتان / محکمہ زراعت کی کپاس کی سفارش",
      ps: "د CCRI ملتان د پنبې معیاري سرې سپارښتنه",
    },
    splits: [
      {
        stage: { en: "At Sowing (Basal)", ur: "بوائی کے وقت", ps: "د کرلو پر مهال" },
        timing: { en: "Day 0", ur: "دن 0", ps: "ورځ 0" },
        nShare: 0.25,
        pShare: 1.0,
        kShare: 0.5,
        tip: {
          en: "Mix all DAP and half SOP into bed furrows before planting.",
          ur: "بوائی کے وقت ساری ڈی اے پی اور آدھی پوٹاش کھیلوں میں ڈالیں۔",
          ps: "د کرلو پر مهال ټول DAP او نیمايي پوټاش په پټیو کې واچوئ.",
        },
      },
      {
        stage: { en: "Squaring Stage", ur: "پھول و ڈوڈی کی شروعات (35-45 دن)", ps: "د غوټیو پړاو (35-45 ورځې)" },
        timing: { en: "35–45 days after sowing", ur: "بوائی کے 35 تا 45 دن بعد", ps: "له کرلو 35 تر 45 ورځې وروسته" },
        nShare: 0.4,
        pShare: 0,
        kShare: 0.5,
        tip: {
          en: "Apply Urea and remaining SOP with irrigation as squares appear.",
          ur: "ڈوڈی بنتے وقت پانی کے ساتھ یوریا اور باقی پوٹاش دیں۔",
          ps: "د غوټیو په وخت کې له اوبو سره یوریا او پاتې پوټاش ورکړئ.",
        },
      },
      {
        stage: { en: "Peak Flowering", ur: "بھرپور پھول اور ٹینڈے (65-75 دن)", ps: "د ګلانو او غوزو پړاو (65-75 ورځې)" },
        timing: { en: "65–75 days after sowing", ur: "بوائی کے 65 تا 75 دن بعد", ps: "له کرلو 65 تر 75 ورځې وروسته" },
        nShare: 0.35,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Complete final Urea split by early boll formation; excess late nitrogen attracts whiteflies.",
          ur: "ٹینڈے بننے کے آغاز تک آخری یوریا مکمل کریں؛ دیر سے زیادہ یوریا سفید مکھی کو دعوت دیتی ہے۔",
          ps: "د غوزو تر پیل پورې وروستۍ یوریا بشپړه کړئ؛ ناوخته ډېره یوریا سپین مچ زیاتوي.",
        },
      },
    ],
  },
  rice: {
    cropId: "rice",
    nKgPerAcre: 55,
    pKgPerAcre: 28,
    kKgPerAcre: 25,
    sourceLabel: {
      en: "Rice Research Institute Kala Shah Kaku baseline",
      ur: "رائس ریسرچ انسٹیٹیوٹ کالا شاہ کاکو کی سفارش",
      ps: "د وریجو څېړنیز مرکز معیاري سپارښتنه",
    },
    splits: [
      {
        stage: { en: "Before Transplanting", ur: "پنیری لگانے سے پہلے (کدو)", ps: "د نهال ایښودلو مخکې" },
        timing: { en: "Day 0", ur: "دن 0", ps: "ورځ 0" },
        nShare: 0.34,
        pShare: 1.0,
        kShare: 1.0,
        tip: {
          en: "Incorporate full DAP & SOP and one-third nitrogen during final puddling.",
          ur: "آخری کدو کے وقت پوری ڈی اے پی، پوٹاش اور تہائی یوریا مٹی میں ملائیں۔",
          ps: "د پټي چمتو کولو پر مهال ټول DAP، پوټاش او دریمه برخه یوریا ورکړئ.",
        },
      },
      {
        stage: { en: "Active Tillering", ur: "شاخیں نکلنے پر (25-30 دن)", ps: "د څانګو پړاو (25-30 ورځې)" },
        timing: { en: "25–30 days after transplant", ur: "منتقلی کے 25 تا 30 دن بعد", ps: "له کښېنولو 25 تر 30 ورځې وروسته" },
        nShare: 0.33,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Drain excess standing water slightly, broadcast Urea, and keep soil moist.",
          ur: "فالتو کھڑا پانی کچھ کم کر کے یوریا ڈالیں تاکہ ضائع نہ ہو۔",
          ps: "اضافي اوبه لږ کمې کړئ او یوریا په مساوي ډول وشیندئ.",
        },
      },
      {
        stage: { en: "Panicle Initiation", ur: "سٹا بننے کی ابتدا (45-50 دن)", ps: "د وږو پیل (45-50 ورځې)" },
        timing: { en: "45–50 days after transplant", ur: "منتقلی کے 45 تا 50 دن بعد", ps: "له کښېنولو 45 تر 50 ورځې وروسته" },
        nShare: 0.33,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Apply final Urea split carefully; over-fertilizing increases Rice Blast risk.",
          ur: "آخری قسط احتیاط سے دیں؛ زیادہ یوریا دھان میں بلاسٹ بیماری بڑھا سکتی ہے۔",
          ps: "وروستۍ یوریا په احتیاط ورکړئ؛ زیاته یوریا د بلاسټ ناروغي زیاتوي.",
        },
      },
    ],
  },
  maize: {
    cropId: "maize",
    nKgPerAcre: 70,
    pKgPerAcre: 36,
    kKgPerAcre: 25,
    sourceLabel: {
      en: "MMRI Yousafwala / NARC hybrid maize recommendation",
      ur: "ایم ایم آر آئی یوسف والا / این اے آر سی ہائبرڈ مکئی سفارش",
      ps: "د NARC د هایبرډ جوارو معیاري سپارښتنه",
    },
    splits: [
      {
        stage: { en: "At Sowing", ur: "بوائی کے وقت", ps: "د کرلو پر مهال" },
        timing: { en: "Day 0", ur: "دن 0", ps: "ورځ 0" },
        nShare: 0.25,
        pShare: 1.0,
        kShare: 1.0,
        tip: {
          en: "Band-place DAP & SOP beside seed rows at sowing.",
          ur: "بوائی کے وقت بیج کی قطار کے ساتھ ڈی اے پی اور پوٹاش ڈالیں۔",
          ps: "د کرلو پر مهال د تخم تر څنګ DAP او پوټاش په کرښه کې ورکړئ.",
        },
      },
      {
        stage: { en: "Knee-High (V6)", ur: "گھٹنے جتنی اونچائی پر (25-30 دن)", ps: "تر زنګون پورې لوړوالی (25-30 ورځې)" },
        timing: { en: "25–30 days after sowing", ur: "بوائی کے 25 تا 30 دن بعد", ps: "له کرلو 25 تر 30 ورځې وروسته" },
        nShare: 0.4,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Side-dress Urea along maize rows and earth up before irrigation.",
          ur: "مکئی کی قطاروں کے ساتھ یوریا ڈال کر ہلکی مٹی چڑھائیں اور پانی لگائیں۔",
          ps: "د جوارو له کرښو سره یوریا واچوئ، خاوره ور واړوئ او اوبه ورکړئ.",
        },
      },
      {
        stage: { en: "Pre-Tasseling", ur: "چوٹی نکلنے سے پہلے (45-50 دن)", ps: "د ګل راوتلو مخکې (45-50 ورځې)" },
        timing: { en: "45–50 days after sowing", ur: "بوائی کے 45 تا 50 دن بعد", ps: "له کرلو 45 تر 50 ورځې وروسته" },
        nShare: 0.35,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Apply final Urea before tasseling for well-filled cobs.",
          ur: "بھٹے کے دانے بھرنے کے لیے چوٹی نکلنے سے پہلے آخری یوریا دیں۔",
          ps: "د غټو او ډکو وږو لپاره له ګل راوتلو مخکې وروستۍ یوریا ورکړئ.",
        },
      },
    ],
  },
  sugarcane: {
    cropId: "sugarcane",
    nKgPerAcre: 90,
    pKgPerAcre: 46,
    kKgPerAcre: 50,
    sourceLabel: {
      en: "Sugarcane Research Institute Faisalabad recommendation",
      ur: "شوگر کین ریسرچ انسٹیٹیوٹ فیصل آباد کی سفارش",
      ps: "د ګني څېړنیز مرکز معیاري سپارښتنه",
    },
    splits: [
      {
        stage: { en: "In Planting Furrows", ur: "بوائی کی کھالیوں میں", ps: "د کرلو په لښتیو کې" },
        timing: { en: "Day 0", ur: "دن 0", ps: "ورځ 0" },
        nShare: 0.25,
        pShare: 1.0,
        kShare: 0.5,
        tip: {
          en: "Place all DAP and half SOP in trenches beneath cane setts.",
          ur: "ساری ڈی اے پی اور آدھی پوٹاش گنے کی پوریاں رکھنے سے پہلے کھالیوں میں ڈالیں۔",
          ps: "ټول DAP او نیمايي پوټاش د ګني له کښېنولو مخکې په لښتیو کې واچوئ.",
        },
      },
      {
        stage: { en: "Tillering Stage", ur: "شگوفے نکلتے وقت (45-60 دن)", ps: "د څانګو پړاو (45-60 ورځې)" },
        timing: { en: "45–60 days", ur: "45 تا 60 دن", ps: "45 تر 60 ورځې" },
        nShare: 0.4,
        pShare: 0,
        kShare: 0.5,
        tip: {
          en: "Apply Urea and remaining SOP before earthing up.",
          ur: "مٹی چڑھانے سے پہلے یوریا اور باقی پوٹاش ڈالیں۔",
          ps: "د خاورې اړولو مخکې یوریا او پاتې پوټاش ورکړئ.",
        },
      },
      {
        stage: { en: "Grand Growth", ur: "تیز بڑھوتری (90-110 دن)", ps: "د چټکې ودې پړاو (90-110 ورځې)" },
        timing: { en: "90–110 days", ur: "90 تا 110 دن", ps: "90 تر 110 ورځې" },
        nShare: 0.35,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Complete final Urea dose before monsoon onset.",
          ur: "مون سون شروع ہونے سے پہلے آخری یوریا مکمل کر لیں۔",
          ps: "د بارانونو له موسم مخکې وروستۍ یوریا بشپړه کړئ.",
        },
      },
    ],
  },
  potato: {
    cropId: "potato",
    nKgPerAcre: 65,
    pKgPerAcre: 46,
    kKgPerAcre: 50,
    sourceLabel: {
      en: "Potato Research Institute Sahiwal guideline",
      ur: "پوٹیٹو ریسرچ انسٹیٹیوٹ ساہیوال کی سفارش",
      ps: "د الوګانو څېړنیز مرکز ساهیوال سپارښتنه",
    },
    splits: [
      {
        stage: { en: "At Ridge Planting", ur: "بوائی / کھیل بناتے وقت", ps: "د کرلو پر مهال" },
        timing: { en: "Day 0", ur: "دن 0", ps: "ورځ 0" },
        nShare: 0.4,
        pShare: 1.0,
        kShare: 1.0,
        tip: {
          en: "Apply full DAP & SOP (avoid MOP chloride on potato if SOP is available) plus initial nitrogen.",
          ur: "بوائی پر پوری ڈی اے پی اور ایس او پی پوٹاش دیں۔",
          ps: "د کرلو پر مهال ټول DAP او د پوټاش سلفیټ (SOP) ورکړئ.",
        },
      },
      {
        stage: { en: "Earthing Up", ur: "مٹی چڑھانے کے وقت (25-30 دن)", ps: "د خاورې اړولو پر مهال (25-30 ورځې)" },
        timing: { en: "25–30 days", ur: "25 تا 30 دن", ps: "25 تر 30 ورځې" },
        nShare: 0.35,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Top-dress Urea along ridges right before earthing up.",
          ur: "مٹی چڑھانے سے فوراً پہلے کھیلوں پر یوریا ڈالیں۔",
          ps: "له خاورې اړولو سمدستي مخکې په پټیو یوریا واچوئ.",
        },
      },
      {
        stage: { en: "Tuber Bulking", ur: "آلو موٹے ہونے پر (45-50 دن)", ps: "د الو غټېدل (45-50 ورځې)" },
        timing: { en: "45–50 days", ur: "45 تا 50 دن", ps: "45 تر 50 ورځې" },
        nShare: 0.25,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Apply light final Urea with irrigation; avoid late nitrogen after 55 days.",
          ur: "پانی کے ساتھ ہلکی آخری یوریا دیں؛ 55 دن کے بعد یوریا نہ ڈالیں۔",
          ps: "له اوبو سره وروستۍ لږ یوریا ورکړئ؛ له 55 ورځو وروسته یوریا مه ورکوئ.",
        },
      },
    ],
  },
  tomato: {
    cropId: "tomato",
    nKgPerAcre: 50,
    pKgPerAcre: 36,
    kKgPerAcre: 35,
    sourceLabel: {
      en: "NARC / Ayub Agri Research vegetable guide",
      ur: "این اے آر سی / ایوب زرعی تحقیقاتی ادارہ سفارش",
      ps: "د NARC د سبزیجاتو معیاري سپارښتنه",
    },
    splits: [
      {
        stage: { en: "At Transplanting", ur: "پنیری لگاتے وقت", ps: "د نهال کښېنولو پر مهال" },
        timing: { en: "Day 0", ur: "دن 0", ps: "ورځ 0" },
        nShare: 0.3,
        pShare: 1.0,
        kShare: 0.5,
        tip: {
          en: "Mix full DAP and half SOP along planting beds.",
          ur: "پنیری لگانے سے پہلے پوری ڈی اے پی اور آدھی پوٹاش بیڈ میں ملائیں۔",
          ps: "له کښېنولو مخکې ټول DAP او نیمايي پوټاش په پټیو کې ګډ کړئ.",
        },
      },
      {
        stage: { en: "Flowering Start", ur: "پھول آنے پر (25-30 دن)", ps: "د ګل راوتلو پیل (25-30 ورځې)" },
        timing: { en: "25–30 days", ur: "25 تا 30 دن", ps: "25 تر 30 ورځې" },
        nShare: 0.4,
        pShare: 0,
        kShare: 0.5,
        tip: {
          en: "Side-dress Urea + remaining SOP when first clusters bloom.",
          ur: "پہلے پھول نکلنے پر یوریا اور باقی پوٹاش پودوں کے پاس ڈالیں۔",
          ps: "د لومړیو ګلانو پر مهال یوریا او پاتې پوټاش واچوئ.",
        },
      },
      {
        stage: { en: "Fruit Sizing", ur: "پھل بننے پر (50-55 دن)", ps: "د مېوې غټېدل (50-55 ورځې)" },
        timing: { en: "50–55 days", ur: "50 تا 55 دن", ps: "50 تر 55 ورځې" },
        nShare: 0.3,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Light Urea split supports healthy fruit set without excessive leafy growth.",
          ur: "ہلکی آخری قسط پھل کی جسامت بہتر بناتی ہے۔",
          ps: "وروستۍ سپکه برخه یوریا د مېوې په غټوالي کې مرسته کوي.",
        },
      },
    ],
  },
  onion: {
    cropId: "onion",
    nKgPerAcre: 48,
    pKgPerAcre: 30,
    kKgPerAcre: 30,
    sourceLabel: {
      en: "Pakistan Horticultural Extension recommendation",
      ur: "پاکستان زرعی توسیع پیاز سفارش",
      ps: "د پیازو د کرنې معیاري سپارښتنه",
    },
    splits: [
      {
        stage: { en: "At Transplanting", ur: "پنیری منتقلی پر", ps: "د نهال کښېنولو پر مهال" },
        timing: { en: "Day 0", ur: "دن 0", ps: "ورځ 0" },
        nShare: 0.34,
        pShare: 1.0,
        kShare: 1.0,
        tip: {
          en: "Incorporate full DAP & SOP before transplanting seedlings.",
          ur: "پنیری لگانے سے پہلے پوری ڈی اے پی اور پوٹاش زمین میں ملائیں۔",
          ps: "د پیازو نهال کښېنولو مخکې ټول DAP او پوټاش په خاوره کې ګډ کړئ.",
        },
      },
      {
        stage: { en: "Vegetative Growth", ur: "پتوں کی بڑھوتری (30 دن)", ps: "د پاڼو وده (30 ورځې)" },
        timing: { en: "30 days", ur: "30 دن بعد", ps: "30 ورځې وروسته" },
        nShare: 0.33,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Apply Urea evenly with light irrigation.",
          ur: "ہلکے پانی کے ساتھ یوریا کی دوسری قسط دیں۔",
          ps: "له سپکو اوبو سره د یوریا دویمه برخه واچوئ.",
        },
      },
      {
        stage: { en: "Early Bulb Initiation", ur: "گانٹھ بننے کی شروعات (55 دن)", ps: "د پیاز غټېدو پیل (55 ورځې)" },
        timing: { en: "55 days", ur: "55 دن بعد", ps: "55 ورځې وروسته" },
        nShare: 0.33,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Finish Urea at early bulb formation so bulbs cure well and store longer.",
          ur: "گانٹھ بننے کے شروع میں آخری یوریا مکمل کریں تاکہ پیاز محفوظ رہے۔",
          ps: "د پیاز غټېدو په پیل کې یوریا بشپړه کړئ ترڅو پیاز ښه پاتې شي.",
        },
      },
    ],
  },
  chilli: {
    cropId: "chilli",
    nKgPerAcre: 46,
    pKgPerAcre: 30,
    kKgPerAcre: 30,
    sourceLabel: {
      en: "Sindh / Punjab Chilli Extension recommendation",
      ur: "سندھ / پنجاب مرچ زرعی سفارش",
      ps: "د مرچکو د کرنې معیاري سپارښتنه",
    },
    splits: [
      {
        stage: { en: "Bed Preparation", ur: "پنیری لگانے پر", ps: "د کرلو پر مهال" },
        timing: { en: "Day 0", ur: "دن 0", ps: "ورځ 0" },
        nShare: 0.34,
        pShare: 1.0,
        kShare: 0.5,
        tip: {
          en: "Place DAP and half SOP along beds before transplanting.",
          ur: "پنیری سے پہلے پوری ڈی اے پی اور آدھی پوٹاش زمین میں ڈالیں۔",
          ps: "له نهال کښېنولو مخکې DAP او نیمايي پوټاش ورکړئ.",
        },
      },
      {
        stage: { en: "First Flowering", ur: "پہلے پھول پر (30-35 دن)", ps: "لومړي ګلان (30-35 ورځې)" },
        timing: { en: "30–35 days", ur: "30 تا 35 دن", ps: "30 تر 35 ورځې" },
        nShare: 0.33,
        pShare: 0,
        kShare: 0.5,
        tip: {
          en: "Apply Urea and remaining SOP with irrigation.",
          ur: "پھول آنے پر یوریا اور باقی پوٹاش پانی کے ساتھ دیں۔",
          ps: "د ګل پر مهال یوریا او پاتې پوټاش له اوبو سره ورکړئ.",
        },
      },
      {
        stage: { en: "First Picking Stage", ur: "پہلی چنائی پر (65-70 دن)", ps: "لومړۍ ټولونه (65-70 ورځې)" },
        timing: { en: "65–70 days", ur: "65 تا 70 دن", ps: "65 تر 70 ورځې" },
        nShare: 0.33,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Light Urea top-dress encourages continuous flowering.",
          ur: "ہلکی یوریا نئے پھول اور پھل لانے میں مدد دیتی ہے۔",
          ps: "سپکه یوریا د نوو ګلانو او مرچکو په راوړلو کې مرسته کوي.",
        },
      },
    ],
  },
  mango: {
    cropId: "mango",
    nKgPerAcre: 45,
    pKgPerAcre: 30,
    kKgPerAcre: 40,
    sourceLabel: {
      en: "Mango Research Institute Multan mature orchard guide",
      ur: "مینگو ریسرچ انسٹیٹیوٹ ملتان باغ سفارش (فی ایکڑ)",
      ps: "د ملتان د امونو څېړنیز مرکز سپارښتنه",
    },
    splits: [
      {
        stage: { en: "Post-Harvest (Jul–Aug)", ur: "پھل اتارنے کے بعد (جولائی-اگست)", ps: "له حاصل وروسته (جولای-اګست)" },
        timing: { en: "July–August", ur: "جولائی تا اگست", ps: "جولای تر اګست" },
        nShare: 0.5,
        pShare: 1.0,
        kShare: 0.5,
        tip: {
          en: "Apply under tree canopy drip line with organic manure after harvest pruning.",
          ur: "پھل اتارنے اور شاخ تراشی کے بعد درخت کے گھیرے میں آدھی نائٹروجن، پوری ڈی اے پی اور آدھی پوٹاش ڈالیں۔",
          ps: "له حاصل وروسته د ونې تر سیوري لاندې نیمايي نایټروجن، ټول DAP او نیمايي پوټاش واچوئ.",
        },
      },
      {
        stage: { en: "Pre-Flowering (Jan–Feb)", ur: "بور آنے سے پہلے (جنوری-فروری)", ps: "له ګل مخکې (جنوري-فبروري)" },
        timing: { en: "January–February", ur: "جنوری تا فروری", ps: "جنوري تر فبروري" },
        nShare: 0.25,
        pShare: 0,
        kShare: 0.5,
        tip: {
          en: "Apply quarter Urea and remaining SOP before panicle emergence.",
          ur: "بور نکلنے سے پہلے چوتھائی یوریا اور باقی پوٹاش دیں۔",
          ps: "د ګل راوتلو مخکې څلورمه برخه یوریا او پاتې پوټاش ورکړئ.",
        },
      },
      {
        stage: { en: "Marble Fruit Stage (Apr)", ur: "کیری / پھل بننے پر (اپریل)", ps: "د واټه مېوې پړاو (اپریل)" },
        timing: { en: "April", ur: "اپریل", ps: "اپریل" },
        nShare: 0.25,
        pShare: 0,
        kShare: 0,
        tip: {
          en: "Apply final light Urea with irrigation to reduce premature fruit drop.",
          ur: "کیری گرنے سے بچانے کے لیے پانی کے ساتھ آخری ہلکی یوریا دیں۔",
          ps: "د مېوې توېدو د مخنیوي لپاره له اوبو سره وروستۍ لږ یوریا ورکړئ.",
        },
      },
    ],
  },
};

export interface FertilizerCalculationResult {
  totalNKg: number;
  totalPKg: number;
  totalKKg: number;
  dapKg: number;
  dapBags: number;
  ureaKg: number;
  ureaBags: number;
  sopKg: number;
  sopBags: number;
}

const SOIL_MULTIPLIERS: Record<SoilNutrientLevel, number> = {
  low: 1.2,
  medium: 1.0,
  high: 0.7,
  unknown: 1.0,
};

export function calculateFertilizerPlan(params: {
  cropId: string;
  areaAcres: number;
  soilN: SoilNutrientLevel;
  soilP: SoilNutrientLevel;
  soilK: SoilNutrientLevel;
}): FertilizerCalculationResult {
  const spec = CROP_FERTILIZER_SPECS[params.cropId] ?? CROP_FERTILIZER_SPECS.wheat;
  const safeArea = Math.max(0.125, Math.min(500, params.areaAcres));

  const totalNKg = Number((spec.nKgPerAcre * safeArea * SOIL_MULTIPLIERS[params.soilN]).toFixed(1));
  const totalPKg = Number((spec.pKgPerAcre * safeArea * SOIL_MULTIPLIERS[params.soilP]).toFixed(1));
  const totalKKg = Number((spec.kKgPerAcre * safeArea * SOIL_MULTIPLIERS[params.soilK]).toFixed(1));

  // Standard Pakistan fertilizer grades:
  // DAP = 46% P2O5 + 18% N (50 kg bag = 23 kg P2O5 + 9 kg N)
  // Urea = 46% N (50 kg bag = 23 kg N)
  // SOP = 50% K2O (50 kg bag = 25 kg K2O)
  const dapKg = Number((totalPKg / 0.46).toFixed(1));
  const nFromDapKg = dapKg * 0.18;
  const remainingNKg = Math.max(0, totalNKg - nFromDapKg);
  const ureaKg = Number((remainingNKg / 0.46).toFixed(1));
  const sopKg = Number((totalKKg / 0.5).toFixed(1));

  return {
    totalNKg,
    totalPKg,
    totalKKg,
    dapKg,
    dapBags: Number((dapKg / 50).toFixed(2)),
    ureaKg,
    ureaBags: Number((ureaKg / 50).toFixed(2)),
    sopKg,
    sopBags: Number((sopKg / 50).toFixed(2)),
  };
}

export interface CropCalendarStageInfo {
  id: "sow" | "fertilize" | "irrigate" | "pest_monitor" | "harvest";
  windowDays: string; // e.g. "Day 0–7" or "Day 20–55"
  startDay: number;
  endDay: number;
  title: Record<Language, string>;
  action: Record<Language, string>;
}

export interface CropCalendarProfile {
  cropId: string;
  seasonLabel: Record<Language, string>;
  durationDays: number;
  recommendedSowingWindow: {
    warmPlains: Record<Language, string>; // Multan, Bahawalpur, Sindh
    centralPunjabKp: Record<Language, string>; // Lahore, Faisalabad, Peshawar, Mardan
    coolHighlands: Record<Language, string>; // Swat, Quetta, Gilgit
  };
  stages: CropCalendarStageInfo[];
}

export const CROP_CALENDARS: Record<string, CropCalendarProfile> = {
  wheat: {
    cropId: "wheat",
    seasonLabel: { en: "Rabi (Winter)", ur: "ربیع (سردیاں)", ps: "منی / ژمی (ربيع)" },
    durationDays: 145,
    recommendedSowingWindow: {
      warmPlains: { en: "1 Nov – 25 Nov", ur: "1 نومبر تا 25 نومبر", ps: "1 نومبر تر 25 نومبر" },
      centralPunjabKp: { en: "1 Nov – 20 Nov", ur: "1 نومبر تا 20 نومبر", ps: "1 نومبر تر 20 نومبر" },
      coolHighlands: { en: "15 Oct – 15 Nov", ur: "15 اکتوبر تا 15 نومبر", ps: "15 اکتوبر تر 15 نومبر" },
    },
    stages: [
      {
        id: "sow",
        windowDays: "0–10",
        startDay: 0,
        endDay: 10,
        title: { en: "Sow Certified Seed", ur: "تصدیق شدہ بیج کی بوائی", ps: "د تصدیق شوي تخم کرل" },
        action: {
          en: "Drill certified rust-tolerant wheat seed into moist rauni seedbed at recommended depth (4–5 cm).",
          ur: "وتر زمین میں کنگی سے محفوظ تصدیق شدہ بیج ڈرل سے 4 تا 5 سینٹی میٹر گہرائی پر بوئیں۔",
          ps: "په لنده خاوره کې د زنګ ضد تصدیق شوی تخم په 4-5 سانتي متره ژوروالي وکرئ.",
        },
      },
      {
        id: "fertilize",
        windowDays: "0–55",
        startDay: 0,
        endDay: 55,
        title: { en: "Basal & Top-Dress Fertilizer", ur: "بنیادی اور یوریا کھاد", ps: "بنسټیزه او پورتنۍ سره" },
        action: {
          en: "Apply DAP + SOP at sowing, then split Urea before 1st (20–25 days) and 2nd/3rd (45–55 days) irrigations.",
          ur: "بوائی پر ڈی اے پی اور پوٹاش ڈالیں، اور پہلے پانی (20-25 دن) و دوسرے پانی (45-55 دن) پر یوریا دیں۔",
          ps: "د کرلو پر مهال DAP او پوټاش، او په لومړي (20-25 ورځې) او دویم اوبو خور (45-55 ورځې) یوریا ورکړئ.",
        },
      },
      {
        id: "irrigate",
        windowDays: "20–120",
        startDay: 20,
        endDay: 120,
        title: { en: "Critical Irrigations", ur: "اہم آبپاشی کے مراحل", ps: "د اوبو خور مهم پړاوونه" },
        action: {
          en: "Prioritize Crown Root (20–25d), Tillering (45d), Booting (75d), and Grain-Filling (100–115d); skip if rain >10 mm.",
          ur: "جڑ بننے (20-25 دن)، شاخوں، گوبھ (75 دن) اور دانہ بننے (100-115 دن) پر پانی دیں؛ بارش پر پانی روکیں۔",
          ps: "د ریښو، څانګو، وږو او دانې ډکېدو پر مهال اوبه ورکړئ؛ په باران کې اوبه وځنډوئ.",
        },
      },
      {
        id: "pest_monitor",
        windowDays: "35–115",
        startDay: 35,
        endDay: 115,
        title: { en: "Scout for Yellow Rust & Aphids", ur: "پیلی کنگی اور سست تیلے کا معائنہ", ps: "د ژېړ زنګ او شپږو پلټنه" },
        action: {
          en: "Walk fields weekly from February onward to spot yellow powdery stripes (rust) or aphid clusters early.",
          ur: "فروری سے ہفتہ وار کھیت دیکھیں کہ پیلی کنگی کی دھاریاں یا سست تیلا تو نہیں آ رہا۔",
          ps: "له فبرورۍ وروسته هره اونۍ پټي وګورئ ترڅو ژېړ زنګ یا شپږې ژر ومومئ.",
        },
      },
      {
        id: "harvest",
        windowDays: "135–150",
        startDay: 135,
        endDay: 150,
        title: { en: "Harvest Dry Golden Grain", ur: "گندم کی کٹائی", ps: "د غنمو لو او حاصل" },
        action: {
          en: "Stop irrigation 15 days before harvest; harvest when straw turns golden and grain moisture drops below 12–14%.",
          ur: "کٹائی سے 15 دن پہلے پانی بند کریں اور دانہ سخت و سنہری ہونے پر کٹائی کریں۔",
          ps: "له لو 15 ورځې مخکې اوبه بندې کړئ او د دانې تر کلکېدو وروسته لو وکړئ.",
        },
      },
    ],
  },
  cotton: {
    cropId: "cotton",
    seasonLabel: { en: "Kharif (Summer)", ur: "خریف (گرمی)", ps: "اوړی (خریف)" },
    durationDays: 170,
    recommendedSowingWindow: {
      warmPlains: { en: "15 Apr – 25 May", ur: "15 اپریل تا 25 مئی", ps: "15 اپریل تر 25 مې" },
      centralPunjabKp: { en: "1 May – 31 May", ur: "1 مئی تا 31 مئی", ps: "1 مې تر 31 مې" },
      coolHighlands: { en: "Not typical (warm belts only)", ur: "صرف گرم علاقوں میں موزوں", ps: "یوازې په ګرمو سیمو کې" },
    },
    stages: [
      {
        id: "sow",
        windowDays: "0–10",
        startDay: 0,
        endDay: 10,
        title: { en: "Sow Delinted Seed on Ridges", ur: "کھیلوں پر بوائی", ps: "په پټیو د پنبې کرل" },
        action: {
          en: "Plant acid-delinted approved variety on 75 cm ridges in morning or evening.",
          ur: "منظور شدہ صاف بیج 75 سینٹی میٹر کی کھیلوں پر صبح یا شام بوئیں۔",
          ps: "منظور شوی پاک تخم سهار یا ماښام په 75 سانتي متره لښتیو کې وکرئ.",
        },
      },
      {
        id: "fertilize",
        windowDays: "0–75",
        startDay: 0,
        endDay: 75,
        title: { en: "Split Nutrition for Bolls", ur: "ٹینڈوں کے لیے متوازن کھاد", ps: "د غوزو لپاره متوازنه سره" },
        action: {
          en: "Basal DAP at sowing, then split Urea & SOP at squaring (35–45d) and early flowering (65–75d).",
          ur: "بوائی پر ڈی اے پی، اور ڈوڈی و پھول پر یوریا و پوٹاش قسطوں میں دیں۔",
          ps: "د کرلو پر مهال DAP او د غوټیو او ګل پر وخت یوریا او پوټاش په برخو کې ورکړئ.",
        },
      },
      {
        id: "irrigate",
        windowDays: "25–140",
        startDay: 25,
        endDay: 140,
        title: { en: "Controlled Ridge Irrigation", ur: "متوازن آبپاشی", ps: "منظم اوبو خور" },
        action: {
          en: "Delay first irrigation until 30–35 days if moisture holds; irrigate every 10–14 days during hot flowering.",
          ur: "پہلا پانی 30-35 دن پر دیں، پھر گرمی و پھول کے دوران ہر 10 تا 14 دن بعد آبپاشی کریں۔",
          ps: "لومړی اوبو خور په 30-35 ورځو کې وکړئ، بیا د ګل پر مهال هر 10-14 ورځې اوبه ورکړئ.",
        },
      },
      {
        id: "pest_monitor",
        windowDays: "25–145",
        startDay: 25,
        endDay: 145,
        title: { en: "Scout Whitefly, Jassid & Pink Bollworm", ur: "سفید مکھی، تیلا اور گلابی سنڈی کا معائنہ", ps: "د سپین مچ او غوزې چینجي پلټنه" },
        action: {
          en: "Inspect leaf undersides twice weekly for whitefly/jassid and check rosetted flowers for pink bollworm.",
          ur: "ہفتے میں دو بار پتوں کے نیچے سفید مکھی اور پھولوں میں گلابی سنڈی کی علامات دیکھیں۔",
          ps: "په اونۍ کې دوه ځله د پاڼو لاندې برخه د سپین مچ او ګلان د ګلابي چینجي لپاره وګورئ.",
        },
      },
      {
        id: "harvest",
        windowDays: "135–175",
        startDay: 135,
        endDay: 175,
        title: { en: "Clean Multi-Pick Harvest", ur: "صاف چنائی", ps: "پاکه د پنبې ټولونه" },
        action: {
          en: "Pick fully opened bolls in dry daylight after dew dries, keeping clean cotton separate from stained bolls.",
          ur: "شبنم خشک ہونے پر پوری کھلی پھٹی صاف چنیں اور خراب ٹینڈے الگ رکھیں۔",
          ps: "د شبنم تر وچېدو وروسته خلاصې غوزې پاکې راټولې کړئ او خرابې جلا کړئ.",
        },
      },
    ],
  },
  rice: {
    cropId: "rice",
    seasonLabel: { en: "Kharif (Monsoon)", ur: "خریف (دھان)", ps: "اوړی (وریجې)" },
    durationDays: 125,
    recommendedSowingWindow: {
      warmPlains: { en: "20 May – 20 Jun (Nursery)", ur: "20 مئی تا 20 جون (پنیری)", ps: "20 مې تر 20 جون (نهال)" },
      centralPunjabKp: { en: "25 May – 25 Jun (Nursery)", ur: "25 مئی تا 25 جون (پنیری)", ps: "25 مې تر 25 جون (نهال)" },
      coolHighlands: { en: "15 May – 10 Jun (Nursery)", ur: "15 مئی تا 10 جون (پنیری)", ps: "15 مې تر 10 جون (نهال)" },
    },
    stages: [
      {
        id: "sow",
        windowDays: "0–30",
        startDay: 0,
        endDay: 30,
        title: { en: "Nursery & Transplanting", ur: "پنیری اور منتقلی", ps: "نهال او کښېنول" },
        action: {
          en: "Transplant 25–30 day healthy seedlings into well-puddled fields at 22×22 cm spacing.",
          ur: "25 تا 30 دن کی صحت مند پنیری کدو شدہ کھیت میں 9×9 انچ کے فاصلے پر لگائیں۔",
          ps: "د 25-30 ورځو روغ نهالونه په برابر شوي پټي کې په 22×22 سانتي متره واټن کښېنوئ.",
        },
      },
      {
        id: "fertilize",
        windowDays: "0–55",
        startDay: 0,
        endDay: 55,
        title: { en: "DAP Basal + Split Urea", ur: "بوائی پر ڈی اے پی اور قسطوار یوریا", ps: "بنسټیز DAP او قسطواره یوریا" },
        action: {
          en: "Apply DAP + SOP before transplant, then Urea at 25 days and panicle initiation (45–50 days).",
          ur: "منتقلی سے پہلے ڈی اے پی، پھر 25 اور 45-50 دن پر یوریا ڈالیں۔",
          ps: "له کښېنولو مخکې DAP، بیا په 25 او 45-50 ورځو کې یوریا واچوئ.",
        },
      },
      {
        id: "irrigate",
        windowDays: "5–105",
        startDay: 5,
        endDay: 105,
        title: { en: "Shallow Alternate Wetting", ur: "ہلکا کھڑا پانی اور تَر و خشک", ps: "کم ژور او وقفه اي اوبو خور" },
        action: {
          en: "Maintain 3–5 cm standing water during early rooting & flowering; drain 12–15 days before harvest.",
          ur: "شروع اور پھول کے وقت 3-5 سینٹی میٹر پانی رکھیں؛ کٹائی سے 15 دن پہلے کھیت خشک کریں۔",
          ps: "په پیل او د ګل پر وخت 3-5 سانتي متره اوبه وساتئ؛ له لو 15 ورځې مخکې اوبه بندې کړئ.",
        },
      },
      {
        id: "pest_monitor",
        windowDays: "25–95",
        startDay: 25,
        endDay: 95,
        title: { en: "Watch Stem Borer & Rice Blast", ur: "گوبھ کی سنڈی اور بلاسٹ کا معائنہ", ps: "د ډنډر چینجي او بلاسټ پلټنه" },
        action: {
          en: "Check for dead hearts, leaf folder rolls, or diamond blast spots on leaves and panicle necks.",
          ur: "سوکھی کونپل (گوبھ کی سنڈی)، پتا لپیٹ سنڈی اور بلاسٹ کے دھبوں کے لیے کھیت چیک کریں۔",
          ps: "د وچو منځونو، پاڼو تاوېدو چینجي او د بلاسټ داغونو لپاره پټي وګورئ.",
        },
      },
      {
        id: "harvest",
        windowDays: "115–130",
        startDay: 115,
        endDay: 130,
        title: { en: "Harvest at 80–85% Golden Panicles", ur: "80-85 فیصد سنہری بالیوں پر کٹائی", ps: "په 80-85% ژېړو وږو کې لو" },
        action: {
          en: "Harvest when upper grains turn straw-golden and lower panicle grains are firm, avoiding shattering loss.",
          ur: "جب 80 تا 85 فیصد دانے پک جائیں تو فوری کٹائی کریں تاکہ دانے نہ جھڑیں۔",
          ps: "کله چې 80-85٪ وږي ژېړ شي، ژر یې لو کړئ ترڅو دانې ونه تویېږي.",
        },
      },
    ],
  },
  maize: {
    cropId: "maize",
    seasonLabel: { en: "Spring & Kharif", ur: "بہاریہ اور موسمی مکئی", ps: "پسرلی او اوړی" },
    durationDays: 105,
    recommendedSowingWindow: {
      warmPlains: { en: "Feb (Spring) / Jul–Aug (Kharif)", ur: "فروری (بہاریہ) / جولائی-اگست (موسمی)", ps: "فبروري (پسرلی) / جولای-اګست" },
      centralPunjabKp: { en: "Feb–Mar (Spring) / Jul (Kharif)", ur: "فروری-مارچ / جولائی", ps: "فبروري-مارچ / جولای" },
      coolHighlands: { en: "Apr – May", ur: "اپریل تا مئی", ps: "اپریل تر مې" },
    },
    stages: [
      {
        id: "sow",
        windowDays: "0–8",
        startDay: 0,
        endDay: 8,
        title: { en: "Sow Treated Seed on Ridges", ur: "کھیلوں پر بیج کی بوائی", ps: "په پټیو د جوارو کرل" },
        action: {
          en: "Plant hybrid maize seed on 60–75 cm ridges with 20 cm plant-to-plant spacing.",
          ur: "60 تا 75 سینٹی میٹر کی کھیلوں پر 20 سینٹی میٹر کے فاصلے پر بیج لگائیں۔",
          ps: "په 60-75 سانتي متره لښتیو کې د 20 سانتي مترو په واټن تخم وکرئ.",
        },
      },
      {
        id: "fertilize",
        windowDays: "0–50",
        startDay: 0,
        endDay: 50,
        title: { en: "Basal DAP & Pre-Tassel Urea", ur: "بوائی و بھٹے کی تیاری پر کھاد", ps: "بنسټیز DAP او د ګل مخکې یوریا" },
        action: {
          en: "Basal DAP+SOP at sowing; split Urea at knee-high (25–30d) and pre-tasseling (45–50d).",
          ur: "بوائی پر ڈی اے پی و پوٹاش، اور 25-30 و 45-50 دن پر یوریا ڈالیں۔",
          ps: "په کرلو DAP، او په 25-30 او 45-50 ورځو یوریا واچوئ.",
        },
      },
      {
        id: "irrigate",
        windowDays: "12–90",
        startDay: 12,
        endDay: 90,
        title: { en: "Silking & Grain Fill Watering", ur: "بھٹے و بال آنے پر بروقت پانی", ps: "د وږو پر مهال منظم اوبه" },
        action: {
          en: "Avoid drought stress during tasseling, silking, and milk stage (days 45–80).",
          ur: "چوٹی، بال نکلنے اور دودھیا حالت (45 تا 80 دن) میں پانی کی کمی نہ ہونے دیں۔",
          ps: "د ګل او شیدې پړاو (45-80 ورځې) کې د اوبو کمښت مه پرېږدئ.",
        },
      },
      {
        id: "pest_monitor",
        windowDays: "15–70",
        startDay: 15,
        endDay: 70,
        title: { en: "Check Whorls for Fall Armyworm", ur: "کونپل میں لشکری سنڈی کا معائنہ", ps: "د پاڼو په منځ کې د چینجي پلټنه" },
        action: {
          en: "Inspect central plant whorls weekly for window-pane feeding or sawdust-like frass.",
          ur: "پودے کی کونپل میں سوراخ اور برادہ نما فضلہ دیکھنے کے لیے ہفتہ وار معائنہ کریں۔",
          ps: "د بوټي په منځ کې د خوړلو نښې هره اونۍ وګورئ.",
        },
      },
      {
        id: "harvest",
        windowDays: "95–110",
        startDay: 95,
        endDay: 110,
        title: { en: "Harvest Dry Husks", ur: "پکے بھٹوں کی کٹائی", ps: "د جوارو حاصل ټولول" },
        action: {
          en: "Harvest when cob husks turn dry brown and black layer forms at kernel base.",
          ur: "جب بھٹے کا چھلکا خشک ہو جائے اور دانے سخت ہو جائیں تو کٹائی کریں۔",
          ps: "کله چې د وږي پوښ وچ شي او دانې کلکې شي حاصل راټول کړئ.",
        },
      },
    ],
  },
};

// Provide complete fallback calendar generator for remaining crops so all 10 crops work seamlessly
const EXTRA_CROP_CALENDAR_META: Record<
  string,
  {
    seasonLabel: Record<Language, string>;
    durationDays: number;
    warm: Record<Language, string>;
    central: Record<Language, string>;
    cool: Record<Language, string>;
    pestEn: string;
    pestUr: string;
    pestPs: string;
  }
> = {
  sugarcane: {
    seasonLabel: { en: "Feb & Sep Planting", ur: "فروری اور ستمبر کاشت", ps: "د فبروري او سپټمبر کرل" },
    durationDays: 300,
    warm: { en: "Sep–Oct (Autumn) / Feb (Spring)", ur: "ستمبر-اکتوبر / فروری", ps: "سپټمبر-اکتوبر / فبروري" },
    central: { en: "Feb – Mar / Sep", ur: "فروری-مارچ / ستمبر", ps: "فبروري-مارچ / سپټمبر" },
    cool: { en: "Mar – Apr (Warm valleys only)", ur: "مارچ-اپریل (گرم وادیاں)", ps: "مارچ-اپریل (ګرمې درې)" },
    pestEn: "Early shoot borer, top borer, and red rot.",
    pestUr: "گوبھ کی سنڈی، چوٹی کی سنڈی اور رتہ روگ۔",
    pestPs: "د ډنډر چینجی او سور ورستېدل.",
  },
  mango: {
    seasonLabel: { en: "Perennial Orchard", ur: "باغ (سالانہ شیڈول)", ps: "کلنی باغ" },
    durationDays: 180,
    warm: { en: "Jul–Aug (Planting) / Feb–Mar (Bloom)", ur: "جولائی-اگست (پودے) / فروری-مارچ (بور)", ps: "جولای-اګست / فبروري-مارچ" },
    central: { en: "Jul–Aug (Planting) / Mar (Bloom)", ur: "جولائی-اگست / مارچ", ps: "جولای-اګست / مارچ" },
    cool: { en: "Frost-sensitive (plains preferred)", ur: "سخت سردی سے متاثر (میدانی علاقے)", ps: "په سړو سیمو کې نه کېږي" },
    pestEn: "Mango hopper, mealybug, and anthracnose spots.",
    pestUr: "آم کا تیلا، گدھیڑی اور انتھراکنوز دھبے۔",
    pestPs: "د امو شپږه او تور داغونه.",
  },
  potato: {
    seasonLabel: { en: "Autumn & Spring", ur: "خزاں اور بہاریہ فصل", ps: "منی او پسرلی" },
    durationDays: 105,
    warm: { en: "Oct – Nov", ur: "اکتوبر تا نومبر", ps: "اکتوبر تر نومبر" },
    central: { en: "1 Oct – 25 Oct (Autumn)", ur: "1 تا 25 اکتوبر (خزاں)", ps: "1 تر 25 اکتوبر" },
    cool: { en: "Mar – Apr (Summer crop)", ur: "مارچ تا اپریل", ps: "مارچ تر اپریل" },
    pestEn: "Late blight in cool fog and aphids.",
    pestUr: "دھند میں پچھیتا جھلساؤ اور سست تیلا۔",
    pestPs: "په لنده هوا کې ناوخته سوځېدل او شپږې.",
  },
  tomato: {
    seasonLabel: { en: "Spring & Autumn", ur: "موسمی ٹماٹر", ps: "پسرلی او منی" },
    durationDays: 115,
    warm: { en: "Sep–Nov / Feb", ur: "ستمبر-نومبر / فروری", ps: "سپټمبر-نومبر / فبروري" },
    central: { en: "Feb–Mar / Aug–Sep", ur: "فروری-مارچ / اگست-ستمبر", ps: "فبروري-مارچ / اګست-سپټمبر" },
    cool: { en: "Apr – May", ur: "اپریل تا مئی", ps: "اپریل تر مې" },
    pestEn: "Whitefly (leaf curl), early blight, and fruit borer.",
    pestUr: "سفید مکھی (پتا مڑوڑ)، اگیتا جھلساؤ اور پھل کی سنڈی۔",
    pestPs: "سپین مچ، وختي سوځېدل او د مېوې چینجی.",
  },
  onion: {
    seasonLabel: { en: "Winter / Spring", ur: "سردی اور بہاریہ پیاز", ps: "ژمی او پسرلی" },
    durationDays: 130,
    warm: { en: "Oct–Nov (Transplant)", ur: "اکتوبر-نومبر (پنیری)", ps: "اکتوبر-نومبر" },
    central: { en: "Dec–Jan (Transplant)", ur: "دسمبر-جنوری (پنیری)", ps: "دسمبر-جنوري" },
    cool: { en: "Mar–Apr (Transplant)", ur: "مارچ-اپریل (پنیری)", ps: "مارچ-اپریل" },
    pestEn: "Thrips on leaves and purple blotch.",
    pestUr: "پتوں پر تھرپس اور ارغوانی دھبے۔",
    pestPs: "په پاڼو ترپس او بنفش داغونه.",
  },
  chilli: {
    seasonLabel: { en: "Spring & Kharif", ur: "بہار اور خریف مرچ", ps: "پسرلی او اوړی" },
    durationDays: 140,
    warm: { en: "Feb–Mar / Aug", ur: "فروری-مارچ / اگست", ps: "فبروري-مارچ / اګست" },
    central: { en: "Feb–Mar (Transplant)", ur: "فروری-مارچ (پنیری)", ps: "فبروري-مارچ" },
    cool: { en: "Apr – May", ur: "اپریل تا مئی", ps: "اپریل تر مې" },
    pestEn: "Thrips, mites (leaf curl), and collar rot.",
    pestUr: "تھرپس، جوئیں (پتا مڑوڑ) اور جڑ کا گلنا۔",
    pestPs: "ترپس، کنې او د بیخ ورستېدل.",
  },
};

export function getCropCalendar(cropId: string): CropCalendarProfile {
  if (CROP_CALENDARS[cropId]) {
    return CROP_CALENDARS[cropId];
  }
  const meta = EXTRA_CROP_CALENDAR_META[cropId] ?? EXTRA_CROP_CALENDAR_META.tomato;
  const d = meta.durationDays;
  return {
    cropId,
    seasonLabel: meta.seasonLabel,
    durationDays: d,
    recommendedSowingWindow: {
      warmPlains: meta.warm,
      centralPunjabKp: meta.central,
      coolHighlands: meta.cool,
    },
    stages: [
      {
        id: "sow",
        windowDays: "0–10",
        startDay: 0,
        endDay: 10,
        title: { en: "Prepare Bed & Plant", ur: "زمینی تیاری اور بوائی/پنیری", ps: "د پټي چمتو کول او کرل" },
        action: {
          en: "Prepare fine well-drained beds/ridges and plant healthy certified seed or seedlings.",
          ur: "بھربھری اور نکاس والی زمین تیار کر کے صحت مند بیج یا پنیری لگائیں۔",
          ps: "ښه چمتو شوې خاوره کې روغ تخم یا نهال کښېنوئ.",
        },
      },
      {
        id: "fertilize",
        windowDays: `0–${Math.round(d * 0.45)}`,
        startDay: 0,
        endDay: Math.round(d * 0.45),
        title: { en: "Basal & Split Fertilization", ur: "بنیادی اور قسطوار کھاد", ps: "بنسټیزه او قسطواره سره" },
        action: {
          en: "Apply full phosphorus & potassium at planting, then split Urea across early growth and flowering.",
          ur: "بوائی پر ڈی اے پی و پوٹاش ڈالیں اور یوریا کو بڑھوتری و پھول آنے پر قسطوں میں دیں۔",
          ps: "په پیل کې DAP او پوټاش، او د ودې او ګل پر وخت یوریا په برخو کې ورکړئ.",
        },
      },
      {
        id: "irrigate",
        windowDays: `10–${Math.round(d * 0.85)}`,
        startDay: 10,
        endDay: Math.round(d * 0.85),
        title: { en: "Regular Moisture Management", ur: "باقاعدہ آبپاشی", ps: "منظم اوبو خور" },
        action: {
          en: "Irrigate lightly and regularly without standing water stagnation; pause irrigation when rain is expected.",
          ur: "کھیت میں پانی کھڑا کیے بغیر باقاعدہ ہلکا پانی دیں؛ بارش کی صورت میں آبپاشی روکیں۔",
          ps: "له ولاړو اوبو پرته منظمې اوبه ورکړئ؛ د باران پر مهال اوبو خور وځنډوئ.",
        },
      },
      {
        id: "pest_monitor",
        windowDays: `15–${Math.round(d * 0.85)}`,
        startDay: 15,
        endDay: Math.round(d * 0.85),
        title: { en: "Weekly Field Scouting", ur: "ہفتہ وار کھیت کا معائنہ", ps: "اونیزه د پټي پلټنه" },
        action: {
          en: `Watch closely for: ${meta.pestEn}`,
          ur: `خاص طور پر ان علامات کو دیکھیں: ${meta.pestUr}`,
          ps: `په ځانګړي ډول دا وڅارئ: ${meta.pestPs}`,
        },
      },
      {
        id: "harvest",
        windowDays: `${Math.round(d * 0.85)}–${d}`,
        startDay: Math.round(d * 0.85),
        endDay: d,
        title: { en: "Harvest & Post-Harvest Care", ur: "فصل کی کٹائی و برداشت", ps: "د حاصل ټولونه" },
        action: {
          en: "Harvest in cool morning hours, grade cleanly, and keep out of direct midday heat.",
          ur: "صبح ٹھنڈے وقت میں چنائی یا کٹائی کریں، صفائی سے درجہ بندی کریں اور دھوپ سے بچائیں۔",
          ps: "سهار په یخ وخت کې حاصل راټول کړئ او له مستقیمې ګرمۍ یې وساتئ.",
        },
      },
    ],
  };
}

export interface OfflineGuideItem {
  id: string;
  cropId: string;
  title: Record<Language, string>;
  summary: Record<Language, string>;
  steps: Record<Language, string[]>;
}

export const OFFLINE_FARMING_GUIDES: OfflineGuideItem[] = [
  {
    id: "guide_wheat_care",
    cropId: "wheat",
    title: {
      en: "Wheat: First 60 Days & Rust Protection",
      ur: "گندم: پہلے 60 دن اور کنگی سے بچاؤ",
      ps: "غنم: لومړۍ 60 ورځې او د زنګ مخنیوی",
    },
    summary: {
      en: "Key irrigation, urea split timing, and early yellow rust checks for higher grain weight.",
      ur: "پہلا پانی، یوریا کی قسطیں اور پیلی کنگی کی بروقت پہچان۔",
      ps: "لومړی اوبو خور، د یوریا وېش، او د ژېړ زنګ ژر پېژندنه.",
    },
    steps: {
      en: [
        "Give first irrigation at 20–25 days (crown root stage) and apply top-dress Urea right before water.",
        "Avoid heavy late Urea after booting; excess nitrogen softens leaves and invites Yellow Rust.",
        "Check leaf blades in February–March for parallel yellow powdery stripes and consult Zarai Markaz early.",
      ],
      ur: [
        "پہلا پانی بوائی کے 20 تا 25 دن بعد دیں اور اس سے پہلے یوریا کی قسط ڈالیں۔",
        "گوبھ کے بعد زیادہ یوریا نہ ڈالیں کیونکہ اس سے پیلی کنگی اور فصل گرنے کا خطرہ بڑھتا ہے۔",
        "فروری اور مارچ میں پتوں پر پیلی دھاریوں کا معائنہ کریں اور علامت پر فوری زرعی ماہر سے رابطہ کریں۔",
      ],
      ps: [
        "لومړی اوبو خور له کرلو 20 تر 25 ورځې وروسته وکړئ او مخکې یوریا واچوئ.",
        "له وږي راوتلو وروسته زیاته یوریا مه ورکوئ ځکه د زنګ ناروغي زیاتوي.",
        "په فبروري او مارچ کې د پاڼو ژېړې کرښې وګورئ او ژر د کرنې له مرکز سره مشوره وکړئ.",
      ],
    },
  },
  {
    id: "guide_cotton_whitefly",
    cropId: "cotton",
    title: {
      en: "Cotton: Whitefly & Irrigation Discipline",
      ur: "کپاس: سفید مکھی اور آبپاشی کا نظم",
      ps: "پنبه: د سپین مچ او اوبو خور کنټرول",
    },
    summary: {
      en: "Keep cotton clean of early weeds, avoid late Urea, and monitor undersides of leaves.",
      ur: "جڑی بوٹیوں کا خاتمہ، یوریا کا اعتدال اور پتوں کے نیچے سفید مکھی کا معائنہ۔",
      ps: "د هرزه وښو پاکول، متوازنه یوریا او د پاڼو لاندې برخه پلټنه.",
    },
    steps: {
      en: [
        "Keep field bunds free of host weeds like lehli and itsit before summer buildup.",
        "Check 20 random leaves across the field twice a week under the leaf surface.",
        "Follow exact product labels and Zarai Markaz guidance—never mix unverified sprays.",
      ],
      ur: [
        "کھیت کی منڈیروں سے جڑی بوٹیاں صاف رکھیں تاکہ کیڑوں کی پناہ گاہ نہ بنے۔",
        "ہفتے میں دو بار کھیت کے مختلف کونوں سے 20 پتوں کے نیچے معائنہ کریں۔",
        "کسی بھی سپرے سے پہلے لیبل پڑھیں اور مقامی زرعی افسر سے مشورہ کریں۔",
      ],
      ps: [
        "د پټي غاړې له هرزه وښو پاکې وساتئ ترڅو آفتونه پکې پټ نشي.",
        "په اونۍ کې دوه ځله د پټي له بېلابېلو برخو 20 پاڼې لاندې لوري ته وګورئ.",
        "له هر ډول دوا شیندلو مخکې د بوتل لارښود ولولئ او له کرنیز کارپوه سره مشوره وکړئ.",
      ],
    },
  },
  {
    id: "guide_soil_water",
    cropId: "rice",
    title: {
      en: "Irrigation & Rain Saving Checklist",
      ur: "بارش اور کھاد کے ساتھ پانی کی بچت",
      ps: "د اوبو سپما او د باران پلان",
    },
    summary: {
      en: "Simple rules for sandy, loamy, and clay soils so roots never suffocate or dry out.",
      ur: "ریتلی، میرا اور چکنی مٹی کے مطابق پانی لگانے کے آسان اصول۔",
      ps: "د شګلنې، لوم او خټینې خاورې لپاره د اوبو ورکولو اسانه اصول.",
    },
    steps: {
      en: [
        "Check 7-day rain probability before turning on tube-wells; skip watering if >10 mm rain is forecast.",
        "Sandy soils need lighter, more frequent irrigation; clay soils hold moisture longer—avoid waterlogging.",
        "Irrigate early morning or evening during peak summer heat to cut evaporation loss.",
      ],
      ur: [
        "ٹیوب ویل چلانے سے پہلے 7 دن کی بارش کی پیشگوئی دیکھیں؛ 10 ملی میٹر سے زیادہ بارش پر پانی نہ لگائیں۔",
        "ریتلی زمین میں ہلکا اور جلدی پانی درکار ہوتا ہے جبکہ چکنی زمین دیر تک نمی رکھتی ہے۔",
        "شدید گرمی میں پانی صبح سویرے یا شام کو لگائیں تاکہ دھوپ سے ضائع نہ ہو۔",
      ],
      ps: [
        "د تیوب ویل له چالانولو مخکې د باران وړاندوینه وګورئ؛ له 10 ملي متر زیات باران پر مهال اوبه مه ورکوئ.",
        "شګلنه خاوره کم او ژر اوبه غواړي خو خټینه خاوره لندبل ډېر وخت ساتي.",
        "په سخته ګرمۍ کې سهار وختي یا ماښام اوبه ورکړئ ترڅو تبخیر کم شي.",
      ],
    },
  },
  {
    id: "guide_spray_safety",
    cropId: "tomato",
    title: {
      en: "Safe Leaf Inspection & Crop Spraying Rules",
      ur: "پتوں کے معائنے اور محفوظ سپرے کے اصول",
      ps: "د پاڼو کتنې او خوندي دوا شیندلو اصول",
    },
    summary: {
      en: "Protect your health, beneficial insects, and harvest safety on every field check.",
      ur: "فصل، صحت اور مفید کیڑوں کے تحفظ کے لیے ضروری احتیاطی تدابیر۔",
      ps: "ستاسو د روغتیا او ګټورو حشراتو د ساتنې لپاره اړین اصول.",
    },
    steps: {
      en: [
        "Never guess chemical doses or mix multiple pesticides in one tank without expert advice.",
        "Always wear long sleeves, gloves, and a cloth mask when spraying, and spray along wind direction.",
        "Respect the pre-harvest waiting interval printed on the product label before picking vegetables or fruit.",
      ],
      ur: [
        "ماہر کے مشورے کے بغیر کبھی اندازے سے دوا یا دو مختلف زہریں آپس میں نہ ملائیں۔",
        "سپرے کرتے وقت پوری آستین، دستانے اور ماسک پہنیں اور ہوا کے رخ پر سپرے کریں۔",
        "سبزی یا پھل توڑنے سے پہلے دوا کے ڈبے پر لکھا حفاظتی وقفہ ضرور پورا کریں۔",
      ],
      ps: [
        "بې له کارپوه مشورې هېڅکله په اټکل اندازه مه ورکوئ او بېلابېلې دواګانې مه ګډوئ.",
        "د دوا شیندلو پر مهال اوږده لستوڼي، دستکشې او ماسک وکاروئ.",
        "د سبزیجاتو له ټولولو مخکې پر بوتل لیکلې د انتظار ورځې خامخا پوره کړئ.",
      ],
    },
  },
];
