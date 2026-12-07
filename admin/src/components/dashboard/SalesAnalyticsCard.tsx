import { BarChart3, Box, Coins, ShoppingCart } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PERIOD_OPTIONS, type PeriodKey, type PeriodStats } from "@/data/dashboard-data";

interface SalesAnalyticsCardProps {
  period: PeriodKey;
  onPeriodChange: (next: PeriodKey) => void;
  stats: PeriodStats;
}

export function SalesAnalyticsCard({
  period,
  onPeriodChange,
  stats,
}: SalesAnalyticsCardProps) {
  return (
    <section className="suntree-card p-3.5 sm:p-4">
      <div className="flex items-center gap-1.5">
        <BarChart3 className="h-5 w-5 text-status-completed-fg" strokeWidth={2} />
        <h2 className="text-[15.5px] font-extrabold text-foreground sm:text-[17px]">
          تحليل المبيعات
        </h2>
      </div>

      <div className="mt-3 grid grid-cols-[96px_1fr] gap-2 sm:grid-cols-[152px_1fr] sm:gap-4">
        {/* Right Summary Column (RTL first column) */}
        <div className="flex flex-col justify-between divide-y divide-border/75 rounded-xl border border-border/75 bg-kpi-sales-bg/65 px-2 py-2 sm:px-3">
          <div className="flex items-center gap-1.5 pb-2">
            <ShoppingCart
              className="h-4.5 w-4.5 shrink-0 text-status-completed-fg"
              strokeWidth={1.9}
            />
            <div className="min-w-0 text-right leading-tight">
              <p className="text-[10.5px] font-semibold text-muted-foreground sm:text-xs">
                المبيعات
              </p>
              <p className="mt-0.5 text-[11.5px] font-extrabold tabular-nums text-foreground sm:text-sm">
                {stats.totalSales} <span className="text-[10px] font-bold">ريال</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 py-2">
            <Coins
              className="h-4.5 w-4.5 shrink-0 text-status-completed-fg"
              strokeWidth={1.9}
            />
            <div className="min-w-0 text-right leading-tight">
              <p className="text-[10.5px] font-semibold text-muted-foreground sm:text-xs">
                الأرباح
              </p>
              <p className="mt-0.5 text-[11.5px] font-extrabold tabular-nums text-foreground sm:text-sm">
                {stats.profit} <span className="text-[10px] font-bold">ريال</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 pt-2">
            <Box
              className="h-4.5 w-4.5 shrink-0 text-status-completed-fg"
              strokeWidth={1.9}
            />
            <div className="min-w-0 text-right leading-tight">
              <p className="text-[10.5px] font-semibold text-muted-foreground sm:text-xs">
                الطلبات
              </p>
              <p className="mt-0.5 text-[12px] font-extrabold tabular-nums text-foreground sm:text-sm">
                {stats.totalOrders}
              </p>
            </div>
          </div>
        </div>

        {/* Left Chart & Period Pills */}
        <div className="flex min-w-0 flex-col">
          <div
            className="flex items-center justify-between gap-1 sm:gap-1.5"
            role="tablist"
            aria-label="فترة التحليل"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const isActive = opt.key === period;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onPeriodChange(opt.key)}
                  className={`flex-1 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-center text-[9.5px] font-bold transition-colors sm:px-2.5 sm:text-xs ${
                    isActive
                      ? "flex-[1.35] bg-primary text-primary-foreground shadow-2xs"
                      : "border border-border/80 bg-muted/70 text-foreground/80 hover:bg-accent"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 h-[148px] w-full sm:h-[185px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="suntreeSalesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-chart-line)" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="var(--color-chart-line)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="0"
                  vertical={false}
                  stroke="var(--color-border)"
                  strokeOpacity={0.8}
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  padding={{ left: 6, right: 6 }}
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 7.5 }}
                  dy={6}
                />
                <YAxis
                  domain={[0, stats.maxY]}
                  ticks={stats.yTicks}
                  axisLine={false}
                  tickLine={false}
                  width={36}
                  tickFormatter={(v: number) => v.toLocaleString("en-US")}
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 8.5 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--color-card)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "0.75rem",
                    fontSize: "12px",
                    direction: "rtl",
                    textAlign: "right",
                  }}
                  formatter={(value: number) => [`${value.toLocaleString("en-US")} ريال`, "المبيعات"]}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="var(--color-chart-line)"
                  strokeWidth={2.6}
                  isAnimationActive={false}
                  fill="url(#suntreeSalesGradient)"
                  dot={{
                    r: 4,
                    fill: "var(--color-card)",
                    stroke: "var(--color-chart-line)",
                    strokeWidth: 2.4,
                  }}
                  activeDot={{
                    r: 5.5,
                    fill: "var(--color-chart-line)",
                    stroke: "var(--color-card)",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}