import breaker32 from "@/assets/breaker32.webp";
import breaker40 from "@/assets/breaker40.webp";
import copperWire from "@/assets/copper-wire.webp";
import distributionBox from "@/assets/distribution-box.webp";
import fuse63 from "@/assets/fuse63.webp";
import junctionBox from "@/assets/junction-box.webp";

export type InventoryStatus = "available" | "low" | "out";

export interface InventoryItem {
  id: string;
  name: string;
  specs: string;
  sku: string;
  quantity: number;
  minQuantity: number;
  unit: string;
  warehouse: string;
  image: string;
}

export interface StockMovement {
  id: string;
  date: string;
  sku: string;
  productName: string;
  type: "in" | "out" | "adjust";
  delta: number;
  warehouse: string;
  note: string;
}

export interface WarehouseInfo {
  id: string;
  name: string;
  city: string;
  manager: string;
  itemsCount: number;
  totalUnits: number;
}

export const INITIAL_INVENTORY: InventoryItem[] = [
  { id: "inv-1", name: "قاطع MCB سنتري", specs: "1P - 63A", sku: "ST-MCB-63", quantity: 320, minQuantity: 40, unit: "قطعة", warehouse: "المستودع الرئيسي", image: breaker32 },
  { id: "inv-2", name: "قاطع RCCB سنتري", specs: "2P - 40A - 30mA", sku: "ST-RCCB-40", quantity: 18, minQuantity: 25, unit: "قطعة", warehouse: "المستودع الرئيسي", image: breaker32 },
  { id: "inv-3", name: "قاطع MCCB سنتري", specs: "3P - 250A", sku: "ST-MCCB-250", quantity: 150, minQuantity: 20, unit: "قطعة", warehouse: "مستودع المشاريع", image: breaker40 },
  { id: "inv-4", name: "مانع صواعق SPD", specs: "275V - 3P", sku: "ST-SPD-275", quantity: 0, minQuantity: 15, unit: "قطعة", warehouse: "المستودع الرئيسي", image: fuse63 },
  { id: "inv-5", name: "كابل نحاس", specs: "6 مم² - أحمر", sku: "ST-CABLE-6", quantity: 540, minQuantity: 100, unit: "متر", warehouse: "مستودع الكابلات", image: copperWire },
  { id: "inv-6", name: "صندوق توزيع 12 خط", specs: "IP40 - جداري", sku: "ST-BOX-12", quantity: 53, minQuantity: 15, unit: "قطعة", warehouse: "مستودع المشاريع", image: distributionBox },
  { id: "inv-7", name: "علبة توصيل بلاستيك", specs: "IP65 - 100×100", sku: "ST-JUNC-65", quantity: 112, minQuantity: 30, unit: "قطعة", warehouse: "المستودع الرئيسي", image: junctionBox },
  { id: "inv-8", name: "فيوز حماية 63 أمبير", specs: "DIN - 1000V DC", sku: "ST-FUSE-63", quantity: 9, minQuantity: 20, unit: "قطعة", warehouse: "مستودع المشاريع", image: fuse63 },
];

export const INITIAL_MOVEMENTS: StockMovement[] = [
  { id: "mov-1", date: "اليوم 13:40", sku: "ST-MCB-63", productName: "قاطع MCB سنتري", type: "in", delta: 120, warehouse: "المستودع الرئيسي", note: "توريد دفعة جديدة #PO-418" },
  { id: "mov-2", date: "اليوم 11:15", sku: "ST-RCCB-40", productName: "قاطع RCCB سنتري", type: "out", delta: -12, warehouse: "المستودع الرئيسي", note: "صرف للطلب #10458" },
  { id: "mov-3", date: "أمس 16:20", sku: "ST-SPD-275", productName: "مانع صواعق SPD", type: "out", delta: -15, warehouse: "المستودع الرئيسي", note: "صرف مشروع طاقة شمسية" },
  { id: "mov-4", date: "أمس 10:05", sku: "ST-CABLE-6", productName: "كابل نحاس", type: "adjust", delta: 40, warehouse: "مستودع الكابلات", note: "جرد شهري وتحديث الرصيد" },
];

export const WAREHOUSES: WarehouseInfo[] = [
  { id: "wh-1", name: "المستودع الرئيسي", city: "حضرموت - المكلا", manager: "أحمد الصافي", itemsCount: 684, totalUnits: 4820 },
  { id: "wh-2", name: "مستودع المشاريع", city: "عدن - المنصورة", manager: "سالم باوزير", itemsCount: 342, totalUnits: 2190 },
  { id: "wh-3", name: "مستودع الكابلات", city: "صنعاء - شارع تعز", manager: "خالد العمودي", itemsCount: 222, totalUnits: 1550 },
];

export function getInventoryStatus(item: Pick<InventoryItem, "quantity" | "minQuantity">): InventoryStatus {
  if (item.quantity <= 0) return "out";
  if (item.quantity <= item.minQuantity) return "low";
  return "available";
}

export function filterInventory(
  items: InventoryItem[],
  query: string,
  status: InventoryStatus | "all",
): InventoryItem[] {
  const text = query.trim().toLocaleLowerCase();
  return items.filter((item) => {
    const matchesText =
      !text ||
      item.name.toLocaleLowerCase().includes(text) ||
      item.specs.toLocaleLowerCase().includes(text) ||
      item.sku.toLocaleLowerCase().includes(text);
    const matchesStatus = status === "all" || getInventoryStatus(item) === status;
    return matchesText && matchesStatus;
  });
}

export function applyQuantityAdjustment(current: number, delta: number): number {
  return Math.max(0, current + delta);
}