import { Droplets, Home, ScanLine, ShieldAlert, TrendingUp } from "lucide-react";
import type { ScreenId } from "../types/kisan";
import type { TranslationBundle } from "../i18n/translations";

interface BottomNavProps {
  activeScreen: ScreenId;
  t: TranslationBundle;
  onNavigate: (screen: ScreenId) => void;
}

export function BottomNav({ activeScreen, t, onNavigate }: BottomNavProps) {
  const items: Array<{
    id: ScreenId;
    label: string;
    Icon: typeof Home;
  }> = [
    { id: "home", label: t.navHome, Icon: Home },
    { id: "crop_doctor", label: t.navDoctor, Icon: ScanLine },
    { id: "water_planner", label: t.navWater, Icon: Droplets },
    { id: "market_prices", label: t.navPrices, Icon: TrendingUp },
    { id: "pest_alerts", label: t.navAlerts, Icon: ShieldAlert },
  ];

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DCE2D7] pb-safe"
    >
      <div className="max-w-6xl mx-auto grid grid-cols-5 h-[58px]">
        {items.map(({ id, label, Icon }) => {
          const active = activeScreen === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={active ? "page" : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 px-1.5 transition-colors active:scale-[0.97] ${
                active
                  ? "text-[#1B5E3A] font-extrabold"
                  : "text-[#425449] font-semibold hover:text-[#111C15]"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 sm:inset-x-8 h-[2.5px] rounded-b-full bg-[#1B5E3A]"
                />
              )}
              <span
                className={`px-3 py-1 rounded-xl transition-colors ${
                  active ? "bg-[#E4EFE8]" : "bg-transparent"
                }`}
              >
                <Icon
                  className="w-5 h-5"
                  strokeWidth={active ? 2.4 : 2}
                  aria-hidden="true"
                />
              </span>
              <span className="text-[11px] leading-none whitespace-nowrap truncate max-w-full">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
