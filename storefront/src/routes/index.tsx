import {useCatalog} from '@/context/catalog';
import { Button } from "@/components/ui/button";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, ChevronLeft, LayoutGrid, Search, SlidersHorizontal, X } from "lucide-react";
import { toast } from "sonner";
import { type CategoryId } from "@/data/catalog";
import { MotionImage } from "@/components/suntree/MotionImage";
import {
  FeaturedDiamondIcon,
  NewProductsBadgeIcon,
  SuntreeLogo,
} from "@/components/suntree/BrandMarks";
import { HeroCarousel } from "@/components/suntree/HeroCarousel";
import { ProductCard } from "@/components/suntree/ProductCard";
import { BottomNav, type NavTab } from "@/components/suntree/BottomNav";
import { CartView } from "@/components/suntree/SecondaryViews";
import { OrdersView } from "@/components/suntree/OrdersView";
import { AccountView } from "@/components/suntree/AccountView";
import { useStore } from "@/context/store";
import { matchesProductSearch } from "@/lib/search";

type HomeTabParam = "cart" | "orders" | "account";

function parseHomeTab(value: unknown): HomeTabParam | undefined {
  if (value === "cart" || value === "orders" || value === "account") return value;
  return undefined;
}

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => ({
    tab: parseHomeTab(search["tab"]),
    ...(search["tab"] === "orders" && typeof search["order"] === "string" ? { order: search["order"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "سنتري SUNTREE | الرئيسية — قواطع ومستلزمات الطاقة والإنارة" },
      {
        name: "description",
        content:
          "تصفح أحدث قواطع سنتري MCB و MCCB، مصابيح ليبير، الانفرترات وبطاريات الليثيوم بأفضل الأسعار.",
      },
      {
        property: "og:title",
        content: "سنتري SUNTREE | قواطع ومستلزمات الطاقة والإنارة",
      },
      {
        property: "og:description",
        content: "تصفح أحدث قواطع سنتري MCB و MCCB، مصابيح ليبير، الانفرترات وبطاريات الليثيوم.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SuntreeStorefront,
});

function SuntreeStorefront() {
 const {PRODUCTS,CATEGORIES}=useCatalog();

  const { tab, order } = Route.useSearch();
  const navigate = useNavigate();
  const activeTab: NavTab = tab ?? "home";

  const {
    cart,
    cartCount,
    favorites,
    orders,
    hasUnreadNotif,
    setNotifOpen,
    markNotifRead,
    setOptionsProduct,
    addToCart,
    toggleFavorite,
    updateCartQty,
    removeCartItem,
  } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<CategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [showAllNew, setShowAllNew] = useState(true);
  const [showAllFeatured, setShowAllFeatured] = useState(true);

  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter((product) => {
      if (selectedCategory !== "all" && product.category !== selectedCategory && !CATEGORIES.some((category) => category.parentId === selectedCategory && category.id === product.category)) {
        return false;
      }
      if (onlyInStock && !product.inStock) return false;
      return matchesProductSearch(product, deferredSearchQuery);
    });
  }, [PRODUCTS, CATEGORIES, deferredSearchQuery, selectedCategory, onlyInStock]);

  const newProducts = useMemo(
    () => filteredProducts.filter((p) => p.section === "new"),
    [filteredProducts],
  );
  const featuredProducts = useMemo(
    () => filteredProducts.filter((p) => p.section === "featured"),
    [filteredProducts],
  );

  const handleCheckout = () => {
    void navigate({ to: "/checkout" });
  };

  const isFiltering = selectedCategory !== "all" || searchQuery.trim().length > 0 || onlyInStock;

  return (
    <div className="min-h-screen bg-surface-canvas sm:py-0">
      <div className="header-ambient-wave relative mx-auto min-h-screen w-full max-w-[430px] overflow-x-clip bg-background sm:imported-shadow-1">
        {/* Top Brand Header */}
        {activeTab === "orders" ? null : activeTab === "account" ? (
          <header className="grid grid-cols-[44px_1fr_44px] items-center px-4 pt-4 pb-3">
            <Link
              to="/category/$categoryId"
              params={{ categoryId: "all" }}
              search={{ q: undefined }}
              aria-label="بحث في المنتجات"
              className="store-control flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft/80 text-foreground imported-shadow-4"
            >
              <Search className="h-5 w-5" strokeWidth={2} />
            </Link>
            <Link
              to="/"
              search={{ tab: undefined }}
              aria-label="الرئيسية - سنتري"
              className="justify-self-center"
            >
              <SuntreeLogo />
            </Link>
            <Button
              variant="store"
              size="store"
              type="button"
              aria-label="الإشعارات"
              onClick={() => {
                setNotifOpen(true);
                markNotifRead();
              }}
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-primary imported-shadow-2 transition-transform active:scale-95"
            >
              <Bell className="h-[22px] w-[22px] fill-primary text-primary" strokeWidth={1.8} />
              {hasUnreadNotif ? (
                <span className="absolute top-1.5 left-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-brand-red" />
              ) : null}
            </Button>
          </header>
        ) : (
          <header className="flex items-center justify-between px-4 pt-3.5 pb-2">
            <Link
              to="/"
              search={{ tab: undefined }}
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
              }}
              aria-label="العودة للرئيسية - سنتري"
              className="text-right"
            >
              <SuntreeLogo />
            </Link>

            <Button
              variant="store"
              size="store"
              type="button"
              aria-label="الإشعارات"
              onClick={() => {
                setNotifOpen(true);
                markNotifRead();
              }}
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-primary imported-shadow-2 transition-transform active:scale-95"
            >
              <Bell className="h-[22px] w-[22px] fill-primary text-primary" strokeWidth={1.8} />
              {hasUnreadNotif ? (
                <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-primary" />
              ) : null}
            </Button>
          </header>
        )}

        {/* Main Content per Active Tab */}
        <main key={activeTab} className="store-page-content">
          {activeTab === "home" ? (
            <div className="pb-28">
              {/* Pill Search Bar */}
              <div className="px-4 pt-2">
                <div className="premium-search flex h-12 items-center gap-2 rounded-full border border-border bg-surface px-3.5 imported-shadow-3">
                  <Button
                    variant="store"
                    size="store"
                    type="button"
                    aria-label={onlyInStock ? "إلغاء فلتر المتوفر فقط" : "عرض المتوفر فقط"}
                    aria-pressed={onlyInStock}
                    onClick={() => {
                      setOnlyInStock((prev) => {
                        const next = !prev;
                        toast.info(
                          next ? "تم تفعيل عرض المنتجات المتوفرة فقط" : "تم عرض جميع المنتجات",
                        );
                        return next;
                      });
                    }}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                      onlyInStock
                        ? "bg-primary-soft text-primary"
                        : "text-foreground/75 hover:bg-surface-subtle"
                    }`}
                  >
                    <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={1.9} />
                  </Button>

                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث عن منتج أو رقم موديل..."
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
                      className="search-clear text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  ) : null}

                  <button type="button" aria-label="فتح البحث" onClick={() => searchInputRef.current?.focus()} className="store-control flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground">
                    <Search className="search-icon h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Hero Promotional Carousel */}
              {!isFiltering ? (
                <HeroCarousel activeIndex={activeSlide} onSelectSlide={setActiveSlide} />
              ) : null}

              {/* Horizontal Categories Strip */}
              <section aria-label="الأقسام" className="mt-4">
                <div className="flex items-center justify-between px-4 pb-2"><h2 className="text-base font-extrabold text-primary">الأقسام</h2><Link to="/categories" className="text-xs font-bold text-primary underline">عرض جميع الأقسام</Link></div>
                <div className="category-scroll no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1">
                  {CATEGORIES.filter((category) => category.id === "all" || (!category.parentId && category.showOnHome)).map((category) => {
                    const isActive = selectedCategory === category.id;
                    return (
                      <Button
                        variant="store"
                        size="store"
                        key={category.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setSelectedCategory(isActive ? "all" : category.id)}
                        className={`home-category-card flex h-[102px] w-[22.1%] shrink-0 flex-col items-center justify-between rounded-[20px] px-1.5 py-2.5 text-center ${
                          isActive
                            ? "category-active-card text-primary-foreground"
                            : "bg-surface-subtle text-foreground hover:bg-surface"
                        }`}
                      >
                        <div className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
                          {category.image ? (
                            <MotionImage
                              src={category.image}
                              alt={category.label}
                              className="absolute max-w-none object-contain"
                              style={{ width: `${Number(category.homeImageScale ?? category.imageScale ?? .8) * 100}%`, height: `${Number(category.homeImageScale ?? category.imageScale ?? .8) * 100}%`, left: `${Number(category.imageX ?? 50)}%`, top: `${Number(category.imageY ?? 50)}%`, transform: "translate(-50%, -50%)" }}
                              loading="lazy"
                            />
                          ) : (
                            <LayoutGrid
                              className={`h-8 w-8 ${isActive ? "fill-primary-foreground text-primary-foreground" : "text-primary"}`}
                              strokeWidth={2}
                            />
                          )}
                        </div>
                        <span className="line-clamp-2 text-[11px] leading-[1.2] font-bold">
                          {category.label}
                        </span>
                      </Button>
                    );
                  })}
                </div>
              </section>

              {/* Empty Search State */}
              {filteredProducts.length === 0 ? (
                <div className="mx-4 mt-6 rounded-[22px] bg-surface p-8 text-center">
                  <p className="text-sm font-bold text-foreground">{isFiltering ? "لا توجد منتجات مطابقة لبحثك" : "لا توجد منتجات منشورة حاليًا"}</p>
                  {isFiltering && <Button
                    variant="store"
                    size="store"
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("all");
                      setOnlyInStock(false);
                    }}
                    className="mt-3 rounded-full bg-primary-soft px-4 py-1.5 text-xs font-bold text-primary-soft-foreground"
                  >
                    عرض جميع المنتجات
                  </Button>}
                </div>
              ) : null}

              {/* Section 1: منتجات جديدة */}
              {newProducts.length > 0 ? (
                <section aria-labelledby="heading-new-products" className="mt-5 px-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <NewProductsBadgeIcon />
                      <h2
                        id="heading-new-products"
                        className="text-[18px] font-black text-foreground"
                      >
                        منتجات جديدة
                      </h2>
                    </div>

                    <Button
                      variant="store"
                      size="store"
                      type="button"
                      onClick={() => setShowAllNew((prev) => !prev)}
                      className="view-all-button inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-[12px] font-bold text-primary-soft-foreground"
                    >
                      <span>{showAllNew ? "عرض الكل" : "عرض أقل"}</span>
                      <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
                    </Button>
                  </div>

                  <div
                    className="search-results grid grid-cols-2 gap-3"
                  >
                    {(showAllNew || isFiltering ? newProducts : newProducts.slice(0, 2)).map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        isFavorite={favorites.includes(product.id)}
                        onToggleFavorite={toggleFavorite}
                        onAddToCart={addToCart}
                        onOpenOptions={setOptionsProduct}
                      />
                    ))}
                  </div>
                </section>
              ) : null}

              {/* Section 2: منتجات مميزة */}
              {featuredProducts.length > 0 ? (
                <section aria-labelledby="heading-featured-products" className="mt-6 px-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FeaturedDiamondIcon />
                      <h2
                        id="heading-featured-products"
                        className="text-[18px] font-black text-foreground"
                      >
                        منتجات مميزة
                      </h2>
                    </div>

                    <Button
                      variant="store"
                      size="store"
                      type="button"
                      onClick={() => setShowAllFeatured((prev) => !prev)}
                      className="view-all-button inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-[12px] font-bold text-primary-soft-foreground"
                    >
                      <span>{showAllFeatured ? "عرض الكل" : "عرض أقل"}</span>
                      <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
                    </Button>
                  </div>

                  <div
                    className="search-results grid grid-cols-2 gap-3"
                  >
                    {(showAllFeatured || isFiltering ? featuredProducts : featuredProducts.slice(0, 2)).map(
                      (product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          isFavorite={favorites.includes(product.id)}
                          onToggleFavorite={toggleFavorite}
                          onAddToCart={addToCart}
                          onOpenOptions={setOptionsProduct}
                        />
                      ),
                    )}
                  </div>
                </section>
              ) : null}
            </div>
          ) : null}

          {activeTab === "cart" ? (
            <CartView
              cart={cart}
              onUpdateQty={updateCartQty}
              onRemove={removeCartItem}
              onCheckout={handleCheckout}
              onGoShopping={() => void navigate({ to: "/", search: { tab: undefined } })}
            />
          ) : null}

          {activeTab === "orders" ? <OrdersView orders={orders} selectedId={order} unread={hasUnreadNotif} onBell={() => { markNotifRead(); setNotifOpen(true); }} /> : null}

          {activeTab === "account" ? <AccountView /> : null}
        </main>

        {/* Floating Bottom Navigation Bar */}
        <BottomNav activeTab={activeTab} cartCount={cartCount} />
      </div>
    </div>
  );
}
