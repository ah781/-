import {useCatalog} from '@/context/catalog';
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  Heart,
  LayoutGrid,
  MessageSquareText,
  Share,
  ShieldCheck,
  ShoppingCart,
  Star,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  getProductDetails,
  type Product,
} from "@/data/catalog";
import { ProductBrandBadge } from "@/components/suntree/BrandMarks";
import { useStore } from "@/context/store";
import { MotionImage } from "@/components/suntree/MotionImage";
import { AddToCartButton } from "@/components/suntree/AddToCartButton";

export const Route = createFileRoute("/product/$productId")({
  head:()=>({meta:[{title:"تفاصيل المنتج | سنتري"}]}),
  component: ProductDetailRoute,
});

function CartPlusIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <span className="relative inline-flex items-center justify-center">
      <ShoppingCart className={className} strokeWidth={2.1} />
    </span>
  );
}

function ProductDetailRoute() {
 const {getProductById}=useCatalog();

  const { productId } = Route.useParams();
  const product = getProductById(productId);

  if (!product) {
    return (
      <div className="min-h-screen bg-surface-canvas">
        <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col items-center justify-center bg-background px-6 text-center">
          <p className="text-base font-extrabold text-foreground">المنتج غير موجود</p>
          <Link
            to="/"
            search={{ tab: undefined }}
            className="mt-4 rounded-full bg-primary px-6 py-2.5 text-xs font-bold text-primary-foreground"
          >
            العودة للرئيسية
          </Link>
        </div>
      </div>
    );
  }

  return <ProductDetailContent key={product.id} product={product} />;
}

