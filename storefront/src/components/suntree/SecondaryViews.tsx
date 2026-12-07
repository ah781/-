import {useCatalog} from '@/context/catalog';
import { useStore } from "@/context/store";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bell,
  Layers3,
  LayoutGrid,
  Minus,
  Package,
  Plus,
  ReceiptText,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import {
  getVariantUnitPrice,
  type CartItem,
  type CategoryId,
  type Product,
} from "@/data/catalog";

export function CategoriesView({
  selectedCategory,
  onPickCategory,
}: {
  selectedCategory: CategoryId;
  onPickCategory: (id: CategoryId) => void;
}) {
 const {CATEGORIES,PRODUCTS}=useCatalog();

  return (
    <section className="px-4 pt-3 pb-28">
      <h1 className="mb-3 text-lg font-extrabold text-foreground">الأقسام</h1>
      <div className="grid grid-cols-2 gap-3">
        {CATEGORIES.map((cat) => {
          const count =
            cat.id === "all"
              ? PRODUCTS.length
              : PRODUCTS.filter((p) => p.category === cat.id).length;
          const active = selectedCategory === cat.id;
          return (
            <Button
              variant="store"
              size="store"
              key={cat.id}
              type="button"
              onClick={() => onPickCategory(cat.id)}
              className={`flex flex-col items-center justify-center rounded-[22px] p-4 text-center transition-transform active:scale-[0.98] ${
                active
                  ? "category-active-card text-primary-foreground"
                  : "product-card-surface text-foreground"
              }`}
            >
              <div className="mb-2 flex h-16 w-16 items-center justify-center">
                {cat.image ? (
                  <img
                    src={cat.image}
                    alt={cat.label}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <LayoutGrid className="h-10 w-10" strokeWidth={2} />
                )}
              </div>
              <span className="text-[13.5px] font-bold">{cat.label}</span>
              <span
                className={`mt-0.5 text-[11px] font-semibold ${
                  active ? "text-primary-foreground/85" : "text-muted-foreground"
                }`}
              >
                {count} منتجات
              </span>
            </Button>
          );
        })}
      </div>
    </section>
  );
}

