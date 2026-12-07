import {useCatalog} from '@/context/catalog';
import { Button } from "@/components/ui/button";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Heart,
  LayoutGrid,
  List,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  type CategoryPageSlug,
  type Product,
} from "@/data/catalog";
import { FilledBagIcon, ProductBrandBadge } from "@/components/suntree/BrandMarks";
import { BottomNav } from "@/components/suntree/BottomNav";
import { useStore } from "@/context/store";
import { matchesProductSearch } from "@/lib/search";
import { AddToCartButton } from "@/components/suntree/AddToCartButton";
import { MotionImage } from "@/components/suntree/MotionImage";

export const Route = createFileRoute("/category/$categoryId")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
  }),
  head: ({ params }) => {
    const title = "المنتجات";
    return {
      meta: [
        { title: `${title} | سنتري SUNTREE` },
        {
          name: "description",
          content: `تصفح منتجات ${title} الأصلية بأفضل الأسعار من متجر سنتري.`,
        },
        { property: "og:title", content: `${title} | سنتري SUNTREE` },
        {
          property: "og:description",
          content: `تصفح منتجات ${title} الأصلية من متجر سنتري.`,
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CategoryProductsPage,
});

function CategoryProductCard({
  product,
  layout,
  isFavorite,
  onToggleFavorite,
  onAddToCart,
  onOpenOptions,
}: {
  product: Product;
  layout: "grid" | "list";
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onAddToCart: (product: Product) => void;
  onOpenOptions: (product: Product) => void;
}) {
  const formattedPrice = product.price.toFixed(2);

  const renderActionButton = () => {
    const isOptions = product.actionType === "circle-options";
    const isPlus = product.actionType === "circle-plus";
    const disabled = !product.inStock;
    if (!isOptions) return <AddToCartButton product={product} onAddToCart={onAddToCart} />;

    return (
      <Button
        variant="store"
        size="store"
        type="button"
        disabled={disabled}
        aria-label={
          disabled
            ? `${product.title} غير متوفر`
            : isOptions
              ? `اختر مواصفات ${product.title}`
              : `أضف ${product.title} للسلة`
        }
        onClick={() => (isOptions ? onOpenOptions(product) : onAddToCart(product))}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 ${
          disabled
            ? "cursor-not-allowed bg-muted text-muted-foreground/55"
            : "action-circle-btn text-primary-foreground"
        }`}
      >
        {isOptions ? (
          <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={2.1} />
        ) : isPlus ? (
          <Plus className="h-5 w-5" strokeWidth={2.4} />
        ) : (
          <ShoppingCart className="h-[18px] w-[18px]" strokeWidth={2.1} />
        )}
      </Button>
    );
  };

  if (layout === "list") {
    return (
      <article className="premium-product-card product-card-surface flex items-center gap-3 rounded-[22px] p-3">
        <Link
          to="/product/$productId"
          params={{ productId: product.id }}
          className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl"
        >
          <MotionImage
            src={product.image.startsWith("/media/") ? product.image + "?size=thumbnail" : product.image}
            alt={product.title}
            className="product-card-image h-[80%] w-[80%] object-contain"
          />
        </Link>
        <div className="min-w-0 flex-1 text-right">
          <div className="flex items-center justify-between gap-2">
            {product.brand ? <ProductBrandBadge brand={product.brand} /> : <span />}
            <Button
              variant="store"
              size="store"
              type="button"
              aria-label={isFavorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
              aria-pressed={isFavorite}
              onClick={() => onToggleFavorite(product.id)}
              className="favorite-button flex h-8 w-8 items-center justify-center rounded-xl bg-surface-subtle text-muted-foreground"
            >
              <Heart
                className={`h-4 w-4 ${isFavorite ? "fill-brand-red text-brand-red" : "text-foreground/75"}`}
                strokeWidth={1.9}
              />
            </Button>
          </div>
          <Link to="/product/$productId" params={{ productId: product.id }} className="block">
            <h2 className="mt-1 line-clamp-2 text-[13.5px] leading-snug font-bold text-foreground">
              {product.title}
            </h2>
          </Link>
          <div className="mt-2 flex items-center justify-between">
            <div className="flex flex-col items-start">
              {!product.inStock ? (
                <span className="mb-1 rounded-full border border-danger-border bg-danger-soft px-2.5 py-0.5 text-[10px] font-bold text-danger-foreground">
                  غير متوفر
                </span>
              ) : <span className="mb-1 text-[10px] font-bold text-primary">متوفر</span>}
              <span className="font-latin text-[16px] font-extrabold text-primary">
                {formattedPrice}{" "}
                <span className="text-[13px] font-bold">{product.currencyLabel}</span>
              </span>
              {product.originalPrice != null && product.originalPrice > product.price && <span className="text-xs text-muted-foreground">السعر السابق: <del>{product.originalPrice.toFixed(2)} {product.currencyLabel}</del></span>}
            </div>
            {renderActionButton()}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="premium-product-card product-card-surface flex flex-col justify-between rounded-[22px] p-3">
      <div>
        {/* Top-left heart in soft rounded square (matches photo_10) */}
        <div className="flex justify-end">
          <Button
            variant="store"
            size="store"
            type="button"
            aria-label={isFavorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
            aria-pressed={isFavorite}
            onClick={() => onToggleFavorite(product.id)}
            className="favorite-button flex h-8 w-8 items-center justify-center rounded-xl bg-surface-subtle text-foreground/80"
          >
            <Heart
              className={`h-[17px] w-[17px] transition-colors ${
                isFavorite ? "fill-brand-red text-brand-red" : "text-foreground/80"
              }`}
              strokeWidth={1.85}
            />
          </Button>
        </div>

        {/* Product Image */}
        <Link to="/product/$productId" params={{ productId: product.id }} className="block">
          <div className="product-image-frame my-1 flex aspect-square w-full items-center justify-center overflow-hidden bg-white">
            <MotionImage
              src={product.image.startsWith("/media/") ? product.image + "?size=thumbnail" : product.image}
              alt={product.title}
              className="product-card-image h-[80%] w-[80%] object-contain"
              loading="lazy"
            />
          </div>

          {/* Brand logo on the LEFT side directly below image (matches photo_10) */}
          {product.brand ? (
            <div className="mb-1.5 flex justify-end">
              <ProductBrandBadge brand={product.brand} />
            </div>
          ) : null}

          {/* Product Title */}
          <h2 className="line-clamp-2 min-h-[2.45rem] text-right text-[13.5px] leading-[1.35] font-bold text-foreground">
            {product.title}
          </h2>
          {product.subtitle && <p dir="ltr" className="line-clamp-1 text-right text-xs text-muted-foreground">{product.subtitle}</p>}
        </Link>
      </div>

      {/* Out-of-stock pill, price, and circular action button */}
      <div className="mt-2">
        {!product.inStock ? (
          <div className="mb-1.5 flex justify-start">
            <span className="rounded-full border border-danger-border bg-danger-soft px-2.5 py-0.5 text-[10.5px] font-bold text-danger-foreground">
              غير متوفر
            </span>
          </div>
        ) : <p className="mb-1.5 text-[11px] font-bold text-primary">متوفر</p>}

        <div className="flex items-baseline justify-start gap-1 text-primary">
          <span className="font-latin text-[17px] font-extrabold ">{formattedPrice}</span>
          <span className="text-[13.5px] font-bold">{product.currencyLabel}</span>
        </div>
        {product.originalPrice != null && product.originalPrice > product.price && <p className="text-xs text-muted-foreground">السعر السابق: <del>{product.originalPrice.toFixed(2)} {product.currencyLabel}</del></p>}

        <div className="mt-2.5 flex justify-end">{renderActionButton()}</div>
      </div>
    </article>
  );
}

function CategoryProductsPage() {
 const {CATEGORY_PAGE_TITLES,getProductsForCategorySlug,categories,products}=useCatalog();

  const { categoryId } = Route.useParams();
  const { q } = Route.useSearch();
  const { cartCount, favorites, toggleFavorite, addToCart, setOptionsProduct } = useStore();

  const [searchQuery, setSearchQuery] = useState(q ?? "");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  const pageTitle = CATEGORY_PAGE_TITLES[categoryId as CategoryPageSlug] ?? "المنتجات";

  const baseProducts = useMemo(() => getProductsForCategorySlug(categoryId), [categoryId, categories, products]);
  const categoryBanner = categories.find((category) => category.id === categoryId)?.banner;

  const visibleProducts = useMemo(() => {
    return baseProducts.filter((product) => matchesProductSearch(product, deferredSearchQuery));
  }, [baseProducts, deferredSearchQuery]);

  return (
    <div className="min-h-screen bg-surface-canvas">
      <div className="categories-ambient-bg relative mx-auto min-h-screen w-full max-w-[430px] overflow-x-clip bg-background pb-28 sm:imported-shadow-1">
        {/* Top Bar: Back Arrow (Right), Centered Title, List Toggle + Bag (Left) */}
        <header className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
          <Link
            to="/categories"
            aria-label="العودة للأقسام"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-brand-wordmark transition-colors hover:bg-primary-soft/60"
          >
            <ArrowRight className="h-5 w-5" strokeWidth={2.2} />
          </Link>

          <h1 className="whitespace-nowrap text-[17.5px] font-black text-brand-wordmark">
            {pageTitle}
          </h1>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="store"
              size="store"
              type="button"
              aria-label={layout === "grid" ? "التبديل لعرض القائمة" : "التبديل للعرض الشبكي"}
              onClick={() => setLayout((prev) => (prev === "grid" ? "list" : "grid"))}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft/75 text-primary transition-colors hover:bg-primary-soft"
            >
              {layout === "grid" ? (
                <List className="h-[18px] w-[18px]" strokeWidth={2.2} />
              ) : (
                <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={2.2} />
              )}
            </Button>

            <Link
              to="/"
              search={{ tab: "cart" }}
              aria-label="الذهاب إلى السلة"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft/75 text-primary transition-colors hover:bg-primary-soft"
            >
              <FilledBagIcon
                className="h-[19px] w-[19px] text-primary"
                handleColor="var(--primary-soft)"
              />
            </Link>
          </div>
        </header>
        {categoryBanner && <div className="px-4 pt-1"><img src={categoryBanner} alt="" className="aspect-[2/1] w-full rounded-xl object-contain" loading="lazy" /></div>}

        {/* Search Bar matching photo_10 */}
        <div className="px-4 pt-1">
          <div className="premium-search flex h-11 items-center gap-2 rounded-full border border-border bg-surface px-4 imported-shadow-7">
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث منتج..."
              aria-label="البحث في المنتجات"
              className="h-full w-full bg-transparent text-right text-[13.5px] font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {searchQuery ? (
              <Button
                variant="store"
                size="store"
                type="button"
                aria-label="مسح البحث"
                onClick={() => setSearchQuery("")}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </Button>
            ) : null}
            <button type="button" aria-label="فتح البحث" onClick={() => searchInputRef.current?.focus()} className="store-control flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-brand-wordmark"><Search className="h-5 w-5" strokeWidth={2} aria-hidden="true" /></button>
          </div>
        </div>

        {/* Filter Pill Row: "الكل" active green pill on the right */}
        <div className="mt-3 flex items-center gap-2 px-4">
          <Button
            variant="store"
            size="store"
            type="button"
            onClick={() => setSearchQuery("")}
            className="filter-pill-active rounded-full px-5 py-1.5 text-[13px] font-bold text-primary-foreground"
          >
            الكل
          </Button>
        </div>

        {/* Products Grid or List */}
        <main className="mt-3.5 px-4">
          {visibleProducts.length === 0 ? (
            <div className="product-card-surface rounded-[22px] p-8 text-center">
              <p className="text-sm font-bold text-foreground">لا توجد منتجات مطابقة</p>
              <Button
                variant="store"
                size="store"
                type="button"
                onClick={() => {
                  setSearchQuery("");
                }}
                className="mt-3 rounded-full bg-primary-soft px-4 py-1.5 text-xs font-bold text-primary-soft-foreground"
              >
                إعادة الضبط
              </Button>
            </div>
          ) : (
            <div className={layout === "grid" ? "grid grid-cols-2 gap-3" : "space-y-3"}>
              {visibleProducts.map((product) => (
                <CategoryProductCard
                  key={product.id}
                  product={product}
                  layout={layout}
                  isFavorite={favorites.includes(product.id)}
                  onToggleFavorite={toggleFavorite}
                  onAddToCart={addToCart}
                  onOpenOptions={setOptionsProduct}
                />
              ))}
            </div>
          )}
        </main>

        <BottomNav activeTab="categories" cartCount={cartCount} />
      </div>
    </div>
  );
}
