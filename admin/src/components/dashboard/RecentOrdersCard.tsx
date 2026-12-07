import {
  Calendar,
  Check,
  ChevronLeft,
  Hourglass,
  Settings,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { type OrderItem, type OrderStatus } from "@/data/dashboard-data";

interface RecentOrdersCardProps {
  orders: OrderItem[]; message: string;
  onSelectOrder: (order: OrderItem) => void;
  onViewAllOrders: () => void;
}

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; className: string; icon: typeof Check }
> = {
  cancelled: { label: "ملغي", className: "bg-muted text-muted-foreground", icon: Hourglass },
  completed: {
    label: "مكتمل",
    className: "bg-status-completed-bg text-status-completed-fg",
    icon: Check,
  },
  shipping: {
    label: "قيد التوصيل",
    className: "bg-status-shipping-bg text-status-shipping-fg",
    icon: Truck,
  },
  preparing: {
    label: "قيد التجهيز",
    className: "bg-status-preparing-bg text-status-preparing-fg",
    icon: Settings,
  },
  pending: {
    label: "بانتظار التأكيد",
    className: "bg-status-pending-bg text-status-pending-fg",
    icon: Hourglass,
  },
};

export function RecentOrdersCard({ orders, message, onSelectOrder, onViewAllOrders }: RecentOrdersCardProps) {
  return (
    <section className="suntree-card p-3.5 sm:p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <ShoppingCart className="h-5 w-5 text-status-completed-fg" strokeWidth={2} />
          <h2 className="text-[15.5px] font-extrabold text-foreground sm:text-[17px]">
            آخر الطلبات
          </h2>
        </div>
        <button
          type="button"
          onClick={onViewAllOrders}
          className="flex items-center gap-0.5 text-[12px] font-bold text-status-completed-fg transition-opacity hover:opacity-80"
        >
          <span>عرض الكل</span>
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2.5 divide-y divide-border/80">
        {message && <p className="py-4 text-sm">{message}</p>}
        {orders.map((order) => {
          const status = STATUS_CONFIG[order.status];
          const StatusIcon = status.icon;
          return (
            <button
              key={order.id}
              type="button"
              onClick={() => onSelectOrder(order)}
              className="grid w-full grid-cols-[68px_44px_1fr_auto_auto_12px] items-center gap-1 py-2.5 text-right transition-colors hover:bg-muted/45 sm:grid-cols-[120px_76px_1fr_100px_124px_20px] sm:gap-3 sm:px-2"
            >
              {/* Date/Time */}
              <span className="flex items-center gap-0.5 text-[9.5px] font-medium text-muted-foreground sm:gap-1 sm:text-xs">
                <Calendar className="h-3 w-3 shrink-0 opacity-75 sm:h-3.5 sm:w-3.5" />
                <span className="truncate">{order.time}</span>
              </span>

              {/* Order ID */}
              <span className="text-[10.5px] font-extrabold tabular-nums text-foreground sm:text-xs" dir="ltr">
                {order.id}
              </span>

              {/* Customer Name */}
              <span className="truncate text-[10.5px] font-semibold text-foreground sm:text-xs">
                {order.customer}
              </span>

              {/* Amount */}
              <span className="whitespace-nowrap text-[10.5px] font-extrabold tabular-nums text-foreground sm:text-xs">
                {order.amount} <span className="text-[9.5px] font-semibold">ريال</span>
              </span>

              {/* Status Pill */}
              <span
                className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-[9.5px] font-bold whitespace-nowrap sm:min-w-[96px] sm:px-2.5 sm:text-[11px] ${status.className}`}
              >
                <StatusIcon className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                <span>{status.label}</span>
              </span>

              {/* Chevron */}
              <ChevronLeft className="h-3.5 w-3.5 justify-self-end text-muted-foreground" />
            </button>
          );
        })}
      </div>
    </section>
  );
}