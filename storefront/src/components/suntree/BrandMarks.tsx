import type { BrandKey } from "@/data/catalog";

export function SuntreeLogo() {
  return <img src="/images/suntree-logo.png" alt="سنتري SUNTREE" className="h-[48px] w-[125px] object-contain" />;
}

export function NewProductsBadgeIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M8.5 14.5L7 21.5L12 19L17 21.5L15.5 14.5" fill="var(--primary)" fillOpacity="0.9" />
      <circle cx="12" cy="9.5" r="7.2" fill="var(--primary)" />
      <circle
        cx="12"
        cy="9.5"
        r="5.3"
        stroke="var(--primary-foreground)"
        strokeWidth="1.2"
        strokeOpacity="0.7"
      />
      <path
        d="M12 6.3L12.95 8.22L15.08 8.53L13.54 10.03L13.9 12.15L12 11.15L10.1 12.15L10.46 10.03L8.92 8.53L11.05 8.22L12 6.3Z"
        fill="var(--primary-foreground)"
      />
    </svg>
  );
}

export function FeaturedDiamondIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M6.5 4H17.5L22 10L12 21L2 10L6.5 4Z" fill="var(--primary)" />
      <path
        d="M9.5 4L8 10L12 21L16 10L14.5 4H9.5Z"
        fill="var(--primary-foreground)"
        fillOpacity="0.28"
      />
      <path
        d="M2 10H22"
        stroke="var(--primary-foreground)"
        strokeWidth="1.2"
        strokeOpacity="0.55"
      />
    </svg>
  );
}

export function FilledBagIcon({
  className = "h-5 w-5",
  handleColor = "currentColor",
}: {
  className?: string;
  handleColor?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M8.5 8V6.8C8.5 4.9 10.05 3.4 12 3.4C13.95 3.4 15.5 4.9 15.5 6.8V8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <rect x="4" y="7.5" width="16" height="13.2" rx="3.4" fill="currentColor" />
      <path
        d="M9.4 11.4C9.4 12.95 10.56 14.1 12 14.1C13.44 14.1 14.6 12.95 14.6 11.4"
        stroke={handleColor}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ProductBrandBadge({ brand }: { brand: Exclude<BrandKey, "suntree"> }) {
  if (brand === "liper") {
    return (
      <div className="inline-flex items-center gap-1.5" dir="ltr">
        <span className="inline-flex h-3 w-5 flex-col overflow-hidden rounded-[2px]">
          <span className="h-1/3 w-full bg-brand-ink" />
          <span className="h-1/3 w-full bg-brand-red" />
          <span className="h-1/3 w-full bg-brand-gold" />
        </span>
        <span className="font-latin text-[15px] font-black italic text-brand-liper">liper</span>
      </div>
    );
  }
  if (brand === "crown") {
    return (
      <div className="inline-flex flex-col leading-none" dir="ltr">
        <span className="font-latin text-[13px] font-black text-foreground">
          CRO<span className="text-brand-red">W</span>N
        </span>
        <span className="font-latin text-[6.5px] font-semibold text-muted-foreground">MICRO</span>
      </div>
    );
  }
  return (
    <div className="inline-flex flex-col leading-none" dir="ltr">
      <span className="font-latin text-[14px] font-black text-brand-red">CNC</span>
      <span className="font-latin text-[7px] font-semibold text-muted-foreground">ELECTRIC</span>
    </div>
  );
}