export function CartView({
  cart,
  onUpdateQty,
  onRemove,
  onCheckout,
  onGoShopping,
}: {
  cart: CartItem[];
  onUpdateQty: (index: number, delta: number) => void;
  onRemove: (index: number) => void;
  onCheckout: (total: number, count: number) => void;
  onGoShopping: () => void;
}) {
 const {ALL_CATALOG_PRODUCTS,currency}=useCatalog();

  const detailed = cart
    .map((item, idx) => {
      const product = ALL_CATALOG_PRODUCTS.find((p) => p.id === item.productId);
      if (!product) return null;
      const unitPrice = getVariantUnitPrice(product, item.variantLabel);
      return { ...item, product, unitPrice, idx };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const total = detailed.reduce((sum, entry) => sum + entry.unitPrice * entry.quantity, 0);
  const itemsCount = detailed.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <section className={detailed.length > 0 ? "px-4 pt-2 pb-60" : "px-4 pt-2 pb-28"}>
      <div className="cart-hero-surface relative overflow-hidden rounded-[22px] px-5 py-4 text-primary-foreground">
        <div className="relative z-10 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-[23px] leading-tight font-black">سلة المشتريات</h1>
              <ShoppingCart className="h-6 w-6 shrink-0" strokeWidth={1.8} />
            </div>
            <p className="mt-1 text-[12px] font-medium text-primary-foreground/85">
              مراجعة المنتجات قبل إتمام الطلب
            </p>
          </div>
          <div
            className="relative flex h-[74px] w-[82px] shrink-0 items-center justify-center"
            aria-hidden="true"
          >
            <ShoppingCart
              className="h-[70px] w-[70px] text-primary-foreground/90"
              strokeWidth={1.15}
            />
            <Package
              className="absolute top-0 right-3 h-8 w-8 fill-primary-lime/70 text-primary-foreground"
              strokeWidth={1.3}
            />
            <Package
              className="absolute top-2 right-8 h-7 w-7 fill-primary-lime/50 text-primary-foreground"
              strokeWidth={1.3}
            />
          </div>
        </div>
      </div>

      <div className="mx-auto mt-3 grid w-[94%] grid-cols-2 items-center rounded-full bg-surface-subtle/75 px-2 py-2">
        <div className="flex items-center justify-center gap-2 border-l border-border px-1">
          <Package className="h-5 w-5 text-primary" strokeWidth={1.8} />
          <span className="text-[12px] font-bold text-foreground">عدد المنتجات</span>
          <span className="font-latin min-w-8 rounded-full bg-primary-soft px-2 py-0.5 text-center text-sm font-black text-primary">
            {detailed.length}
          </span>
        </div>
        <div className="flex items-center justify-center gap-2 px-1">
          <Layers3 className="h-5 w-5 text-primary" strokeWidth={1.8} />
          <span className="text-[12px] font-bold text-foreground">عدد القطع</span>
          <span className="font-latin min-w-8 rounded-full bg-primary-soft px-2 py-0.5 text-center text-sm font-black text-primary">
            {itemsCount}
          </span>
        </div>
      </div>

      {detailed.length === 0 ? (
        <div className="product-card-surface mt-4 flex flex-col items-center rounded-[22px] px-6 py-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary">
            <ShoppingBag className="h-8 w-8" strokeWidth={1.6} />
          </div>
          <p className="mt-3 text-base font-black text-foreground">السلة فارغة حالياً</p>
          <p className="mt-1 text-xs text-muted-foreground">أضف منتجاتك المفضلة لتظهر هنا.</p>
          <Button
            variant="store"
            size="store"
            type="button"
            onClick={onGoShopping}
            className="cart-checkout-surface mt-5 rounded-xl px-7 py-2.5 text-sm font-bold text-primary-foreground"
          >
            تصفح المنتجات
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-4 space-y-3">
            {detailed.map(({ product, unitPrice, quantity, variantLabel, idx }) => (
              <article
                key={`${product.id}-${variantLabel ?? "std"}-${idx}`}
                className="product-card-surface relative flex min-h-[142px] items-stretch overflow-hidden rounded-[20px] p-3"
              >
                <Link
                  to="/product/$productId"
                  params={{ productId: product.id }}
                  aria-label={`عرض ${product.title}`}
                  className="ml-3 flex w-[94px] shrink-0 items-center justify-center border-l border-border pl-3"
                >
                  <img
                    src={product.image}
                    alt={product.title}
                    className="max-h-[112px] max-w-full object-contain transition-transform hover:scale-105"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5 pl-8">
                  <div>
                    <Link
                      to="/product/$productId"
                      params={{ productId: product.id }}
                      className="line-clamp-2 text-[13px] leading-[1.45] font-black text-foreground hover:text-primary"
                    >
                      {product.title}
                    </Link>
                    {product.subtitle ? (
                      <p
                        className="font-latin mt-0.5 line-clamp-2 text-[11px] leading-[1.35] font-medium text-muted-foreground"
                        dir="auto"
                      >
                        {product.subtitle}
                      </p>
                    ) : null}
                    {variantLabel ? (
                      <p className="mt-1 line-clamp-1 text-[10px] font-semibold text-primary">
                        {variantLabel}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-2 flex items-end justify-between gap-2">
                    <p className="font-latin whitespace-nowrap text-[17px] font-black text-primary">
                      {(unitPrice * quantity).toFixed(2)}
                      <span className="mr-1 text-[10px] font-bold text-muted-foreground">
                        {product.currencyLabel}
                      </span>
                    </p>
                    <div
                      className="flex shrink-0 items-center gap-2 rounded-full bg-surface-subtle/70 p-1"
                      dir="ltr"
                    >
                      <Button
                        variant="store"
                        size="store"
                        type="button"
                        aria-label={`زيادة كمية ${product.title}`}
                        onClick={() => onUpdateQty(idx, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform active:scale-90"
                      >
                        <Plus className="h-4 w-4" strokeWidth={2.4} />
                      </Button>
                      <span
                        key={quantity}
                        className="quantity-value font-latin min-w-4 text-center text-sm font-black text-foreground"
                      >
                        {quantity}
                      </span>
                      <Button
                        variant="store"
                        size="store"
                        type="button"
                        aria-label={`تقليل كمية ${product.title}`}
                        onClick={() => onUpdateQty(idx, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-soft text-primary transition-transform active:scale-90"
                      >
                        <Minus className="h-4 w-4" strokeWidth={2.4} />
                      </Button>
                    </div>
                  </div>
                </div>

                <Button
                  variant="store"
                  size="store"
                  type="button"
                  aria-label={`حذف ${product.title} من السلة`}
                  onClick={() => onRemove(idx)}
                  className="absolute top-3 left-3 flex h-8 w-8 items-center justify-center rounded-full bg-danger-soft text-danger-foreground transition-transform active:scale-90"
                >
                  <Trash2 className="h-[17px] w-[17px]" strokeWidth={1.8} />
                </Button>
              </article>
            ))}
          </div>

          <div className="fixed inset-x-4 bottom-[92px] z-30 mx-auto max-w-[398px]">
            <div className="cart-summary-surface flex items-center gap-3 rounded-[20px] p-3">
              <div className="flex min-w-0 flex-1 items-center justify-center gap-2 border-l border-border pl-3">
                <ReceiptText
                  className="hidden h-7 w-7 shrink-0 text-primary min-[360px]:block"
                  strokeWidth={1.6}
                />
                <div className="min-w-0 text-center">
                  <p className="text-[11px] font-bold text-muted-foreground">الإجمالي</p>
                  <p className="font-latin truncate text-[19px] leading-tight font-black text-primary">
                    {total.toFixed(2)} <span className="text-[11px]">{currency}</span>
                  </p>
                  <p className="text-[10px] font-semibold text-muted-foreground">
                    ({itemsCount} قطع)
                  </p>
                </div>
              </div>
              <Button
                variant="store"
                size="store"
                type="button"
                onClick={() => onCheckout(total, itemsCount)}
                className="cart-checkout-surface flex h-[52px] flex-[1.15] items-center justify-center gap-2 rounded-xl px-3 text-[13px] font-black text-primary-foreground transition-transform active:scale-[0.98]"
              >
                <ArrowLeft className="h-5 w-5 shrink-0" strokeWidth={2} />
                <span>المتابعة للشراء</span>
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export function VariantPickerSheet({
  product,
  onClose,
  onConfirm,
}: {
  product: Product | null;
  onClose: () => void;
  onConfirm: (product: Product, variantLabel: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>("");
  if (!product) return null;
  const variants = product.variants ?? [];
  const current =
    variants.find((v) => v.id === selectedId && v.inStock !== false) ??
    variants.find((v) => v.inStock !== false) ??
    variants[0];

  return (
    <div className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-foreground/35 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="اختر مواصفات المنتج"
        className="sheet-panel w-full max-w-[430px] rounded-t-[28px] bg-surface p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src={product.image} alt={product.title} className="h-14 w-14 object-contain" />
            <div>
              <h2 className="text-sm font-extrabold text-foreground">{product.title}</h2>
              <p className="font-latin mt-0.5 text-sm font-extrabold text-primary">
                {(product.price + (current?.priceDelta ?? 0)).toFixed(2)} {product.currencyLabel}
              </p>
            </div>
          </div>
          <Button
            variant="store"
            size="store"
            type="button"
            aria-label="إغلاق"
            onClick={onClose}
            className="rounded-full bg-surface-subtle p-1.5 text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <p className="mt-4 text-xs font-bold text-muted-foreground">اختر المواصفات:</p>
        <div className="mt-2 space-y-2">
          {variants.map((variant) => {
            const outOfStock = variant.inStock === false;
            const active = !outOfStock && current?.id === variant.id;
            return (
              <Button
                variant="store"
                size="store"
                key={variant.id}
                type="button"
                disabled={outOfStock}
                onClick={() => setSelectedId(variant.id)}
                className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                  outOfStock
                    ? "cursor-not-allowed border-transparent bg-muted text-muted-foreground"
                    : active
                      ? "border-primary bg-primary-soft text-primary-soft-foreground"
                      : "border-border bg-surface text-foreground"
                }`}
              >
                <span>
                  {variant.label}
                  {outOfStock ? <span className="mr-1 text-danger-foreground">(نفذ)</span> : null}
                </span>
                <span className="font-latin">
                  {(product.price + variant.priceDelta).toFixed(2)} {product.currencyLabel}
                </span>
              </Button>
            );
          })}
        </div>

        <Button
          variant="store"
          size="store"
          type="button"
          onClick={() => {
            if (current) onConfirm(product, current.label);
          }}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-bold text-primary-foreground"
        >
          <ShoppingCart className="h-4 w-4" />
          <span>إضافة للسلة</span>
        </Button>
      </div>
    </div>
  );
}

export function NotificationsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { notifications } = useStore();
  if (!open) return null;
  return (
    <div className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-foreground/35 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="الإشعارات"
        className="sheet-panel w-full max-w-[430px] rounded-t-[28px] bg-surface p-5 shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-extrabold text-foreground">الإشعارات</h2>
          </div>
          <Button
            variant="store"
            size="store"
            type="button"
            aria-label="إغلاق"
            onClick={onClose}
            className="rounded-full bg-surface-subtle p-1.5 text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="space-y-2.5 text-xs">
          {notifications.length ? notifications.map((item) => <Link key={item.id} to="/" search={{ tab: "orders", order: item.orderId }} onClick={onClose} className="block rounded-2xl bg-primary-soft/60 p-3">
            <p className="font-bold text-foreground">تم إلغاء الطلب #{item.orderId} لرفض السند</p>
            <p className="mt-0.5 text-muted-foreground">سبب الرفض: {item.reason}</p>
          </Link>) : <p className="rounded-2xl bg-surface-subtle p-3 text-muted-foreground">لا توجد إشعارات حالياً.</p>}
        </div>
      </div>
    </div>
  );
}
