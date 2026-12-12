import { useMemo, useState } from "react";
import {
  Bug,
  CalendarDays,
  Calculator,
  Droplets,
  FlaskConical,
  Sprout,
  Wheat,
} from "lucide-react";
import { MAIN_CROPS, PAKISTAN_DISTRICTS } from "../data/pakistanData";
import { getCropCalendar } from "../data/agronomyData";
import type { FarmerProfile, ScreenId } from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";

interface CropCalendarScreenProps {
  profile: FarmerProfile;
  t: TranslationBundle;
  onNavigate: (screen: ScreenId) => void;
}

function addDaysFormatted(
  baseDateStr: string,
  offsetDays: number,
  lang: "en" | "ur" | "ps"
): string {
  const ms = Date.parse(`${baseDateStr}T00:00:00Z`);
  if (!Number.isFinite(ms)) return "";
  const dt = new Date(ms + offsetDays * 86400000);
  const locale = lang === "ur" ? "ur-PK" : lang === "ps" ? "ps-AF" : "en-PK";
  try {
    return dt.toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return dt.toISOString().slice(5, 10);
  }
}

export function CropCalendarScreen({
  profile,
  t,
  onNavigate,
}: CropCalendarScreenProps) {
  const lang = profile.language;
  const [selectedCrop, setSelectedCrop] = useState(
    profile.crops[0] || "wheat"
  );
  const [sowingDate, setSowingDate] = useState(
    profile.primarySowingDate ||
      new Date(Date.now() - 25 * 86400000).toISOString().slice(0, 10)
  );

  const districtObj =
    PAKISTAN_DISTRICTS.find((d) => d.id === profile.districtId) ||
    PAKISTAN_DISTRICTS[0];

  const districtName = profile.customDistrict?.trim()
    ? profile.customDistrict.trim()
    : districtObj.names[lang];

  const calendar = useMemo(() => getCropCalendar(selectedCrop), [selectedCrop]);

  const regionalWindow = useMemo(() => {
    const coolIds = new Set([
      "swat",
      "chitral",
      "upper_dir",
      "lower_dir",
      "shangla",
      "buner",
      "abbottabad",
      "mansehra",
      "battagram",
      "murree",
      "quetta",
      "ziarat",
      "kalat",
      "mastung",
      "pishin",
      "killa_abdullah",
      "loralai",
      "zhob",
      "gilgit",
      "skardu",
      "hunza",
      "diamer",
      "muzaffarabad",
      "bagh",
      "rawalakot",
    ]);
    if (coolIds.has(districtObj.id)) {
      return calendar.recommendedSowingWindow.coolHighlands[lang];
    }
    const warmIds = new Set([
      "multan",
      "bahawalpur",
      "bahawalnagar",
      "rahim_yar_khan",
      "dera_ghazi_khan",
      "muzaffargarh",
      "kot_addu",
      "taunsa",
      "layyah",
      "rajanpur",
      "lodhran",
      "vehari",
      "khanewal",
      "sukkur",
      "larkana",
      "hyderabad",
      "mirpurkhas",
      "shaheed_benazirabad",
      "nasirabad",
      "jaffarabad",
      "jhal_magsi",
      "sohbatpur",
      "sibi",
      "lasbela",
      "turbat",
      "panjgur",
      "khuzdar",
      "di_khan",
      "tank",
      "bannu",
      "lakki_marwat",
    ]);
    if (warmIds.has(districtObj.id) || districtObj.province === "sindh") {
      return calendar.recommendedSowingWindow.warmPlains[lang];
    }
    return calendar.recommendedSowingWindow.centralPunjabKp[lang];
  }, [calendar, districtObj.id, districtObj.province, lang]);

  const daysSinceSowing = useMemo(() => {
    const ms = Date.parse(`${sowingDate}T00:00:00Z`);
    if (!Number.isFinite(ms)) return 25;
    return Math.max(0, Math.floor((Date.now() - ms) / 86400000));
  }, [sowingDate]);

  const stageIcons = {
    sow: Sprout,
    fertilize: FlaskConical,
    irrigate: Droplets,
    pest_monitor: Bug,
    harvest: Wheat,
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-10 space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C15]">
          {t.cropCalendar.title}
        </h1>
        <p className="text-sm sm:text-base text-[#425449]">
          {t.cropCalendar.subtitle}
        </p>
      </div>

      {/* Offline Availability Banner */}
      <div className="rounded-2xl bg-[#EDF5F0] border border-[#C7DEC9] px-4 py-3 text-xs sm:text-sm font-semibold text-[#1B5E3A]">
        {t.cropCalendar.offlineNote}
      </div>

      {/* Controls Card */}
      <section className="kd-card rounded-3xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="calendar-crop-select"
              className="block text-sm font-extrabold text-[#111C15]"
            >
              {t.cropCalendar.cropLabel}
            </label>
            <select
              id="calendar-crop-select"
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-[#F4F5F0] text-base font-bold text-[#111C15]"
            >
              {MAIN_CROPS.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {crop.names[lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="calendar-sowing-date"
              className="block text-sm font-extrabold text-[#111C15]"
            >
              {t.cropCalendar.sowingDateLabel}
            </label>
            <input
              id="calendar-sowing-date"
              type="date"
              value={sowingDate}
              onChange={(e) => setSowingDate(e.target.value)}
              className="w-full min-h-[48px] px-4 rounded-xl border border-[#C7D1C0] bg-white text-base font-bold text-[#111C15] tabular-nums"
            />
          </div>
        </div>

        {/* Regional & Season Summary Row (unboxed tabular metadata) */}
        <div className="pt-3 border-t border-[#EAEFEA] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm">
          <div>
            <div className="text-[#425449] font-semibold">
              {t.cropCalendar.districtLabel} · {t.cropCalendar.seasonLabel}
            </div>
            <div className="font-extrabold text-[#111C15]">
              {districtName} · {calendar.seasonLabel[lang]}
            </div>
          </div>
          <div>
            <div className="text-[#425449] font-semibold">
              {t.cropCalendar.recommendedSowLabel}
            </div>
            <div className="font-extrabold text-[#1B5E3A]">{regionalWindow}</div>
          </div>
          <div>
            <div className="text-[#425449] font-semibold">
              {t.cropCalendar.durationLabel}
            </div>
            <div className="font-extrabold text-[#111C15] tabular-nums">
              {calendar.durationDays} {t.cropCalendar.daysUnit}
            </div>
          </div>
        </div>
      </section>

      {/* 5-Stage Action Timeline */}
      <section className="space-y-3">
        {calendar.stages.map((stage) => {
          const Icon = stageIcons[stage.id];
          const isCurrent =
            daysSinceSowing >= stage.startDay && daysSinceSowing <= stage.endDay;
          const startStr = addDaysFormatted(sowingDate, stage.startDay, lang);
          const endStr = addDaysFormatted(sowingDate, stage.endDay, lang);

          return (
            <article
              key={stage.id}
              className={`kd-card rounded-3xl p-4 sm:p-5 flex items-start gap-4 ${
                isCurrent ? "ring-2 ring-[#1B5E3A] bg-[#F6FAF7]" : ""
              }`}
            >
              <span
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  isCurrent
                    ? "bg-[#1B5E3A] text-white"
                    : "bg-[#EDF5F0] text-[#1B5E3A]"
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-[#1B5E3A]">
                      {t.cropCalendar.stageTitles[stage.id]}
                    </span>
                    <span aria-hidden="true" className="text-[#94A39B]">
                      ·
                    </span>
                    <span className="text-xs font-bold text-[#425449] tabular-nums">
                      {startStr && endStr ? `${startStr} – ${endStr}` : `Day ${stage.windowDays}`}
                    </span>
                  </div>

                  {isCurrent && (
                    <span className="text-xs font-extrabold text-[#1B5E3A] inline-flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.cropCalendar.currentStageTag}</span>
                    </span>
                  )}
                </div>

                <h2 className="text-base sm:text-lg font-extrabold text-[#111C15]">
                  {stage.title[lang]}
                </h2>

                <p className="text-sm text-[#2E4035] leading-relaxed">
                  {stage.action[lang]}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      {/* Quick Actions to Water Planner & Fertilizer Calculator */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate("water_planner")}
          className="min-h-[52px] px-5 rounded-2xl bg-[#155E75] hover:bg-[#114B5E] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2"
        >
          <Droplets className="w-5 h-5" aria-hidden="true" />
          <span>{t.cropCalendar.openWaterBtn}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate("fertilizer_calculator")}
          className="min-h-[52px] px-5 rounded-2xl bg-[#1B5E3A] hover:bg-[#13462A] text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2"
        >
          <Calculator className="w-5 h-5" aria-hidden="true" />
          <span>{t.cropCalendar.openFertBtn}</span>
        </button>
      </div>
    </div>
  );
}
