import type { CropOption, DistrictOption } from "../types/kisan";

export const PAKISTAN_DISTRICTS: DistrictOption[] = [
  { id: "multan", province: "punjab", lat: 30.1575, lon: 71.5249, names: { en: "Multan", ur: "ملتان", ps: "ملتان" } },
  { id: "bahawalpur", province: "punjab", lat: 29.3956, lon: 71.6836, names: { en: "Bahawalpur", ur: "بہاولپور", ps: "بهاولپور" } },
  { id: "faisalabad", province: "punjab", lat: 31.4504, lon: 73.1350, names: { en: "Faisalabad", ur: "فیصل آباد", ps: "فیصل آباد" } },
  { id: "sahiwal", province: "punjab", lat: 30.6682, lon: 73.1114, names: { en: "Sahiwal", ur: "ساہیوال", ps: "ساهيوال" } },
  { id: "sargodha", province: "punjab", lat: 32.0836, lon: 72.6711, names: { en: "Sargodha", ur: "سرگودھا", ps: "سرګودھا" } },
  { id: "gujranwala", province: "punjab", lat: 32.1877, lon: 74.1945, names: { en: "Gujranwala", ur: "گوجرانوالہ", ps: "ګوجرانواله" } },
  { id: "rahim_yar_khan", province: "punjab", lat: 28.4212, lon: 70.2989, names: { en: "Rahim Yar Khan", ur: "رحیم یار خان", ps: "رحیم یار خان" } },
  { id: "okara", province: "punjab", lat: 30.8081, lon: 73.4458, names: { en: "Okara", ur: "اوکاڑہ", ps: "اوکاړه" } },
  { id: "lahore", province: "punjab", lat: 31.5204, lon: 74.3587, names: { en: "Lahore", ur: "لاہور", ps: "لاهور" } },
  { id: "sukkur", province: "sindh", lat: 27.7052, lon: 68.8574, names: { en: "Sukkur", ur: "سکھر", ps: "سکھر" } },
  { id: "larkana", province: "sindh", lat: 27.5590, lon: 68.2120, names: { en: "Larkana", ur: "لاڑکانہ", ps: "لاړکانه" } },
  { id: "hyderabad", province: "sindh", lat: 25.3960, lon: 68.3578, names: { en: "Hyderabad", ur: "حیدرآباد", ps: "حیدرآباد" } },
  { id: "mirpurkhas", province: "sindh", lat: 25.5276, lon: 69.0159, names: { en: "Mirpurkhas", ur: "میرپورخاص", ps: "میرپورخاص" } },
  { id: "shaheed_benazirabad", province: "sindh", lat: 26.2442, lon: 68.4100, names: { en: "Nawabshah", ur: "نوابشاہ", ps: "نوابشاه" } },
  { id: "peshawar", province: "kp", lat: 34.0151, lon: 71.5249, names: { en: "Peshawar", ur: "پشاور", ps: "پېښور" } },
  { id: "mardan", province: "kp", lat: 34.1986, lon: 72.0404, names: { en: "Mardan", ur: "مردان", ps: "مردان" } },
  { id: "swat", province: "kp", lat: 35.2227, lon: 72.4258, names: { en: "Swat", ur: "سوات", ps: "سوات" } },
  { id: "charsadda", province: "kp", lat: 34.1453, lon: 71.7308, names: { en: "Charsadda", ur: "چارسدہ", ps: "چارسده" } },
  { id: "di_khan", province: "kp", lat: 31.8326, lon: 70.9024, names: { en: "D.I. Khan", ur: "ڈیرہ اسماعیل خان", ps: "ډیره اسماعیل خان" } },
  { id: "swabi", province: "kp", lat: 34.1202, lon: 72.4698, names: { en: "Swabi", ur: "صوابی", ps: "صوابۍ" } },
  { id: "quetta", province: "balochistan", lat: 30.1798, lon: 66.9750, names: { en: "Quetta", ur: "کوئٹہ", ps: "کوټه" } },
  { id: "nasirabad", province: "balochistan", lat: 28.5753, lon: 68.1818, names: { en: "Nasirabad", ur: "نصیرآباد", ps: "نصیرآباد" } },
  { id: "jaffarabad", province: "balochistan", lat: 28.4310, lon: 68.1419, names: { en: "Jaffarabad", ur: "جعفرآباد", ps: "جعفرآباد" } },
  { id: "gilgit", province: "north", lat: 35.9208, lon: 74.3144, names: { en: "Gilgit", ur: "گلگت", ps: "ګلګت" } },
  { id: "muzaffarabad", province: "north", lat: 34.3700, lon: 73.4711, names: { en: "Muzaffarabad", ur: "مظفرآباد", ps: "مظفرآباد" } },
];

