import { ArrowLeft, ArrowRight, Sprout, UserCheck } from "lucide-react";
import type { Language } from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";

interface TopBarProps {
  language: Language;
  t: TranslationBundle;
  showBack: boolean;
  showFarmShortcut?: boolean;
  onBack: () => void;
  onOpenFarm?: () => void;
  onSelectLanguage: (lang: Language) => void;
}

const LANG_OPTIONS: Array<{ code: Language; label: string }> = [
  { code: "en", label: "EN" },
  { code: "ur", label: "اردو" },
  { code: "ps", label: "پښتو" },
];

export function TopBar({
  language,
  t,
  showBack,
  showFarmShortcut = false,
  onBack,
  onOpenFarm,
  onSelectLanguage,
}: TopBarProps) {
  const isRtl = language === "ur" || language === "ps";

  return (
    <header className="sticky top-0 z-30 h-[52px] bg-[#F4F5F0]/90 backdrop-blur-md border-b border-[#DCE2D7]">
      <div className="max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {showBack ? (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] min-w-[44px] px-2.5 -ms-2 rounded-xl flex items-center gap-1.5 text-[#111C15] font-bold hover:bg-[#E4EAE0] active:scale-[0.98] transition-colors whitespace-nowrap shrink-0"
              aria-label={t.backLabel}
            >
              {isRtl ? (
                <ArrowRight className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
              ) : (
                <ArrowLeft className="w-5 h-5 text-[#1B5E3A]" aria-hidden="true" />
              )}
              <span className="text-sm">{t.backLabel}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#1B5E3A] to-[#13462A] text-white flex items-center justify-center shadow-xs shrink-0">
                <Sprout className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#111C15] whitespace-nowrap shrink-0">
                {t.appName}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {showFarmShortcut && onOpenFarm && (
            <button
              type="button"
              onClick={onOpenFarm}
              aria-label={t.navFarm}
              title={t.navFarm}
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-[#E7ECE3] hover:bg-[#DCE5D7] text-[#1B5E3A] flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] shrink-0"
            >
              <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline text-xs font-bold whitespace-nowrap">
                {t.navFarm}
              </span>
            </button>
          )}
          <div
            className="flex items-center gap-0.5 bg-[#E7ECE3] p-0.5 rounded-xl shrink-0 border border-[#D8E0D2]"
            role="group"
            aria-label="Language"
          >
            {LANG_OPTIONS.map((opt) => {
              const active = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onSelectLanguage(opt.code)}
                  aria-pressed={active}
                  className={`min-h-[36px] px-2.5 sm:px-3 rounded-[10px] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? "bg-[#1B5E3A] text-white shadow-xs"
                      : "text-[#2E4035] hover:bg-white/70"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
