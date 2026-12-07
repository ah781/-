import { Calendar, ChevronDown } from "lucide-react";
import { useState } from "react";
import suntreeBreakers from "@/assets/suntree-breakers.webp";
import { PERIOD_OPTIONS, type PeriodKey } from "@/data/dashboard-data";

interface WelcomeBannerProps {
  period: PeriodKey;
  onPeriodChange: (next: PeriodKey) => void;
  storeActive: boolean | null;
  onToggleStoreActive: () => void;
}

export function WelcomeBanner({
  period,
  onPeriodChange,
  storeActive,
  onToggleStoreActive,
}: WelcomeBannerProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const activeLabel = PERIOD_OPTIONS.find((p) => p.key === period)?.label ?? "آخر 30 يوماً";

  return (
    <section className="suntree-banner-bg relative overflow-hidden rounded-[18px] text-primary-foreground shadow-sm">
      {/* Left product visual */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[43%] sm:w-[34%]">
        <img
          src={suntreeBreakers}
          alt="قواطع سنتري الكهربائية"
          className="suntree-breakers-mask h-full w-full object-cover object-center"
        />
      </div>

      {/* Right text & pills */}
      <div className="relative z-10 flex min-h-[136px] flex-col justify-between p-3.5 pr-4 sm:min-h-[156px] sm:p-5">
        <div className="max-w-[70%] sm:max-w-[68%]">
          <h1 className="text-[14.5px] font-extrabold leading-snug tracking-tight whitespace-nowrap sm:text-2xl">
            مرحبًا بك في لوحة تحكم سنتري <span aria-hidden="true">👋</span>
          </h1>
          <p className="mt-0.5 text-[12px] font-medium opacity-90 sm:text-[15px]">
            أدر متجرك بكل سهولة
          </p>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            disabled={storeActive === null} onClick={onToggleStoreActive}
            className="flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[11.5px] font-bold text-foreground shadow-sm transition-transform active:scale-[0.98] sm:px-3.5 sm:text-xs"
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                storeActive ? "bg-chart-line" : "bg-muted-foreground"
              }`}
            />
            <span>حالة المتجر :</span>
            <span className={storeActive ? "text-status-completed-fg" : "text-muted-foreground"}>
              {storeActive === null ? "غير متاح" : storeActive ? "فعال" : "متوقف"}
            </span>
          </button>

          <span className="h-4 w-px bg-primary-foreground/45" aria-hidden="true" />

          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[11.5px] font-semibold text-foreground shadow-sm transition-transform active:scale-[0.98] sm:px-3.5 sm:text-xs"
            >
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{activeLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>

            {dropdownOpen && (
              <div className="absolute top-9 right-0 z-30 w-36 rounded-xl border border-border bg-card p-1 text-foreground shadow-lg">
                {PERIOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      onPeriodChange(opt.key);
                      setDropdownOpen(false);
                    }}
                    className={`w-full rounded-lg px-2.5 py-1.5 text-right text-xs font-semibold transition-colors ${
                      opt.key === period
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}