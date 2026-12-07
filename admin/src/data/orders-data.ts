import board from "@/assets/distribution-box.webp";
import cables from "@/assets/copper-wire.webp";
import consumerUnit from "@/assets/distribution-box.webp";
import mcb4 from "@/assets/breaker32.webp";
import mccb from "@/assets/breaker40.webp";

export type OrderRowStatus =
  | "pending"
  | "preparing"
  | "shipping"
  | "completed"
  | "cancelled";

export type ReceiptStatus = "pending" | "approved" | "rejected";

export interface OrderLineItem {
  name: string;
  sku: string;
  qty: number;
  unitPrice: number;
  image: string;
}

export interface OrderRow {
  id: string;
  num: number;
  date: string;
  day: number;
  customer: string;
  phone: string;
  phoneDigits: string;
  amount: number;
  items: number;
  status: OrderRowStatus;
  image: string;
  product: string;
  city: string;
  note?: string;
  receiptStatus?: ReceiptStatus;
  rejectionReason?: string;
  lineItems?: OrderLineItem[];
}

export const ORDER_STATUS_LABEL: Record<OrderRowStatus, string> = {
  pending: "بانتظار التأكيد",
  preparing: "قيد التجهيز",
  shipping: "قيد التوصيل",
  completed: "مكتمل",
  cancelled: "ملغي",
};

export const ORDERS_PAGE_SIZE = 10;
export const ORDERS_TOTAL = 286;

const PRODUCTS: Array<{ image: string; name: string }> = [
  { image: mccb, name: "قاطع MCCB 3 أقطاب" },
  { image: mcb4, name: "قاطع MCB 4 أقطاب" },
  { image: board, name: "صندوق توزيع جداري" },
  { image: consumerUnit, name: "لوحة توزيع 12 خط" },
  { image: cables, name: "لفة أسلاك أحمر وأسود" },
];

const NAMES = [
  "خالد العتيبي",
  "نورة السالم",
  "يوسف الحربي",
  "سارة القحطاني",
  "عبدالرحمن الشهري",
  "منى الدوسري",
  "بدر المطيري",
  "هند الغامدي",
  "طلال الزهراني",
  "ريم الشمري",
  "فهد العنزي",
  "لطيفة السبيعي",
  "ماجد البقمي",
  "أمل الرشيد",
  "سلطان الجهني",
  "دانة الخالدي",
  "ناصر المالكي",
  "غادة العمري",
  "عمر الفيفي",
  "جواهر الحازمي",
];

const CITIES = [
  "الرياض",
  "جدة",
  "الدمام",
  "مكة",
  "المدينة",
  "أبها",
  "تبوك",
  "الخبر",
  "بريدة",
  "حائل",
];

function mulberry32(seed: number) {
  let s = seed;
  return function next() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261127);

const FIRST_FIVE: OrderRow[] = [
  {
    id: "#10458",
    num: 10458,
    date: "27 نوفمبر 2026",
    day: 27,
    customer: "محمد عبدالله",
    phone: "771 234 567",
    phoneDigits: "771234567",
    amount: 5000,
    items: 3,
    status: "pending",
    image: PRODUCTS[0]?.image ?? "",
    product: PRODUCTS[0]?.name ?? "",
    city: "الرياض",
    note: "تم التحويل، أرجو تأكيد الطلب",
    receiptStatus: "pending",
    lineItems: [
      { name: "قاطع MCCB سنتري 250A", sku: "ST-MCCB-250", qty: 2, unitPrice: 1500, image: mccb },
      { name: "قاطع MCB سنتري 63A", sku: "ST-MCB-63", qty: 2, unitPrice: 500, image: mcb4 },
      { name: "صندوق توزيع 12 خط", sku: "ST-BOX-12", qty: 1, unitPrice: 1000, image: board },
    ],
  },
  {
    id: "#10457",
    num: 10457,
    date: "27 نوفمبر 2026",
    day: 27,
    customer: "فاطمة علي",
    phone: "771 987 654",
    phoneDigits: "771987654",
    amount: 2350,
    items: 2,
    status: "preparing",
    image: PRODUCTS[1]?.image ?? "",
    product: PRODUCTS[1]?.name ?? "",
    city: "جدة",
    note: "التوصيل في الفترة المسائية",
    receiptStatus: "approved",
    lineItems: [
      { name: "قاطع MCB 4 أقطاب", sku: "ST-MCB-4P", qty: 1, unitPrice: 1350, image: mcb4 },
      { name: "لفة أسلاك أحمر وأسود", sku: "ST-CABLE-6", qty: 1, unitPrice: 1000, image: cables },
    ],
  },
  {
    id: "#10456",
    num: 10456,
    date: "26 نوفمبر 2026",
    day: 26,
    customer: "سالم أحمد",
    phone: "770 555 321",
    phoneDigits: "770555321",
    amount: 1200,
    items: 4,
    status: "shipping",
    image: PRODUCTS[2]?.image ?? "",
    product: PRODUCTS[2]?.name ?? "",
    city: "الدمام",
    note: "الاتصال قبل الوصول بنصف ساعة",
    receiptStatus: "approved",
    lineItems: [
      { name: "صندوق توزيع جداري", sku: "ST-BOX-W", qty: 4, unitPrice: 300, image: board },
    ],
  },
  {
    id: "#10455",
    num: 10455,
    date: "25 نوفمبر 2026",
    day: 25,
    customer: "أم محمد",
    phone: "777 111 909",
    phoneDigits: "777111909",
    amount: 3780,
    items: 5,
    status: "completed",
    image: PRODUCTS[3]?.image ?? "",
    product: PRODUCTS[3]?.name ?? "",
    city: "مكة",
    note: "تغليف إضافي للوحات التوزيع",
    receiptStatus: "approved",
    lineItems: [
      { name: "لوحة توزيع 12 خط", sku: "ST-CU-12", qty: 5, unitPrice: 756, image: consumerUnit },
    ],
  },
  {
    id: "#10454",
    num: 10454,
    date: "27 نوفمبر 2026",
    day: 27,
    customer: "علي الحداد",
    phone: "770 222 888",
    phoneDigits: "770222888",
    amount: 595,
    items: 1,
    status: "cancelled",
    image: PRODUCTS[4]?.image ?? "",
    product: PRODUCTS[4]?.name ?? "",
    city: "المدينة",
    receiptStatus: "rejected",
    rejectionReason: "عدم تطابق مبلغ السند مع إجمالي الطلب",
    lineItems: [
      { name: "لفة أسلاك أحمر وأسود", sku: "ST-CABLE-25", qty: 1, unitPrice: 595, image: cables },
    ],
  },
];