export const MAIN_CROPS: CropOption[] = [
  { id: "wheat", names: { en: "Wheat", ur: "گندم", ps: "غنم" } },
  { id: "cotton", names: { en: "Cotton", ur: "کپاس", ps: "پنبه" } },
  { id: "rice", names: { en: "Rice", ur: "چاول", ps: "وریجې" } },
  { id: "sugarcane", names: { en: "Sugarcane", ur: "گنا", ps: "ګني" } },
  { id: "maize", names: { en: "Maize", ur: "مکئی", ps: "جوار" } },
  { id: "mango", names: { en: "Mango", ur: "آم", ps: "ام" } },
  { id: "potato", names: { en: "Potato", ur: "آلو", ps: "الوګان" } },
  { id: "tomato", names: { en: "Tomato", ur: "ٹماٹر", ps: "ټماټر" } },
  { id: "onion", names: { en: "Onion", ur: "پیاز", ps: "پیاز" } },
  { id: "chilli", names: { en: "Chilli", ur: "مرچ", ps: "مرچکی" } },
];

export const SAMPLE_LEAVES = [
  {
    id: "wheat_rust",
    src: "/src/assets/images/sample_wheat_rust_1796920672100.jpg",
    labels: {
      en: "Wheat Leaf Sample",
      ur: "گندم کا پتا (نمونہ)",
      ps: "د غنمو پاڼه (بېلګه)",
    },
  },
  {
    id: "cotton_healthy",
    src: "/src/assets/images/sample_cotton_healthy_1796920672345.jpg",
    labels: {
      en: "Cotton Leaf Sample",
      ur: "کپاس کا پتا (نمونہ)",
      ps: "د پنبې پاڼه (بېلګه)",
    },
  },
];

export const PAKISTAN_MANDIS = [
  { id: "lahore", names: { en: "Lahore", ur: "لاہور", ps: "لاهور" } },
  { id: "multan", names: { en: "Multan", ur: "ملتان", ps: "ملتان" } },
  { id: "faisalabad", names: { en: "Faisalabad", ur: "فیصل آباد", ps: "فیصل آباد" } },
  { id: "gujranwala", names: { en: "Gujranwala", ur: "گوجرانوالہ", ps: "ګوجرانواله" } },
  { id: "bahawalpur", names: { en: "Bahawalpur", ur: "بہاولپور", ps: "بهاولپور" } },
  { id: "sahiwal", names: { en: "Sahiwal", ur: "ساہیوال", ps: "ساهيوال" } },
  { id: "okara", names: { en: "Okara", ur: "اوکاڑہ", ps: "اوکاړه" } },
  { id: "sargodha", names: { en: "Sargodha", ur: "سرگودھا", ps: "سرګودھا" } },
  { id: "sukkur", names: { en: "Sukkur", ur: "سکھر", ps: "سکھر" } },
  { id: "hyderabad", names: { en: "Hyderabad", ur: "حیدرآباد", ps: "حیدرآباد" } },
  { id: "peshawar", names: { en: "Peshawar", ur: "پشاور", ps: "پېښور" } },
  { id: "mardan", names: { en: "Mardan", ur: "مردان", ps: "مردان" } },
];
