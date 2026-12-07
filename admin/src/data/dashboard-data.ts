export type PeriodKey = "today" | "7d" | "30d" | "year";
export type OrderStatus = "completed" | "shipping" | "preparing" | "pending" | "cancelled";
export type NavTabKey = "home" | "products" | "orders" | "reports" | "more";

export interface SalesPoint {
  label: string;
  sales: number;
}

export interface PeriodStats {
  key: PeriodKey;
  label: string;
  totalSales: string;
  salesGrowth: string;
  totalOrders: string;
  ordersGrowth: string;
  profit: string;
  maxY: number;
  yTicks: number[];
  points: SalesPoint[];
}

export interface OrderItem {
  id: string;
  time: string;
  customer: string;
  amount: string;
  status: OrderStatus;
  itemsCount: number;
  city: string;
}

export const PERIOD_OPTIONS: Array<{ key: PeriodKey; label: string }> = [
  { key: "today", label: "اليوم" },
  { key: "7d", label: "آخر 7 أيام" },
  { key: "30d", label: "آخر 30 يوماً" },
  { key: "year", label: "هذا العام" },
];

export const PERIOD_STATS: Record<PeriodKey, PeriodStats> = {
  today: {
    key: "today",
    label: "اليوم",
    totalSales: "8,550",
    salesGrowth: "+14%",
    totalOrders: "19",
    ordersGrowth: "+9%",
    profit: "2,740",
    maxY: 4000,
    yTicks: [0, 1000, 2000, 3000, 4000],
    points: [
      { label: "8 ص", sales: 650 },
      { label: "10 ص", sales: 1450 },
      { label: "12 م", sales: 2100 },
      { label: "2 م", sales: 1750 },
      { label: "4 م", sales: 2950 },
      { label: "6 م", sales: 2600 },
      { label: "8 م", sales: 3450 },
    ],
  },
  "7d": {
    key: "7d",
    label: "آخر 7 أيام",
    totalSales: "41,280",
    salesGrowth: "+15%",
    totalOrders: "74",
    ordersGrowth: "+11%",
    profit: "13,190",
    maxY: 10000,
    yTicks: [0, 2500, 5000, 7500, 10000],
    points: [
      { label: "السبت", sales: 3800 },
      { label: "الأحد", sales: 5200 },
      { label: "الإثنين", sales: 6400 },
      { label: "الثلاثاء", sales: 4900 },
      { label: "الأربعاء", sales: 7100 },
      { label: "الخميس", sales: 6300 },
      { label: "الجمعة", sales: 8500 },
    ],
  },
  "30d": {
    key: "30d",
    label: "آخر 30 يوماً",
    totalSales: "152,430",
    salesGrowth: "+18%",
    totalOrders: "286",
    ordersGrowth: "+12%",
    profit: "48,320",
    maxY: 20000,
    yTicks: [0, 5000, 10000, 15000, 20000],
    points: [
      { label: "1 نوفمبر", sales: 3100 },
      { label: "5 نوفمبر", sales: 8100 },
      { label: "10 نوفمبر", sales: 11200 },
      { label: "15 نوفمبر", sales: 8800 },
      { label: "20 نوفمبر", sales: 13800 },
      { label: "25 نوفمبر", sales: 12100 },
      { label: "30 نوفمبر", sales: 17400 },
    ],
  },
  year: {
    key: "year",
    label: "هذا العام",
    totalSales: "1,648,900",
    salesGrowth: "+26%",
    totalOrders: "3,140",
    ordersGrowth: "+21%",
    profit: "518,400",
    maxY: 250000,
    yTicks: [0, 50000, 100000, 150000, 200000, 250000],
    points: [
      { label: "يناير", sales: 92000 },
      { label: "مارس", sales: 138000 },
      { label: "مايو", sales: 162000 },
      { label: "يوليو", sales: 148000 },
      { label: "سبتمبر", sales: 194000 },
      { label: "أكتوبر", sales: 181000 },
      { label: "نوفمبر", sales: 226000 },
    ],
  },
};

export const RECENT_ORDERS: OrderItem[] = [
  { id: "#10458", time: "اليوم 14:28", customer: "محمد عبدالله", amount: "5,000", status: "completed", itemsCount: 6, city: "الرياض" },
  { id: "#10457", time: "اليوم 12:11", customer: "فاطمة علي", amount: "2,350", status: "shipping", itemsCount: 3, city: "جدة" },
  { id: "#10456", time: "اليوم 10:03", customer: "سالم أحمد", amount: "1,200", status: "preparing", itemsCount: 2, city: "الدمام" },
  { id: "#10455", time: "أمس 22:17", customer: "أم محمد", amount: "780", status: "pending", itemsCount: 1, city: "مكة" },
];

export const NOTIFICATIONS = [
  { id: "n1", title: "طلب جديد #10458", detail: "محمد عبدالله — 5,000 ريال", time: "منذ 12 دقيقة" },
  { id: "n2", title: "تنبيه مخزون منخفض", detail: "قاطع DC MCB C63 — متبقي 4 قطع", time: "منذ ساعة" },
  { id: "n3", title: "تم شحن الطلب #10457", detail: "شركة الشحن استلمت الشحنة", time: "منذ ساعتين" },
];