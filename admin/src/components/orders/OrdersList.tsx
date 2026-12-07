import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Package,
  Phone,
  User,
} from "lucide-react";
import { OrderStatusPill } from "@/components/orders/OrderStatusPill";
import type { OrderRow } from "@/data/orders-data";

interface OrdersListProps {
  rows: OrderRow[];
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  onSelect: (order: OrderRow) => void;
}

function itemsLabel(count: number) {
  if (count === 1 || count === 2) return "صنف";
  if (count <= 10) return "أصناف";
  return "صنفاً";
}

function pageWindow(page: number, totalPages: number) {
  const start = Math.min(Math.max(1, page - 2), Math.max(1, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export function OrdersList({
  rows,
  page,
  totalPages,
  total,
  onPageChange,
  onSelect,
}: OrdersListProps) {
  const pages = pageWindow(page, totalPages);

  return (
    <section className="suntree-card p-2.5 sm:p-4">
      <div className="divide-y divide-border/80">
        {rows.map((order) => (
          <button
            key={order.id}
            type="button"
            onClick={() => onSelect(order)}
            className="grid w-full grid-cols-[40px_minmax(0,1.05fr)_minmax(0,1.25fr)_minmax(0,0.75fr)_auto_22px] items-center gap-[3px] px-1 py-2.5 text-right transition-colors hover:bg-muted/45 sm:grid-cols-[68px_minmax(0,1.15fr)_minmax(0,1.35fr)_minmax(0,1fr)_auto_32px] sm:gap-3 sm:px-2"
          >
            <img
              src={order.image}
              alt={order.product}
              loading="lazy"
              className="h-10 w-10 rounded-lg border border-border bg-muted object-cover sm:h-16 sm:w-16 sm:rounded-xl"
            />

            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-[10.5px] font-extrabold tabular-nums sm:text-[13px]" dir="ltr">
                {order.id}
              </span>
              <span className="flex items-center gap-0.5 text-[8px] font-medium text-muted-foreground sm:text-[11px]">
                <Calendar className="h-2.5 w-2.5 shrink-0 opacity-80" />
                <span className="truncate">{order.date}</span>
              </span>
            </span>

            <span className="flex min-w-0 flex-col gap-1">
              <span className="flex min-w-0 items-center gap-0.5 text-[10px] font-bold text-foreground sm:text-[13px]">
                <User className="h-2.5 w-2.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{order.customer}</span>
              </span>
              <span className="flex min-w-0 items-center gap-0.5 text-[8.5px] font-medium text-muted-foreground tabular-nums sm:text-[11px]">
                <Phone className="h-2.5 w-2.5 shrink-0 opacity-80" />
                <span className="truncate" dir="ltr">
                  {order.phone}
                </span>
              </span>
            </span>

            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-[10.5px] font-extrabold whitespace-nowrap tabular-nums text-foreground sm:text-[13px]">
                {order.amount.toLocaleString("en-US")}{" "}
                <span className="text-[8.5px] font-bold sm:text-[11px]">ريال</span>
              </span>
              <span className="flex items-center gap-0.5 text-[8.5px] font-medium text-muted-foreground sm:text-[11px]">
                <Package className="h-2.5 w-2.5 shrink-0 opacity-80" />
                <span className="truncate">
                  {order.items} {itemsLabel(order.items)}
                </span>
              </span>
            </span>

            <OrderStatusPill status={order.status} />

            <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-border text-muted-foreground sm:h-8 sm:w-8">
              <ChevronLeft className="h-3 w-3 sm:h-4 sm:w-4" />
            </span>
          </button>
        ))}

        {rows.length === 0 && (
          <p className="py-10 text-center text-[13px] font-semibold text-muted-foreground">
            لا توجد طلبات مطابقة للبحث
          </p>
        )}
      </div>

      <div className="mt-1 flex items-center justify-between gap-2 border-t border-border pt-2.5">
        <span className="text-[11px] font-semibold text-muted-foreground sm:text-[13px]">
          عرض {rows.length} من {total} طلب
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="الصفحة السابقة"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40 sm:h-9 sm:w-9"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          {pages.map((number) => (
            <button
              key={number}
              type="button"
              aria-current={number === page ? "page" : undefined}
              onClick={() => onPageChange(number)}
              className={`h-7 w-7 rounded-lg text-[11px] font-extrabold tabular-nums transition-colors sm:h-9 sm:w-9 sm:text-[13px] ${
                number === page
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "border border-border text-foreground/80 hover:bg-muted"
              }`}
            >
              {number}
            </button>
          ))}

          <button
            type="button"
            aria-label="الصفحة التالية"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted disabled:opacity-40 sm:h-9 sm:w-9"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
