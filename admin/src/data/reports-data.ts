import mccb from "@/assets/breaker40.webp";
import mcb from "@/assets/breaker32.webp";
import board from "@/assets/distribution-box.webp";
import { PERIOD_STATS, type PeriodKey } from "@/data/dashboard-data";

export type ReportView = "sales" | "profits" | "orders" | "inventory" | "customers" | "finance";
export const REPORT_LABELS: Record<ReportView, string> = {
  sales: "المبيعات", profits: "الأرباح", orders: "الطلبات", inventory: "المخزون", customers: "العملاء", finance: "المالية",
};
export const TOP_PRODUCTS = [
  { name: "قاطع MCCB سنتري 250A", sold: 45, revenue: 28500, image: mccb },
  { name: "قاطع MCB سنتري 63A", sold: 38, revenue: 11400, image: mcb },
  { name: "صندوق توزيع 12 خط", sold: 27, revenue: 6750, image: board },
];
export const REPORT_STATUSES = [
  { label: "مكتمل", value: 168, color: "var(--color-chart-line)" },
  { label: "قيد التجهيز", value: 36, color: "var(--color-order-preparing-icon)" },
  { label: "قيد التوصيل", value: 28, color: "var(--color-order-shipping-icon)" },
  { label: "بانتظار التأكيد", value: 42, color: "var(--color-order-pending-icon)" },
  { label: "ملغي", value: 12, color: "var(--color-status-cancelled-fg)" },
];
export function getReportStats(period: PeriodKey) {
  const stats = PERIOD_STATS[period];
  return { ...stats, products: 1026, customers: period === "30d" ? 1482 : period === "today" ? 24 : period === "7d" ? 352 : 8240, average: period === "30d" ? 533 : Math.round(Number(stats.totalSales.replaceAll(",", "")) / Number(stats.totalOrders.replaceAll(",", ""))) };
}
export const REPORT_MONTH_POINTS = [
  { label: "29 أكتوبر", sales: 3600 }, { label: "2 نوفمبر", sales: 10200 },
  { label: "6 نوفمبر", sales: 12100 }, { label: "10 نوفمبر", sales: 9500 },
  { label: "14 نوفمبر", sales: 14800 }, { label: "18 نوفمبر", sales: 11900 },
  { label: "22 نوفمبر", sales: 14300 }, { label: "28 نوفمبر", sales: 17700 },
];