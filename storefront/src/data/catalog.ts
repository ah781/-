import prodMcbImgAsset from "@/assets/prod-mcb.png.asset.json";
const prodMcbImg = prodMcbImgAsset.url;
import prodMccbImgAsset from "@/assets/prod-mccb-suntree.png.asset.json";
const prodMccbImg = prodMccbImgAsset.url;
import prodLiperWhiteImgAsset from "@/assets/prod-liper-white.png.asset.json";
const prodLiperWhiteImg = prodLiperWhiteImgAsset.url;
import prodInverterImgAsset from "@/assets/prod-inverter.png.asset.json";
const prodInverterImg = prodInverterImgAsset.url;
import prodBatteryImgAsset from "@/assets/prod-battery.png.asset.json";
const prodBatteryImg = prodBatteryImgAsset.url;
import prodLiperBlackImgAsset from "@/assets/prod-liper-black.png.asset.json";
const prodLiperBlackImg = prodLiperBlackImgAsset.url;
import prodLiperWallImgAsset from "@/assets/prod-liper-wall.png.asset.json";
const prodLiperWallImg = prodLiperWallImgAsset.url;
import prodCnc4pImgAsset from "@/assets/prod-cnc-4p.png.asset.json";
const prodCnc4pImg = prodCnc4pImgAsset.url;
import prodCnc2pImgAsset from "@/assets/prod-cnc-2p.png.asset.json";
const prodCnc2pImg = prodCnc2pImgAsset.url;
import prodCncFuseImgAsset from "@/assets/prod-cnc-fuse.png.asset.json";
const prodCncFuseImg = prodCncFuseImgAsset.url;
import prodCncFuseLedImgAsset from "@/assets/prod-cnc-fuse-led.png.asset.json";
const prodCncFuseLedImg = prodCncFuseLedImgAsset.url;
import catBoxImgAsset from "@/assets/cat-box.png.asset.json";
const catBoxImg = catBoxImgAsset.url;
import catCablesImgAsset from "@/assets/cat-cables.png.asset.json";
const catCablesImg = catCablesImgAsset.url;
import catSpdImgAsset from "@/assets/cat-spd.png.asset.json";
const catSpdImg = catSpdImgAsset.url;
import catSwitchImgAsset from "@/assets/cat-switch.png.asset.json";
const catSwitchImg = catSwitchImgAsset.url;
import heroBreakersImgAsset from "@/assets/hero-breakers.png.asset.json";
const heroBreakersImg = heroBreakersImgAsset.url;

export type CategoryId = "all" | "breakers" | "boxes" | "cables" | "spd" | "switches";

export type CategoryPageSlug =
  "solar-breakers" | "mccb" | "mcb" | "boxes" | "cables" | "new" | "all";

export type BrandKey = "suntree" | "liper" | "crown" | "cnc";

export type ProductActionType = "circle-cart" | "circle-options" | "circle-plus";

export interface ProductVariant {
  id: string;
  label: string;
  shortLabel?: string;
  priceDelta: number;
  inStock?: boolean;
}

export interface Product {
  id: string;
  title: string;
  subtitle?: string;
  sku?: string;
  price: number;
  originalPrice?: number;
  currencyLabel: string; stock?: number;
  image: string;
  images?: string[];
  category: Exclude<CategoryId, "all">;
  section: "new" | "featured";
  badge: string;
  brand?: Exclude<BrandKey, "suntree">;
  searchBrand?: string;
  actionType: ProductActionType;
  inStock: boolean;
  variants?: ProductVariant[];
  categorySlugs?: CategoryPageSlug[];
  description?: string;
  specs?: Array<{ name: string; value: string }>;
  warranty?: string;
  warrantyDetails?: string;
  optionsTitle?: string;
  relatedIds?: string[];
}

export interface CategoryShowcaseCard {
  slug: CategoryPageSlug;
  title: string;
  pageTitle: string;
  image: string;
  wide?: boolean;
}

export interface CategoryItem {
  id: CategoryId;
  label: string;
  image?: string;
  parentId?: string | null;
  showOnHome?: boolean;
  banner?: string;
  cardColor?: string;
  imageScale?: number;
  homeImageScale?: number | null;
  imageX?: number;
  imageY?: number;
  productCount?: number;
}

export interface HeroSlide {
  id: string;
  title: string;
  ribbon: string;
  image: string;
  features: [string, string, string];
}

export interface CartItem {
  productId: string;
  quantity: number;
  variantLabel?: string;
}

export interface OrderLine {
  title: string;
  model: string;
  quantity: number;
  unitPrice: number;
  image: string;
}

export interface OrderRecord {
  uuid?: string;
  receiptStatus?: "pending" | "approved" | "rejected" | "none";
  rejectionReason?: string;
  currency?:string;
  lines?: OrderLine[];
  recipient?: string;
  city?: string;
  province?: string;
  note?: string;
  id: string;
  date: string;
  status: "بانتظار التأكيد" | "قيد التجهيز" | "جاري الشحن" | "تم التوصيل" | "ملغي";
  itemsCount: number;
  total: number;
  phone?: string;
  deliveryLabel?: string;
  deliveryAddress?: string;
}

