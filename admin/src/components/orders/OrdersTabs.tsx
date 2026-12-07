import {
  ORDER_STATUS_COUNTS,
  ORDER_STATUS_LABEL,
  ORDERS_TOTAL,
  type OrderRowStatus,
} from "@/data/orders-data";

export type OrdersTab = "all" | OrderRowStatus;

const TABS: Array<{ key: OrdersTab; label: string; count: number; tone?: string }> = [
  { key: "all", label: "الكل", count: ORDERS_TOTAL },
  { key: "pending", label: ORDER_STATUS_LABEL.pending, count: ORDER_STATUS_COUNTS.pending },
  { key: "preparing", label: ORDER_STATUS_LABEL.preparing, count: ORDER_STATUS_COUNTS.preparing },
  { key: "shipping", label: ORDER_STATUS_LABEL.shipping, count: ORDER_STATUS_COUNTS.shipping },
  {
    key: "completed",
    label: ORDER_STATUS_LABEL.completed,
    count: ORDER_STATUS_COUNTS.completed,
    tone: "text-status-completed-fg",
  },
  { key: "cancelled", label: ORDER_STATUS_LABEL.cancelled, count: ORDER_STATUS_COUNTS.cancelled },
];

interface OrdersTabsProps {
  active: OrdersTab;
  onChange: (tab: OrdersTab) => void;
}

export function OrdersTabs({ active, onChange }: OrdersTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="حالات الطلبات"
      className="-mx-3 flex gap-0.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:gap-1 sm:px-0"
    >
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={`flex shrink-0 items-center gap-0 rounded-full px-1 py-1.5 text-[9px] font-bold whitespace-nowrap transition-colors sm:gap-1 sm:px-4 sm:py-2 sm:text-[13px] ${
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : `text-foreground/75 hover:bg-muted/70 ${tab.tone ?? ""}`
            }`}
          >
            <span>{tab.label}</span>
            <span className="tabular-nums opacity-90">({tab.count})</span>
          </button>
        );
      })}
    </div>
  );
}