function buildStatusPool(): OrderRowStatus[] {
  const counts: Record<OrderRowStatus, number> = {
    pending: 41,
    preparing: 35,
    shipping: 27,
    completed: 167,
    cancelled: 11,
  };
  const pool: Array<{ status: OrderRowStatus; key: number }> = [];
  (Object.keys(counts) as OrderRowStatus[]).forEach((status) => {
    for (let i = 0; i < counts[status]; i += 1) {
      pool.push({ status, key: rand() });
    }
  });
  return pool
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.status);
}

const STATUS_POOL = buildStatusPool();

const GENERATED: OrderRow[] = Array.from(
  { length: ORDERS_TOTAL - FIRST_FIVE.length },
  (_, i) => {
    const num = 10453 - i;
    const name = NAMES[i % NAMES.length] ?? "عميل سنتري";
    const city = CITIES[i % CITIES.length] ?? "الرياض";
    const product = PRODUCTS[i % PRODUCTS.length] ?? { image: "", name: "" };
    const status = STATUS_POOL[i] ?? "pending";
    const day = Math.max(1, 27 - Math.floor(i / 11));
    const phone = `77${Math.floor(rand() * 10)} ${Math.floor(100 + rand() * 900)} ${Math.floor(100 + rand() * 900)}`;
    return {
      id: `#${num}`,
      num,
      date: `${day} نوفمبر 2026`,
      day,
      customer: name,
      phone,
      phoneDigits: phone.replace(/\s/g, ""),
      amount: Math.round((180 + rand() * 9600) / 5) * 5,
      items: 1 + Math.floor(rand() * 8),
      status,
      image: product.image,
      product: product.name,
      city,
    };
  },
);

export const ORDERS: OrderRow[] = [...FIRST_FIVE, ...GENERATED];

export const ORDER_STATUS_COUNTS: Record<OrderRowStatus, number> = ORDERS.reduce(
  (acc, order) => {
    acc[order.status] += 1;
    return acc;
  },
  { pending: 0, preparing: 0, shipping: 0, completed: 0, cancelled: 0 } as Record<
    OrderRowStatus,
    number
  >,
);

export const ORDER_CITIES: string[] = Array.from(
  new Set(ORDERS.map((order) => order.city)),
).sort((a, b) => a.localeCompare(b, "ar"));

export interface OrdersQuery {
  query: string;
  status: OrdersTabStatus;
  city: string | null;
  bigOnly: boolean;
}

export type OrdersTabStatus = OrderRowStatus | "all";

export function filterOrders(orders: OrderRow[], q: OrdersQuery): OrderRow[] {
  const text = q.query.trim();
  const digits = text.replace(/\D/g, "");

  return orders.filter((order) => {
    if (q.status !== "all" && order.status !== q.status) return false;
    if (q.city && order.city !== q.city) return false;
    if (q.bigOnly && order.amount <= 3000) return false;
    if (!text) return true;

    const byName = order.customer.includes(text);
    const byId =
      (digits.length > 0 && order.id.replace("#", "").includes(digits)) ||
      (text.startsWith("#") && order.id.includes(text));
    const byPhone = digits.length > 2 && order.phoneDigits.includes(digits);
    return byName || byId || byPhone;
  });
}

export function getOrderLineItems(order: OrderRow): OrderLineItem[] {
  if (order.lineItems && order.lineItems.length > 0) return order.lineItems;
  const unitPrice = Math.max(50, Math.round(order.amount / Math.max(1, order.items)));
  return [
    {
      name: order.product,
      sku: `ST-${order.num}`,
      qty: order.items,
      unitPrice,
      image: order.image,
    },
  ];
}
