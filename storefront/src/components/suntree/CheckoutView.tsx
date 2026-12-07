import { useCatalog } from "@/context/catalog";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  BadgePercent,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  CreditCard,
  HandCoins,
  Landmark,
  MapPin,
  PackageOpen,
  Phone,
  ReceiptText,
  ShoppingCart,
  Upload,
  WalletCards,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LocationPickerDialog } from "@/components/suntree/LocationPickerDialog";
import { useAuth } from "@/context/auth";
import type { OrderDeliveryDetails } from "@/context/store";
import { useSavedLocations, type NewLocationDraft } from "@/hooks/useSavedLocations";
import { isValidPhone, localPhoneDigits } from "@/lib/location";
import { getVariantUnitPrice, type CartItem } from "@/data/catalog";
import {
  calculateCheckoutTotal,
  canUseCashOnDelivery,
  DEMO_DISCOUNT_CODE,
  getDemoDiscountPercent,
} from "@/lib/checkout";

interface CheckoutViewProps {
  cart: CartItem[];
  completedOrders: number;
  onComplete: (total: number, itemsCount: number, details: OrderDeliveryDetails) => Promise<void>;
}

export function CheckoutView({ cart, completedOrders, onComplete }: CheckoutViewProps) {
  const { ALL_CATALOG_PRODUCTS, banks, acceptOrders, currency } = useCatalog();
  const PAYMENT_METHODS = banks.filter(b=>b.currency===currency).map((b) => ({ ...b, label: b.name, icon: Building2 }));
  const [busy, setBusy] = useState(false);

  const { user, profile } = useAuth();
  const {
    locations,
    selectedLocation,
    saving: savingLocation,
    addLocation,
    selectLocation,
    deleteLocation,
  } = useSavedLocations(user?.id ?? null);
  const [paymentMethod, setPaymentMethod] = useState(() => banks.find((bank) => bank.currency === currency)?.id ?? "");
  const [coupon, setCoupon] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [transferReference, setTransferReference] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const [orderPhone, setOrderPhone] = useState("");
  const receiptInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!banks.some((bank) => bank.id === paymentMethod && bank.currency === currency)) {
      setPaymentMethod(banks.find((bank) => bank.currency === currency)?.id ?? "");
    }
  }, [banks, currency, paymentMethod]);

  useEffect(() => {
    if (selectedLocation?.phone) {
      setOrderPhone(selectedLocation.phone);
    } else if (profile?.phone) {
      setOrderPhone((prev) => prev || profile.phone);
    }
  }, [selectedLocation?.id, selectedLocation?.phone, profile?.phone]);

  const detailed = cart
    .map((item) => {
      const product = ALL_CATALOG_PRODUCTS.find((entry) => entry.id === item.productId);
      if (!product) return null;
      return {
        ...item,
        product,
        unitPrice: getVariantUnitPrice(product, item.variantLabel),
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = detailed.reduce((sum, entry) => sum + entry.unitPrice * entry.quantity, 0);
  const itemsCount = detailed.reduce((sum, entry) => sum + entry.quantity, 0);
  const discountAmount = Number(((subtotal * discountPercent) / 100).toFixed(2));
  const finalTotal = calculateCheckoutTotal(subtotal, discountPercent);
  const cashEnabled = canUseCashOnDelivery(completedOrders);
  const selectedMethod = PAYMENT_METHODS.find((method) => method.id === paymentMethod);
  const profileAddress = [profile?.address.trim(), profile?.city.trim()].filter(Boolean).join("، ");
  const deliveryAddress =
    selectedLocation?.address ||
    (user ? profileAddress || "لم تضف عنوان التوصيل بعد" : "اضغط لإضافة موقع التوصيل");

  const applyCoupon = () => {
    setDiscountPercent(0);
    toast.info("أكواد الخصم غير متاحة حالياً");
  };
  const handleAddLocation = async (draft: NewLocationDraft) => {
    try {
      await addLocation(draft);
      setOrderPhone(draft.phone);
      toast.success(`تم حفظ موقع "${draft.name}"`);
      setMapOpen(false);
    } catch {
      toast.error("تعذّر حفظ عنوان التوصيل، حاول مرة أخرى");
    }
  };

  const handleDeleteLocation = async (id: string) => {
    try {
      await deleteLocation(id);
      toast.success("تم حذف الموقع");
    } catch {
      toast.error("تعذّر حذف الموقع");
    }
  };

  const openOrderSheet = () => {
    if (!user) {
      toast.error("سجّل الدخول لإكمال الطلب");
      return;
    }
    if (!acceptOrders) {
      toast.error("المتجر لا يستقبل الطلبات حالياً");
      return;
    }
    if (!selectedMethod) {
      toast.error("اختر حساباً بنكياً متاحاً بعملة المتجر");
      return;
    }
    if (!isValidPhone(orderPhone)) {
      toast.error("يجب أن يبدأ رقم الهاتف بـ 7 ويتكوّن من 9 أرقام.");
      return;
    }
    setSheetOpen(true);
  };

  const confirmDemoOrder = async () => {
    if (busy) return;
    if (!user) {
      toast.error("سجّل الدخول قبل إرسال الطلب");
      return;
    }
    if (!acceptOrders) {
      toast.error("المتجر لا يستقبل الطلبات حالياً");
      return;
    }
    if (!selectedMethod) {
      toast.error("اختر حساباً بنكياً متاحاً بعملة المتجر");
      return;
    }
    if (import.meta.env["VITE_STOREFRONT_DEMO"] === "1") {
      toast.info("الطلب غير مفعّل في النسخة التجريبية، لم يتم إرسال أي طلب.");
      return;
    }
    if (!transferReference.trim()) {
      toast.error("أدخل رقم الإيداع أو الحوالة");
      return;
    }
    if (!receipt) {
      toast.error("أرفق صورة أو ملف سند الحوالة");
      return;
    }
    setBusy(true);
    try {
      await onComplete(finalTotal, itemsCount, {
        lines: detailed.map(({ product, variantLabel, quantity, unitPrice }) => ({
          title: product.title,
          model: variantLabel || product.id,
          image: product.image,
          quantity,
          unitPrice,
        })),
        receipt,
        bankId: paymentMethod,
        reference: transferReference.trim(),
        recipient: profile?.full_name || "",
        city: selectedLocation?.city || profile?.city || "",
        note: note.trim(),
        phone: localPhoneDigits(orderPhone),
        deliveryLabel: selectedLocation?.name ?? "",
        deliveryAddress: selectedLocation?.address || profileAddress || "",
        deliveryLat: selectedLocation ? selectedLocation.lat : profile?.lat ?? null,
        deliveryLng: selectedLocation ? selectedLocation.lng : profile?.lng ?? null,
      });
      setSheetOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر إرسال الطلب، حاول مجدداً");
    } finally {
      setBusy(false);
    }
  };

  if (detailed.length === 0) {
    return (
      <section className="px-4 pt-3 pb-28">
        <div className="product-card-surface flex flex-col items-center rounded-[22px] px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary">
            <PackageOpen className="h-8 w-8" strokeWidth={1.6} />
          </div>
          <h2 className="mt-4 text-lg font-black text-foreground">لا توجد منتجات لإتمام الطلب</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            أضف منتجات إلى السلة ثم عد لإكمال الشراء.
          </p>
          <Button
            asChild
            className="cart-checkout-surface mt-5 rounded-xl px-7 text-primary-foreground"
          >
            <Link to="/" search={{ tab: undefined }}>
              تصفح المنتجات
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="space-y-4 px-4 pt-2 pb-32">
        <Button
          variant="store"
          size="store"
          type="button"
          onClick={() => setMapOpen(true)}
          aria-label="تحديد عنوان التوصيل على الخريطة"
          className="product-card-surface flex w-full items-center gap-3 rounded-[18px] p-4 text-right"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <MapPin className="h-6 w-6" strokeWidth={1.8} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-foreground">عنوان التوصيل</h2>
              {selectedLocation ? (
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-black text-primary">
                  {selectedLocation.name}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-xs font-medium text-muted-foreground">
              {deliveryAddress}
            </p>
            <p className="mt-1 text-[10px] font-bold text-primary">
              {locations.length > 0
                ? "اضغط لاختيار موقع محفوظ أو إضافة موقع جديد"
                : "اضغط لتحديد الموقع على الخريطة"}
            </p>
          </div>
          <ChevronLeft className="h-5 w-5 shrink-0 text-primary" />
        </Button>

        <div className="product-card-surface rounded-[18px] p-4">
          <label
            htmlFor="checkout-phone"
            className="flex items-center gap-2 text-sm font-black text-foreground"
          >
            <Phone className="h-4 w-4 text-primary" />
            رقم الهاتف للتواصل <span className="text-danger-foreground">*</span>
          </label>
          <input
            id="checkout-phone"
            type="tel"
            dir="ltr"
            value={orderPhone}
            onChange={(event) => setOrderPhone(event.target.value)}
            placeholder="7XXXXXXXX"
            className="font-latin mt-2.5 h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 text-left text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
          {orderPhone && !isValidPhone(orderPhone) ? (
            <p role="alert" className="mt-1 text-xs text-red-600">
              يجب أن يبدأ رقم الهاتف بـ 7 ويتكوّن من 9 أرقام.
            </p>
          ) : null}
        </div>

        <div className="product-card-surface overflow-hidden rounded-[20px]">
          <div className="cart-hero-surface flex items-center gap-2 px-4 py-3 text-primary-foreground">
            <CreditCard className="h-5 w-5" />
            <h2 className="text-lg font-black">طريقة الدفع</h2>
          </div>
          <div className="space-y-2 p-3" role="radiogroup" aria-label="طريقة الدفع">
            {PAYMENT_METHODS.map((method) => {
              const Icon = method.icon;
              const disabled = method.id === "cash" && !cashEnabled;
              const active = paymentMethod === method.id;
              return (
                <div key={method.id}>
                  <Button
                    variant="store"
                    size="store"
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={disabled}
                    onClick={() => setPaymentMethod(method.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-right transition-colors ${
                      active
                        ? "border-primary/25 bg-primary-soft text-primary-soft-foreground"
                        : "border-border bg-surface text-foreground hover:bg-surface-subtle"
                    } disabled:opacity-55`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-lg ${active ? "bg-surface text-primary" : "bg-surface-subtle text-muted-foreground"}`}
                      >
                        {"logo" in method ? (
                          <img
                            src={method.logo}
                            alt=""
                            className="h-9 w-9 rounded-lg object-cover"
                          />
                        ) : (
                          <Icon className="h-5 w-5" strokeWidth={1.8} />
                        )}
                      </span>
                      <span className="text-[13px] font-bold">{method.label}</span>
                    </span>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${active ? "border-primary" : "border-muted-foreground/45"}`}
                    >
                      {active ? <span className="h-2.5 w-2.5 rounded-full bg-primary" /> : null}
                    </span>
                  </Button>
                  {method.id === "cash" && disabled ? (
                    <p className="mt-1 rounded-lg bg-danger-soft px-3 py-1.5 text-[10px] font-semibold text-danger-foreground">
                      يجب إكمال 3 طلبات على الأقل لاستخدام الدفع عند الاستلام. لديك{" "}
                      {completedOrders} طلب مكتمل.
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="product-card-surface rounded-[18px] p-4">
          <div className="flex items-center gap-2">
            <BadgePercent className="h-5 w-5 text-primary" />
            <h2 className="text-base font-black text-foreground">كود الخصم</h2>
          </div>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              applyCoupon();
            }}
          >
            <input
              value={coupon}
              onChange={(event) => setCoupon(event.target.value)}
              placeholder="الرجاء إدخال كود الخصم"
              aria-label="كود الخصم"
              className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface-subtle px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              dir="auto"
            />
            <Button
              disabled={busy}
              type="submit"
              className="cart-checkout-surface h-11 rounded-xl px-6 text-sm font-black text-primary-foreground"
            >
              تطبيق
            </Button>
          </form>
          <p className="mt-2 text-[10px] font-medium text-muted-foreground">
            كود التجربة:{" "}
            <span className="font-latin font-bold text-primary">أكواد الخصم غير مفعلة</span>
            {discountPercent > 0 ? (
              <span className="mr-2 font-bold text-primary">— خصم {discountPercent}% مفعّل</span>
            ) : null}
          </p>
        </div>

        <div className="product-card-surface overflow-hidden rounded-[20px]">
          <div className="cart-hero-surface flex items-center justify-between gap-3 px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              <h2 className="text-lg font-black">الإجمالي</h2>
            </div>
            <p className="font-latin text-xl font-black">
              {finalTotal.toFixed(2)} <span className="text-xs">ريال</span>
            </p>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_64px_40px_76px] gap-1 bg-primary-soft/70 px-3 py-2 text-[10px] font-bold text-foreground">
            <span>المنتج</span>
            <span className="text-center">السعر</span>
            <span className="text-center">الكمية</span>
            <span className="text-center">الإجمالي</span>
          </div>
          <div className="divide-y divide-border px-3">
            {detailed.map(({ product, unitPrice, quantity, variantLabel }) => (
              <div
                key={`${product.id}-${variantLabel ?? "standard"}`}
                className="grid grid-cols-[minmax(0,1fr)_64px_40px_76px] items-center gap-1 py-3"
              >
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[11px] leading-snug font-bold text-foreground">
                    {product.title}
                  </p>
                  {product.subtitle ? (
                    <p
                      className="font-latin mt-0.5 line-clamp-1 text-[9px] text-muted-foreground"
                      dir="auto"
                    >
                      {product.subtitle}
                    </p>
                  ) : null}
                  {variantLabel ? (
                    <p className="mt-0.5 line-clamp-1 text-[9px] text-muted-foreground">
                      {variantLabel}
                    </p>
                  ) : null}
                </div>
                <span className="font-latin text-center text-[11px] font-semibold">
                  {unitPrice.toFixed(2)}
                </span>
                <span className="font-latin text-center text-[11px] font-semibold">{quantity}</span>
                <span className="font-latin text-center text-[11px] font-bold">
                  {(unitPrice * quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
          <div className="space-y-1 border-t border-border bg-surface-subtle/60 px-4 py-3 text-xs">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>المجموع الفرعي</span>
              <span className="font-latin font-bold">{subtotal.toFixed(2)} {currency}</span>
            </div>
            {discountPercent > 0 ? (
              <div className="flex items-center justify-between text-primary">
                <span>الخصم ({discountPercent}%)</span>
                <span className="font-latin font-bold">- {discountAmount.toFixed(2)} {currency}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-between pt-1 text-sm font-black text-foreground">
              <span>الإجمالي النهائي</span>
              <span className="font-latin text-primary">{finalTotal.toFixed(2)} {currency}</span>
            </div>
          </div>
        </div>

        <Button
          type="button"
          onClick={openOrderSheet}
          className="cart-checkout-surface flex h-14 w-full items-center justify-center gap-2 rounded-xl text-lg font-black text-primary-foreground"
        >
          <CheckCircle2 className="h-5 w-5" />
          تنفيذ الطلب
        </Button>
        <p className="text-center text-[10px] font-medium text-muted-foreground">
          يُرسل الطلب والسند للمراجعة بعد تأكيد بيانات الحوالة.
        </p>
      </section>

      {sheetOpen ? (
        <div className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="transfer-sheet-title"
            className="sheet-panel max-h-[92vh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] bg-surface px-5 pt-3 pb-5 shadow-2xl"
          >
            <div className="mx-auto h-1.5 w-16 rounded-full bg-muted" />
            <div className="mt-3 flex items-center justify-between">
              <h2 id="transfer-sheet-title" className="text-xl font-black text-primary">
                إرسال حوالة
              </h2>
              <Button
                variant="store"
                size="store"
                type="button"
                aria-label="إغلاق نافذة الحوالة"
                onClick={() => setSheetOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-subtle text-muted-foreground"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="mt-4 rounded-[20px] bg-primary-soft/70 p-4 text-center">
              <div className="flex items-center justify-center gap-3">
                <Building2 className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-base font-black text-primary">{selectedMethod?.holder}</p>
                  <p className="font-latin mt-1 text-xl font-black tracking-wide text-primary">
                    {selectedMethod?.number}
                  </p>
                </div>
                <Button
                  variant="store"
                  size="store"
                  type="button"
                  aria-label="نسخ رقم الحساب"
                  onClick={() => {
                    void navigator.clipboard?.writeText(selectedMethod?.number ?? "");
                    toast.success("تم نسخ رقم الحساب");
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface text-primary"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-3 flex justify-center gap-2 text-[11px] font-bold text-primary">
                <span className="rounded-full bg-surface/55 px-4 py-1">
                  {selectedMethod?.currency}
                </span>
              </div>
            </div>

            <div className="mt-4 text-center">
              <h3 className="text-base font-black text-primary">
                يرجى الدفع عبر {selectedMethod?.label ?? "الحوالة"}
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                راجع بيانات الحساب وأرفق صورة سند التحويل الفعلي.
              </p>
            </div>

            <form
              className="mt-4 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                confirmDemoOrder();
              }}
            >
              <input
                value={transferReference}
                onChange={(event) => setTransferReference(event.target.value)}
                placeholder="رقم الإيداع أو الحوالة"
                aria-label="رقم الإيداع أو الحوالة"
                className="h-12 w-full rounded-xl border border-border bg-surface-subtle px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />

              <div className="rounded-2xl border border-dashed border-primary/45 bg-primary-soft/35 p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-foreground">
                      إرفاق السند <span className="text-danger-foreground">*</span>
                    </p>
                    <p
                      className={`mt-0.5 truncate text-[10px] ${receipt ? "font-bold text-primary" : "text-muted-foreground"}`}
                    >
                      {receipt ? receipt.name : "صورة سند التحويل"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={() => receiptInputRef.current?.click()}
                    className="cart-checkout-surface h-9 rounded-lg px-4 text-xs font-bold text-primary-foreground"
                  >
                    <Upload className="ml-1 h-4 w-4" /> رفع
                  </Button>
                  <input
                    ref={receiptInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    aria-label="اختيار ملف سند الحوالة"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (
                        file &&
                        (!["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
                          file.size > 5242880)
                      ) {
                        setReceipt(null);
                        event.target.value = "";
                        toast.error("اختر صورة PNG أو JPEG أو WebP بحجم 5 ميجابايت أو أقل");
                        return;
                      }
                      setReceipt(file ?? null);
                    }}
                  />
                </div>
              </div>

              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="ملاحظة (اختياري)"
                aria-label="ملاحظة الطلب"
                rows={2}
                className="w-full resize-none rounded-xl border border-border bg-surface-subtle p-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />

              <div className="flex items-center justify-between rounded-xl bg-surface-subtle px-3 py-2 text-xs">
                <span className="flex items-center gap-1 font-bold text-muted-foreground">
                  <ReceiptText className="h-4 w-4" /> إجمالي الطلب
                </span>
                <span className="font-latin font-black text-primary">
                  {finalTotal.toFixed(2)} {currency}
                </span>
              </div>

              <Button
                disabled={busy}
                type="submit"
                className="cart-checkout-surface flex h-13 w-full items-center justify-center gap-2 rounded-xl text-base font-black text-primary-foreground"
              >
                <Check className="h-5 w-5" /> لقد قمت بالدفع
              </Button>
              <p className="text-center text-[10px] text-muted-foreground">
                تخضع الحوالة للمراجعة قبل اعتماد الدفع.
              </p>
            </form>
          </div>
        </div>
      ) : null}

      <LocationPickerDialog
        open={mapOpen}
        locations={locations}
        selectedId={selectedLocation?.id ?? null}
        defaultPhone={orderPhone || profile?.phone || ""}
        busy={savingLocation}
        onClose={() => setMapOpen(false)}
        onSelect={(id) => void selectLocation(id)}
        onDelete={(id) => void handleDeleteLocation(id)}
        onAdd={(draft) => void handleAddLocation(draft)}
      />
    </>
  );
}