function ProductDetailContent({ product }: { product: Product }) {
 const {getRelatedProducts}=useCatalog();

  const router = useRouter();
  const navigate = useNavigate();
  const { favorites, toggleFavorite, addToCart } = useStore();

  const details = getProductDetails(product);
  const relatedProducts = getRelatedProducts(product);
  const variants = product.variants ?? [];
  const initialVariant = variants.find((v) => v.inStock !== false) ?? variants[0];

  const [activeSlide, setActiveSlide] = useState(0);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(initialVariant?.id ?? "");

  const selectedVariant = variants.find((v) => v.id === selectedVariantId) ?? initialVariant;
  const isFavorite = favorites.includes(product.id);
  const finalPrice = product.price + (selectedVariant?.priceDelta ?? 0);
  const canPurchase =
    product.inStock && (selectedVariant ? selectedVariant.inStock !== false : true);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.history.back();
    } else {
      void navigate({ to: "/", search: { tab: undefined } });
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      toast.success("تم نسخ رابط المنتج");
    } catch {
      toast.info("يمكنك نسخ رابط المنتج من شريط المتصفح");
    }
  };

  const handleAddToCart = () => {
    if (!canPurchase) return;
    addToCart(product, selectedVariant?.label);
  };

  const handleBuyNow = () => {
    if (!canPurchase) return;
    addToCart(product, selectedVariant?.label);
    void navigate({ to: "/", search: { tab: "cart" } });
  };

  return (
    <div className="min-h-screen bg-surface-canvas">
      <div className="product-detail-page relative mx-auto min-h-screen w-full max-w-[430px] overflow-x-clip pb-28 sm:imported-shadow-1">
        {/* Top Bar: Back Arrow (Right), Title (Center), Share & Favorite (Left) */}
        <header className="product-detail-header">
          <Button
            variant="store"
            size="store"
            type="button"
            aria-label="رجوع"
            onClick={handleBack}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary-soft/60"
          >
            <ArrowRight className="h-[22px] w-[22px]" strokeWidth={2.3} />
          </Button>

          <span className="product-detail-heading">وصف المنتج</span>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="store"
              size="store"
              type="button"
              aria-label="مشاركة المنتج"
              onClick={() => void handleShare()}
              className="motion-button flex h-10 w-10 items-center justify-center rounded-xl border border-border/70 bg-surface text-foreground imported-shadow-8"
            >
              <Share className="h-[18px] w-[18px]" strokeWidth={2} />
            </Button>

            <Button
              variant="store"
              size="store"
              type="button"
              aria-label={isFavorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
              aria-pressed={isFavorite}
              onClick={() => toggleFavorite(product.id)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/70 bg-surface text-foreground imported-shadow-8 transition-transform active:scale-95"
            >
              <Heart
                className={`h-[19px] w-[19px] transition-colors ${
                  isFavorite ? "fill-primary text-primary" : "text-foreground/80"
                }`}
                strokeWidth={2}
              />
            </Button>
          </div>
        </header>

        <main className="px-4 pt-2">
          {/* Product Gallery Showcase Card */}
          <section aria-label="معرض صور المنتج">
            <div className="product-gallery-frame">
              <div className="product-gallery-stage">
                <MotionImage
                  src={product.images?.[activeSlide] ?? product.image}
                  alt={product.title + " - صورة " + (activeSlide + 1)}
                  className="h-full w-full object-contain"
                />
                {product.brand ? (
                  <div className="absolute bottom-3 left-3 rounded-lg bg-surface/85 px-2 py-1 backdrop-blur-xs">
                    <ProductBrandBadge brand={product.brand} />
                  </div>
                ) : null}
              </div>
            </div>

            {/* Pagination Dots Pill */}
            <div className="mt-3 flex justify-center">
              <div
                role="tablist"
                aria-label="صور المنتج"
                className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-surface px-3 py-1.5 shadow-xs"
              >
                {(product.images?.length ? product.images : [product.image]).map((_image, idx) => {
                  const active = activeSlide === idx;
                  return (
                    <Button
                      variant="store"
                      size="store"
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`عرض الصورة ${idx + 1}`}
                      onClick={() => setActiveSlide(idx)}
                      className={`h-2.5 w-2.5 rounded-full transition-all ${
                        active ? "scale-110 bg-primary" : "bg-border hover:bg-muted-foreground/40"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </section>

          {/* Title, Price & Warranty Row */}
          <section className="mt-4 text-right">
            <h1 className="product-detail-title">
              {product.title}
              {product.subtitle ? (
                <span className="font-latin mr-1.5 text-[15px] font-bold text-muted-foreground">
                  {product.subtitle}
                </span>
              ) : null}
            </h1>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex items-baseline gap-1 text-primary">
                  <span className="font-latin text-[26px] font-black">{finalPrice.toFixed(2)}</span>
                  <span className="text-[16px] font-extrabold">{product.currencyLabel}</span>
                </div>
                {product.originalPrice != null && product.originalPrice > product.price && <span className="text-xs text-muted-foreground">السعر السابق: <del>{(product.originalPrice + (selectedVariant?.priceDelta ?? 0)).toFixed(2)} {product.currencyLabel}</del></span>}
                {!product.inStock ? (
                  <span className="rounded-full border border-danger-border bg-danger-soft px-2.5 py-0.5 text-[11px] font-bold text-danger-foreground">
                    غير متوفر
                  </span>
                ) : null}
              </div>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary-soft/70 px-3.5 py-1.5 text-[13px] font-bold text-primary-soft-foreground">
                <ShieldCheck
                  className="h-[18px] w-[18px] fill-primary text-primary-foreground"
                  strokeWidth={2}
                />
                <span>{details.warranty}</span>
              </span>
            </div>
          </section>

          {/* Description Card */}
          <section aria-labelledby="heading-description" className="product-info-panel mt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" strokeWidth={2.1} />
                <h2 id="heading-description" className="text-[16px] font-black text-foreground">
                  الوصف
                </h2>
              </div>

              <Button
                variant="store"
                size="store"
                type="button"
                aria-label={descriptionExpanded ? "عرض وصف مختصر" : "عرض الوصف كاملًا"}
                aria-controls="product-description-text"
                aria-expanded={descriptionExpanded}
                onClick={() => setDescriptionExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-full bg-primary-soft/80 px-3 py-1 text-[12.5px] font-bold text-primary-soft-foreground transition-colors hover:bg-primary-soft"
              >
                <span>{descriptionExpanded ? "أقل" : "أكثر"}</span>
                {descriptionExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" strokeWidth={2.4} />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.4} />
                )}
              </Button>
            </div>

            <p
              id="product-description-text"
              className={`mt-2.5 text-right text-[14px] leading-[1.8] font-medium text-muted-foreground ${
                descriptionExpanded ? "" : "line-clamp-3"
              }`}
            >
              {details.description}
            </p>
          </section>

          {product.specs?.some((spec) => spec.name?.trim() && spec.value?.trim()) && (
            <section className="product-info-panel mt-3" aria-labelledby="heading-specifications">
              <h2 id="heading-specifications" className="text-[16px] font-black text-foreground">المواصفات الفنية</h2>
              <dl className="mt-3 space-y-2">
                {product.specs.filter((spec) => spec.name?.trim() && spec.value?.trim()).map((spec, index) => (
                  <div key={index} className="flex justify-between gap-3 text-sm">
                    <dt className="text-muted-foreground">{spec.name}</dt><dd className="font-bold">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {product.warrantyDetails && <p className="product-info-panel mt-3 text-sm">{product.warrantyDetails}</p>}

          {/* Rate Product Card */}
          <section
            aria-labelledby="heading-rate"
            className="product-info-panel mt-3 flex items-center justify-between gap-3"
          >
            <div className="min-w-0 flex-1 text-right">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-primary" strokeWidth={2.1} />
                <h2 id="heading-rate" className="text-[16px] font-black text-foreground">
                  قيم هذا المنتج
                </h2>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-[1.6] font-medium text-muted-foreground">
                لا توجد تقييمات بعد. يمكنك تقييم هذا المنتج بعد إكمال طلب شرائه.
              </p>
            </div>

            <div className="product-review-symbol">
              <MessageSquareText className="h-6 w-6" strokeWidth={1.8} />
            </div>
          </section>

          {/* Available Sizes / Options Section */}
          {variants.length > 0 ? (
            <section aria-labelledby="heading-variants" className="product-options-section">
              <div className="mb-3 flex items-center gap-1.5">
                <Zap className="h-[18px] w-[18px] fill-primary text-primary" strokeWidth={2} />
                <h2 id="heading-variants" className="text-[15.5px] font-black text-foreground">
                  {details.optionsTitle}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-4">
                {variants.map((variant) => {
                  const outOfStock = variant.inStock === false;
                  const isSelected = !outOfStock && selectedVariant?.id === variant.id;
                  const displayText = variant.shortLabel ?? variant.label;

                  return (
                    <Button
                      variant="store"
                      size="store"
                      key={variant.id}
                      type="button"
                      disabled={outOfStock}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`min-w-0 min-h-10 rounded-full px-2 py-2 text-[13.5px] font-extrabold transition-all active:scale-95 ${
                        outOfStock
                          ? "cursor-not-allowed border border-transparent bg-muted text-muted-foreground"
                          : isSelected
                            ? "filter-pill-active border border-transparent text-primary-foreground"
                            : "border border-primary bg-surface text-foreground hover:bg-primary-soft/40"
                      }`}
                    >
                      <span className="font-latin" dir="ltr">
                        {displayText}
                      </span>
                      {outOfStock ? (
                        <span className="mr-1 text-[12px] font-bold text-danger-foreground">
                          (نفذ)
                        </span>
                      ) : null}
                    </Button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Related Products Section */}
          {relatedProducts.length > 0 ? (
            <section aria-labelledby="heading-related" className="mt-5">
              <div className="mb-3 flex items-center gap-2">
                <LayoutGrid className="h-5 w-5 fill-primary text-primary" strokeWidth={2} />
                <h2 id="heading-related" className="text-[16.5px] font-black text-foreground">
                  منتجات ذات صلة
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {relatedProducts.map((item) => {
                  const itemFav = favorites.includes(item.id);
                  return (
                    <article key={item.id} className="premium-product-card product-related-card">
                      <div>
                        <div className="flex justify-end">
                          <Button
                            variant="store"
                            size="store"
                            type="button"
                            aria-label={itemFav ? "إزالة من المفضلة" : "إضافة للمفضلة"}
                            aria-pressed={itemFav}
                            onClick={() => toggleFavorite(item.id)}
                            className="favorite-button flex h-7 w-7 items-center justify-center rounded-full bg-surface-subtle text-foreground/75"
                          >
                            <Heart
                              className={`h-4 w-4 ${
                                itemFav ? "fill-primary text-primary" : "text-foreground/75"
                              }`}
                              strokeWidth={1.9}
                            />
                          </Button>
                        </div>

                        <Link
                          to="/product/$productId"
                          params={{ productId: item.id }}
                          className="block"
                        >
                          <div className="product-related-image product-image-frame overflow-hidden">
                            <MotionImage
                              src={item.image}
                              alt={item.title}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          </div>

                          {item.brand ? (
                            <div className="mb-2 flex justify-end">
                              <ProductBrandBadge brand={item.brand} />
                            </div>
                          ) : null}

                          <h3 className="line-clamp-2 min-h-[2.7rem] border-t border-border/60 pt-2 text-right text-[13px] leading-[1.5] font-bold text-foreground">
                            {item.title}
                          </h3>
                        </Link>
                      </div>

                      <div className="mt-2">
                        {!item.inStock ? (
                          <div className="mb-1.5 flex justify-start">
                            <span className="rounded-full border border-danger-border bg-danger-soft px-2.5 py-0.5 text-[10.5px] font-bold text-danger-foreground">
                              غير متوفر
                            </span>
                          </div>
                        ) : null}

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-1 text-primary">
                            <span className="font-latin text-[18px] font-black">
                              {item.price.toFixed(2)}
                            </span>
                            <span className="text-[12.5px] font-bold">{item.currencyLabel}</span>
                          </div>

                          <Button
                            variant="store"
                            size="store"
                            type="button"
                            disabled={!item.inStock}
                            aria-label={
                              item.inStock ? `أضف ${item.title} للسلة` : `${item.title} غير متوفر`
                            }
                            onClick={() => addToCart(item)}
                            className={`flex h-9 w-11 shrink-0 items-center justify-center rounded-xl transition-transform active:scale-95 ${
                              item.inStock
                                ? "action-circle-btn text-primary-foreground"
                                : "cursor-not-allowed bg-muted text-muted-foreground/50"
                            }`}
                          >
                            <ShoppingCart className="h-[17px] w-[17px]" strokeWidth={2.1} />
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ) : null}
        </main>

        {/* Sticky Bottom Action Bar */}
        <div className="fixed inset-x-0 bottom-0 z-40">
          <div className="product-purchase-bar">
            <AddToCartButton
              key={selectedVariantId}
              product={product}
              wide
              disabled={!canPurchase}
              onAddToCart={handleAddToCart}
              {...(selectedVariant?.label ? { variantLabel: selectedVariant.label } : {})}
            />

            <Button
              variant="store"
              size="store"
              type="button"
              disabled={!canPurchase}
              onClick={handleBuyNow}
              className="product-purchase-secondary"
            >
              <CreditCard className="h-5 w-5 text-primary" strokeWidth={2} />
              <span>الشراء الآن</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
