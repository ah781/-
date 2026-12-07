import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/mariadb/client";
import type { Database } from "@/integrations/supabase/types";
import type { Product } from "@/data/products-data";
type Row = Database["public"]["Tables"]["products"]["Row"];
function mapRow(r: Row): Product {
  return {
    id: r.id,
    name: r.name,
    sku: r.sku,
    category: r.category_id ?? "",
    subcategory: r.subcategory,
    brand: r.brand,
    model: r.model,
    price: r.price,
    originalPrice: r.original_price,
    cost: r.cost_price,
    stock: r.stock,
    trackInventory: Boolean((r as typeof r & { track_inventory: boolean }).track_inventory),
    minStock: r.min_stock,
    active: r.active,
    images: r.images,
    description: r.description,
    specs: Array.isArray(r.specs)
      ? r.specs.flatMap((s) =>
          s &&
          typeof s === "object" &&
          !Array.isArray(s) &&
          typeof s["name"] === "string" &&
          typeof s["value"] === "string"
            ? [{ name: s["name"], value: s["value"] }]
            : [],
        )
      : [],
    warranty: r.warranty,
    warrantyDetails: r.warranty_details,
    featured: r.featured,
    isNew: r.is_new,
    special: r.special,
    seoTitle: r.seo_title,
    seoDescription: r.seo_description,
  };
}
function useCatalog(enabled: boolean) {
  const [products, setProducts] = useState<Product[]>([]),
    [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [status, setStatus] = useState("loading"),
    [revision, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    if (!enabled) {
      setStatus("loading");
      return;
    }
    setStatus("loading");
    async function read() {
      const cats = await supabase.from("categories").select("id,name").order("name");
      if (cats.error) throw cats.error;
      const collected: Product[] = [];
      for (let page = 0; active; page++) {
        const { data, error } = await supabase.rpc(
          "admin_catalog" as never,
          { page_in: page } as never,
        );
        if (error || !Array.isArray(data)) throw Error();
        collected.push(...(data as Row[]).map(mapRow));
        if ((data as Row[]).length < 50) break;
      }
      if (active) {
        setProducts(collected);
        setCategories(cats.data ?? []);
        setStatus("ready");
      }
    }
    void read().catch(() => {
      if (active) setStatus("error");
    });
    return () => {
      active = false;
    };
  }, [enabled, revision]);
  async function save(p: Product, requestId?: string) {
    const fields = {
      name: p.name.trim(),
      sku: p.sku.trim(),
      category_id: p.category || null,
      subcategory: p.subcategory,
      brand: p.brand,
      model: p.model,
      price: p.price,
      original_price: p.originalPrice,
      cost_price: p.cost ?? 0,
      min_stock: p.minStock,
      track_inventory: p.trackInventory,
      active: p.active,
      images: p.images,
      description: p.description,
      specs: p.specs,
      warranty: p.warranty,
      warranty_details: p.warrantyDetails,
      featured: p.featured,
      is_new: p.isNew,
      special: p.special,
      seo_title: p.seoTitle,
      seo_description: p.seoDescription,
    };
    const q = p.id
      ? supabase.from("products").update(fields as Database["public"]["Tables"]["products"]["Update"]).eq("id", p.id)
      : supabase.from("products").insert({ ...fields, initial_stock: p.trackInventory ? p.stock : 0, request_id: requestId } as Database["public"]["Tables"]["products"]["Insert"]);
    const { data, error } = await q.select("id").single();
    if (error || !data) {
      toast.error("تعذر الحفظ. تحقق من كود المنتج والصلاحيات والحقول.");
      return false;
    }
    refresh((n) => n + 1);
    return true;
  }
  async function activate(id: string, value: boolean) {
    const { data, error } = await supabase
      .from("products")
      .update({ active: value })
      .eq("id", id)
      .select("id")
      .single();
    if (error || !data) {
      toast.error("تعذر تغيير حالة المنتج");
      return;
    }
    setProducts((list) => list.map((p) => (p.id === id ? { ...p, active: value } : p)));
  }
  return {
    products,
    categories,
    status,
    save,
    reload: () => refresh((n) => n + 1),
    remove: (id: string) => activate(id, false),
    toggle: (id: string) => activate(id, !products.find((p) => p.id === id)?.active),
  };
}
const Context = createContext<ReturnType<typeof useCatalog> | null>(null);
export function ProductProvider({ children }: { children: ReactNode }) {
  const enabled = useRouterState({ select: (s) => s.location.pathname.startsWith("/products") });
  const state = useCatalog(enabled);
  return (
    <Context.Provider value={state}>
      {enabled && state.status !== "ready" ? (
        <main className="mx-auto max-w-lg p-6" role="status">
          {state.status === "loading"
            ? "جارٍ تحميل المنتجات…"
            : "تعذر قراءة المنتجات. تحقق من صلاحية المنتجات وتحديث قاعدة البيانات."}{" "}
          <button onClick={state.reload}>تحديث</button> · <a href="/admin/more">أقسام الإدارة</a>
        </main>
      ) : (
        children
      )}
    </Context.Provider>
  );
}
export function useProducts() {
  const value = useContext(Context);
  if (!value) throw Error("Missing product provider");
  return value;
}
