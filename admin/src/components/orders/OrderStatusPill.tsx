import {
  Check,
  Hourglass,
  Settings,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { ORDER_STATUS_LABEL, type OrderRowStatus } from "@/data/orders-data";

export const ORDER_STATUS_META: Record<
  OrderRowStatus,
  { label: string; pill: string; icon: LucideIcon }
> = {
  pending: {
    label: ORDER_STATUS_LABEL.pending,
    pill: "bg-status-pending-bg text-status-pending-fg",
    icon: Hourglass,
  },
  preparing: {
    label: ORDER_STATUS_LABEL.preparing,
    pill: "bg-status-preparing-bg text-status-preparing-fg",
    icon: Settings,
  },
  shipping: {
    label: ORDER_STATUS_LABEL.shipping,
    pill: "bg-status-shipping-bg text-status-shipping-fg",
    icon: Truck,
  },
  completed: {
    label: ORDER_STATUS_LABEL.completed,
    pill: "bg-status-completed-bg text-status-completed-fg",
    icon: Check,
  },
  cancelled: {
    label: ORDER_STATUS_LABEL.cancelled,
    pill: "bg-status-cancelled-bg text-status-cancelled-fg",
    icon: XCircle,
  },
};

export function OrderStatusPill({ status }: { status: OrderRowStatus }) {
  const meta = ORDER_STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center justify-center gap-0.5 rounded-lg px-1 py-[3px] text-[8.5px] font-bold whitespace-nowrap sm:min-w-[108px] sm:gap-1 sm:px-2.5 sm:py-1 sm:text-[11px] ${meta.pill}`}
    >
      <Icon className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" strokeWidth={2.2} />
      <span>{meta.label}</span>
    </span>
  );
}
