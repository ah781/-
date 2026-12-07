import {
  Boxes,
  ChevronLeft,
  Coins,
  ImagePlus,
  Landmark,
  Layers,
  PlusSquare,
  Settings,
  ShoppingCart,
  Tag,
  TrendingUp,
  Zap,
} from "lucide-react";
import type { PeriodStats } from "@/data/dashboard-data";
import { Button } from "@/components/ui/button";

interface KpiAndQuickActionsProps {
  stats: PeriodStats;
  onQuickAction: (actionLabel: string) => void;
  onViewAllActions: () => void;
}

const QUICK_ACTIONS = [
  { id: "add-product", label: "إضافة منتج", icon: PlusSquare },
  { id: "add-category", label: "إضافة قسم", icon: Layers },
  { id: "add-banner", label: "إضافة بنر", icon: ImagePlus },
  { id: "manage-orders", label: "إدارة الطلبات", icon: ShoppingCart },
  { id: "add-bank", label: "إضافة حساب بنكي", icon: Landmark },
  { id: "manage-stock", label: "إدارة المخزون", icon: Boxes },
  { id: "add-offer", label: "إضافة عرض", icon: Tag },
  { id: "store-settings", label: "إعدادات المتجر", icon: Settings },
] as const;

export function KpiAndQuickActions({
  stats,
  onQuickAction,
  onViewAllActions,
}: KpiAndQuickActionsProps) {
  return (
    <>
      {/* KPI Row */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-3.5" aria-label="ملخص الأداء">
        {/* Total Sales */}
        <div className="rounded-[16px] border border-kpi-sales-border bg-kpi-sales-bg p-3 shadow-2xs sm:p-4">
          <div className="flex items-start gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-kpi-sales-icon-bg text-status-completed-fg sm:h-11 sm:w-11">
              <Coins className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <div className="min-w-0 flex-1 text-right">
              <p className="text-[12px] font-semibold text-foreground/85 sm:text-[13px]">
                إجمالي المبيعات
              </p>
              <p className="mt-0.5 flex flex-wrap items-baseline gap-1 font-extrabold text-foreground">
                <span className="text-[20px] leading-tight tabular-nums sm:text-[26px]">
                  {stats.totalSales}
                </span>
                <span className="text-[12px] font-bold sm:text-sm">ريال</span>
              </p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[10.5px] sm:text-xs">
            <span className="font-extrabold text-status-completed-fg" dir="ltr">
              {stats.salesGrowth}
            </span>
            <TrendingUp className="h-3.5 w-3.5 text-status-completed-fg" strokeWidth={2.3} />
            <span className="truncate text-muted-foreground">مقارنة بالفترة السابقة</span>
          </div>
        </div>

        {/* Total Orders */}
        <div className="rounded-[16px] border border-kpi-orders-border bg-kpi-orders-bg p-3 shadow-2xs sm:p-4">
          <div className="flex items-start gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-kpi-orders-icon-bg text-kpi-orders-icon sm:h-11 sm:w-11">
              <ShoppingCart className="h-5 w-5" strokeWidth={1.9} />
            </div>
            <div className="min-w-0 flex-1 text-right">
              <p className="text-[12px] font-semibold text-foreground/85 sm:text-[13px]">
                إجمالي الطلبات
              </p>
              <p className="mt-0.5 text-[22px] font-extrabold leading-tight tabular-nums text-foreground sm:text-[26px]">
                {stats.totalOrders}
              </p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[10.5px] sm:text-xs">
            <span className="font-extrabold text-status-completed-fg" dir="ltr">
              {stats.ordersGrowth}
            </span>
            <TrendingUp className="h-3.5 w-3.5 text-status-completed-fg" strokeWidth={2.3} />
            <span className="truncate text-muted-foreground">مقارنة بالفترة السابقة</span>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="suntree-card p-3.5 sm:p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Zap
              className="h-4.5 w-4.5 fill-status-completed-fg text-status-completed-fg"
              strokeWidth={1.5}
            />
            <h2 className="text-[15.5px] font-extrabold text-foreground sm:text-[17px]">
              إجراءات سريعة
            </h2>
          </div>
          <Button variant="ghost"
            type="button"
            onClick={onViewAllActions}
            className="flex items-center gap-0.5 text-[12px] font-bold text-status-completed-fg transition-opacity hover:opacity-80"
          >
            <span>عرض الكل</span>
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
          {QUICK_ACTIONS.map(({ id, label, icon: Icon }) => (
            <Button variant="ghost"
              key={id}
              type="button"
              onClick={() => onQuickAction(label)}
              className="h-auto min-h-20 flex flex-col items-center justify-center gap-1.5 rounded-xl bg-action-tile-bg px-1 py-3 text-center transition-colors hover:bg-action-tile-hover active:scale-[0.98] sm:py-3.5"
            >
              <Icon className="h-5.5 w-5.5 text-primary sm:h-6 sm:w-6" strokeWidth={1.75} />
              <span className="whitespace-normal text-[10.5px] font-bold leading-tight text-foreground sm:text-xs">
                {label}
              </span>
            </Button>
          ))}
        </div>
      </section>
    </>
  );
}