export const CATEGORIES: CategoryItem[] = [
  { id: "all", label: "جميع المنتجات" },
  { id: "breakers", label: "قواطع الحماية", image: prodMcbImg },
  { id: "boxes", label: "صناديق التجميع", image: catBoxImg },
  { id: "cables", label: "الأسلاك والكابلات", image: catCablesImg },
  { id: "spd", label: "مانعات الصواعق", image: catSpdImg },
  { id: "switches", label: "سكاكين التحويل", image: catSwitchImg },
];

export const CATEGORY_SHOWCASE_CARDS: CategoryShowcaseCard[] = [
  {
    slug: "mccb",
    title: "قواطع MCCB",
    pageTitle: "قواطع MCCB",
    image: prodMccbImg,
  },
  {
    slug: "solar-breakers",
    title: "قواطع الحماية",
    pageTitle: "قواطع الطاقة الشمسية",
    image: prodCnc2pImg,
  },
  {
    slug: "boxes",
    title: "صناديق التجميع",
    pageTitle: "صناديق التجميع",
    image: catBoxImg,
  },
  {
    slug: "mcb",
    title: "قواطع MCB",
    pageTitle: "قواطع MCB",
    image: prodCnc4pImg,
  },
  {
    slug: "cables",
    title: "الأسلاك والكابلات",
    pageTitle: "الأسلاك والكابلات",
    image: catCablesImg,
    wide: true,
  },
];

export const CATEGORY_PAGE_TITLES: Record<CategoryPageSlug, string> = {
  "solar-breakers": "قواطع الطاقة الشمسية",
  mccb: "قواطع MCCB",
  mcb: "قواطع MCB",
  boxes: "صناديق التجميع",
  cables: "الأسلاك والكابلات",
  new: "الإضافة حديثاً",
  all: "جميع المنتجات",
};

export const HERO_SLIDES: HeroSlide[] = [];
/* Removed static demo banners. Published banners load from the database. */


export const PRODUCTS: Product[] = [];

export const SOLAR_BREAKER_PRODUCTS: Product[] = [];

export const RELATED_LIGHTING_PRODUCTS: Product[] = [];

export const ALL_CATALOG_PRODUCTS: Product[] = [
  ...PRODUCTS,
  ...SOLAR_BREAKER_PRODUCTS,
  ...RELATED_LIGHTING_PRODUCTS,
];

export function getProductById(productId: string): Product | undefined {
  return ALL_CATALOG_PRODUCTS.find((p) => p.id === productId);
}

export function getProductDetails(product: Product): {
  description: string;
  warranty: string;
  optionsTitle: string;
} {
  return {
    description: product.description || "لم يُضف وصف لهذا المنتج.",
    warranty: product.warranty || "لم تُذكر تفاصيل الضمان.",
    optionsTitle: product.optionsTitle ?? "المواصفات المتوفرة :",
  };
}

export function getRelatedProducts(product: Product): Product[] {
  if (product.relatedIds && product.relatedIds.length > 0) {
    const explicit = product.relatedIds
      .map((id) => getProductById(id))
      .filter((item): item is Product => item !== undefined);
    if (explicit.length > 0) return explicit;
  }
  const sameCategory = ALL_CATALOG_PRODUCTS.filter(
    (p) => p.id !== product.id && p.category === product.category,
  );
  if (sameCategory.length >= 2) return sameCategory.slice(0, 2);
  return ALL_CATALOG_PRODUCTS.filter((p) => p.id !== product.id).slice(0, 2);
}

export function getVariantUnitPrice(product: Product, variantLabel?: string): number {
  if (!variantLabel || !product.variants) return product.price;
  const match = product.variants.find(
    (v) => v.label === variantLabel || v.shortLabel === variantLabel,
  );
  return Number((product.price + (match?.priceDelta ?? 0)).toFixed(2));
}

export function getProductsForCategorySlug(slug: string): Product[] {
  if (slug === "solar-breakers") return SOLAR_BREAKER_PRODUCTS;
  if (slug === "all") return ALL_CATALOG_PRODUCTS;
  if (slug === "new") return ALL_CATALOG_PRODUCTS.filter((p) => p.section === "new");
  if (slug === "mccb") return ALL_CATALOG_PRODUCTS.filter((p) => p.categorySlugs?.includes("mccb"));
  if (slug === "mcb") return ALL_CATALOG_PRODUCTS.filter((p) => p.categorySlugs?.includes("mcb"));
  if (slug === "boxes") return ALL_CATALOG_PRODUCTS.filter((p) => p.category === "boxes");
  if (slug === "cables") return ALL_CATALOG_PRODUCTS.filter((p) => p.category === "cables");
  return ALL_CATALOG_PRODUCTS;
}

export const INITIAL_CART: CartItem[] = [];
export const INITIAL_ORDERS: OrderRecord[] = [];
