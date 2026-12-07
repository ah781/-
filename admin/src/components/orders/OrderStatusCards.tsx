import { Hourglass, Settings, Truck, XCircle, type LucideIcon } from "lucide-react";
import {
  ORDER_STATUS_COUNTS,
  ORDER_STATUS_LABEL,
  type OrderRowStatus,
} from "@/data/orders-data";

const CARDS: Array<{
  key: OrderRowStatus;
  icon: LucideIcon;
  bg: string;
  iconBg: string;
  iconColor: string;
}> = [
  {
    key: "pending",
    icon: Hourglass,
    bg: "bg-order-pending-bg",
    iconBg: "bg-order-pending-icon-bg",
    iconColor: "text-order-pending-icon",
  },
  {
    key: "preparing",
    icon: Settings,
    bg: "bg-order-preparing-bg",
    iconBg: "bg-order-preparing-icon-bg",
    iconColor: "text-order-preparing-icon",
  },
  {
    key: "shipping",
    icon: Truck,
    bg: "bg-order-shipping-bg",
    iconBg: "bg-order-shipping-icon-bg",
    iconColor: "text-order-shipping-icon",
  },
  {
    key: "cancelled",
    icon: XCircle,
    bg: "bg-order-cancelled-bg",
    iconBg: "bg-order-cancelled-icon-bg",
    iconColor: "text-order-cancelled-icon",
  },
];

export function OrderStatusCards() {
  return (
    <section className="grid grid-cols-4 gap-1.5 sm:gap-3" aria-label="ملخص حالات الطلبات">
      {CARDS.map(({ key, icon: Icon, bg, iconBg, iconColor }) => (
        <div key={key} className={`rounded-[14px] p-1.5 sm:rounded-2xl sm:p-3 ${bg}`}>
          <div className="flex items-center justify-between gap-0.5">
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full sm:h-8 sm:w-8 ${iconBg} ${iconColor}`}
            >
              <Icon className="h-3 w-3 sm:h-4.5 sm:w-4.5" strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1 text-right text-[8px] font-bold leading-[1.25] text-foreground/85 sm:text-[12px]">
              {ORDER_STATUS_LABEL[key]}
            </span>
          </div>
          <p className="mt-1 text-center text-[17px] font-extrabold tabular-nums text-foreground sm:text-[25px]">
            {ORDER_STATUS_COUNTS[key]}
          </p>
        </div>
      ))}
    </section>
  );
}
