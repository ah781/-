import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/mariadb/client";
import type {
  Product,
  CategoryItem,
  CategoryId,
  CategoryPageSlug,
  HeroSlide,
} from "@/data/catalog";
type RawCategory = {
  id: string;
  label: string;
  image: string;
  parentId: string;
  sortOrder: number;
  imageScale: number;
  imageX: number;
  imageY: number;
  banner: string;
};
type Catalog = {
  currency: string;
  products: Product[];
  categories: RawCategory[];
  banners: HeroSlide[];
  banks: {
    id: string;
    name: string;
    holder: string;
    number: string;
    currency: string;
    logo: string;
  }[];
  acceptOrders: boolean;
};
const Context = createContext<Catalog | null>(null);
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null),
    [error, setError] = useState(false),
    [revision, retry] = useState(0);
  useEffect(() => {
    let active = true;
    setError(false);
    async function load() {
      const { data, error } = await supabase.rpc("store_catalog" as never);
      if (error || !data) throw Error("catalog unavailable");
      if (active) setCatalog(data as unknown as Catalog);
    }
    const refresh = () => { if (document.visibilityState === "visible") void load().catch(() => { if (active) setError(true); }); };
    void load().catch(() => { if (active) setError(true); });
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [revision]);
  if (!catalog)
    return (
      <main dir="rtl" className="p-8 text-center">
        {error ? "تعذر تحميل المتجر. حاول مجدداً." : "جارٍ تحميل المتجر…"}
        {error && <button onClick={() => retry((n) => n + 1)}>إعادة المحاولة</button>}
      </main>
    );
  return <Context.Provider value={catalog}>{children}</Context.Provider>;
}
export function useCatalog() {
  const c = useContext(Context);
  if (!c) throw Error("Catalog provider missing");
  const categoriesWithMeta: CategoryItem[] = c.categories.map((cat) => ({
    id: cat.id as CategoryId,
    label: cat.label,
    image: cat.image,
    parentId: cat.parentId || null,
    showOnHome: true,
    sort_order: cat.sortOrder,
    imageScale: 0.8,
    homeImageScale: 0.8,
    imageX: 50,
    imageY: 50,
  }));
  return {
    ...c,
    PRODUCTS: c.products,
    ALL_CATALOG_PRODUCTS: c.products,
    CATEGORIES: [{ id: "all" as CategoryId, label: "الكل", image: "" }, ...categoriesWithMeta],
    HERO_SLIDES: c.banners,
    CATEGORY_SHOWCASE_CARDS: c.categories.map((r) => ({
      slug: r.id as CategoryPageSlug,
      title: r.label,
      pageTitle: r.label,
      wide: false,
      image: r.image ?? "",
      parentId: r.parentId || null,
      productCount: 0,
      cardColor: "",
      imageScale: 0.8,
      imageX: 50,
      imageY: 50,
    })),
    CATEGORY_PAGE_TITLES: Object.fromEntries(c.categories.map((r) => [r.id, r.label])),
    getProductById: (id: string) => c.products.find((p) => p.id === id),
    getRelatedProducts: (p: Product) =>
      c.products.filter((r) => r.id !== p.id && r.category === p.category).slice(0, 4),
    getProductsForCategorySlug: (slug: string) =>
      slug === "all"
        ? c.products
        : slug === "new"
          ? c.products.filter((p) => p.section === "new")
          : c.products.filter((p) => p.category === slug || c.categories.some((category) => category.parentId === slug && category.id === p.category)),
  };
}
