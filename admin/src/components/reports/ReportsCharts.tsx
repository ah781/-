import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronLeft, Layers, Star, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PERIOD_OPTIONS, type PeriodKey } from "@/data/dashboard-data";
import { getReportStats, REPORT_MONTH_POINTS, REPORT_STATUSES, TOP_PRODUCTS, type ReportView } from "@/data/reports-data";

export function ReportsCharts({ period, onPeriodChange, onView }: { period: PeriodKey; onPeriodChange: (period: PeriodKey) => void; onView: (view: ReportView) => void }) {
  const stats = getReportStats(period);
  return <>
    <section className="suntree-card p-3 sm:p-4" aria-label="مخطط المبيعات">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-extrabold sm:text-lg"><TrendingUp className="size-5 text-chart-line" />مخطط المبيعات</h2>
        <div role="tablist" aria-label="فترة التقرير" className="flex flex-1 justify-end gap-1 sm:flex-none">
          {PERIOD_OPTIONS.map(option => <Button key={option.key} role="tab" aria-selected={period === option.key} onClick={() => onPeriodChange(option.key)} variant={period === option.key ? "default" : "outline"} className="h-7 flex-1 px-2 text-[9px] sm:h-8 sm:px-5 sm:text-xs">{option.label}</Button>)}
        </div>
      </div>
      <div className="mt-3 h-[160px] sm:h-[205px]" dir="ltr">
        <ResponsiveContainer width="100%" height="100%"><AreaChart data={period === "30d" ? REPORT_MONTH_POINTS : stats.points} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
          <defs><linearGradient id="reportsSalesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-chart-line)" stopOpacity={0.4} /><stop offset="100%" stopColor="var(--color-chart-line)" stopOpacity={0.06} /></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="var(--color-border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={6} tick={{ fill: "var(--color-muted-foreground)", fontSize: 8 }} />
          <YAxis domain={[0, stats.maxY]} tickLine={false} axisLine={false} tick={{ fill: "var(--color-muted-foreground)", fontSize: 9 }} tickFormatter={(v: number) => v.toLocaleString("en-US")} />
          <Tooltip formatter={(v: number) => [`${v.toLocaleString("en-US")} ريال`, "المبيعات"]} />
          <Area type="monotone" dataKey="sales" fill="url(#reportsSalesFill)" stroke="var(--color-chart-line)" strokeWidth={3} isAnimationActive={false} dot={{ r: 3.5, strokeWidth: 2, fill: "var(--color-card)" }} />
        </AreaChart></ResponsiveContainer>
      </div>
    </section>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <section className="suntree-card flex flex-col p-3 sm:p-4">
        <h2 className="flex items-center gap-2 text-sm font-extrabold sm:text-lg"><Layers className="size-5 text-chart-line" />حالة الطلبات</h2>
        <div className="mt-2 grid grid-cols-[1fr_1fr] items-center gap-2">
          <div className="relative h-[158px]" dir="ltr"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={REPORT_STATUSES} dataKey="value" innerRadius="62%" outerRadius="95%" stroke="none" isAnimationActive={false}>{REPORT_STATUSES.map(status => <Cell key={status.label} fill={status.color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><strong className="text-2xl font-extrabold">286</strong><span className="text-xs font-bold">طلب</span></div></div>
          <dl className="space-y-2 text-[11px] sm:text-xs">{REPORT_STATUSES.map(status => <div key={status.label} className="flex items-center justify-between gap-1"><dt className="flex items-center gap-1.5"><svg width="9" height="9" aria-hidden="true"><circle cx="4.5" cy="4.5" r="4.5" fill={status.color} /></svg>{status.label}</dt><dd className="font-extrabold">{status.value}</dd></div>)}</dl>
        </div>
        <Button variant="secondary" className="mt-auto h-8 w-full text-xs font-bold" onClick={() => onView("orders")}>عرض تقرير الطلبات<ChevronLeft /></Button>
      </section>
      <section className="suntree-card flex flex-col p-3 sm:p-4">
        <h2 className="flex items-center gap-2 text-sm font-extrabold sm:text-lg"><Star className="size-5 text-chart-line" />المنتجات الأكثر مبيعاً</h2>
        <div className="my-2 divide-y divide-border">{TOP_PRODUCTS.map(product => <div key={product.name} className="flex items-center gap-2 py-2"><img src={product.image} alt={product.name} width={48} height={48} loading="lazy" className="size-12 rounded-lg bg-muted object-cover" /><div className="min-w-0 flex-1"><p className="text-[11px] font-extrabold sm:text-xs">{product.name}</p><p className="mt-1 text-xs"><strong>{product.revenue.toLocaleString("en-US")}</strong> ريال</p></div><div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-status-completed-bg text-xs font-bold"><strong className="text-base">{product.sold}</strong>مبيع</div></div>)}</div>
        <Button variant="secondary" className="mt-auto h-8 w-full text-xs font-bold" onClick={() => onView("inventory")}>عرض تقرير المنتجات<ChevronLeft /></Button>
      </section>
    </div>
  </>;
}