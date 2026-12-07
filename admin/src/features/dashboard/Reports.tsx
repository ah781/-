import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { AdminPage, PageBanner } from "@/components/products/AdminPage";
import { SalesAnalyticsCard } from "@/components/dashboard/SalesAnalyticsCard";
import { useSummary } from "./live";
import type { PeriodKey } from "@/data/dashboard-data";
import cover from "@/assets/suntree-breakers.webp";
export function Reports() {
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const { stats, message } = useSummary(period);
  function exportCsv() {
    const body =
      "\uFEFFالتاريخ,مبيعات الطلبات المكتملة\r\n" +
      stats.points.map((p) => p.label + "," + p.sales).join("\r\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "suntree-sales-" + period + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <AdminPage active="reports">
      <PageBanner
        title="تقارير المبيعات"
        subtitle="مبيعات الطلبات المكتملة حسب الفترة بتوقيت اليمن"
        image={cover}
        icon={BarChart3}
      />
      {message && <p role="status">{message}</p>}
      <SalesAnalyticsCard period={period} onPeriodChange={setPeriod} stats={stats} />
      <div className="flex gap-3 print:hidden">
        <button className="rounded-lg border px-4 py-2" disabled={!!message} onClick={exportCsv}>
          تنزيل المبيعات اليومية (CSV)
        </button>
        <button
          className="rounded-lg border px-4 py-2"
          disabled={!!message}
          onClick={() => window.print()}
        >
          طباعة التقرير
        </button>
      </div>
    </AdminPage>
  );
}
