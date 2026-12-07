import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/mariadb/client";
import type { StoreBanner, StoreCategory } from "@/data/store-content";
import { toast } from "sonner";

function useContent(path: string) {
  const [categories, setCategories] = useState<StoreCategory[]>([]),
    [banners, setBanners] = useState<StoreBanner[]>([]);
  const [revision, refresh] = useState(0),
    [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      if (path === "/categories") {
        setMessage("جارٍ تحميل الأقسام…");
        const { data, error } = await supabase.from("categories").select("*").order("sort_order");
        if (!active) return;
        if (error) {
          setMessage("تعذر تحميل الأقسام");
          return;
        }
        setCategories(
          data.map((r) => ({
            id: r.id,
            name: r.name,
            englishName: r.english_name,
            parentId: r.parent_id ?? "",
            order: r.sort_order,
            image: r.image_url,
            banner: String((r as Record<string, unknown>)["banner_url"] ?? ""),
            cardColor: String((r as Record<string, unknown>)["card_color"] ?? "#E8F8EC"),
            showOnHome: Boolean((r as Record<string, unknown>)["show_on_home"]),
            imageScale: Number((r as Record<string, unknown>)["image_scale"] ?? .8),
            homeImageScale: Number((r as Record<string, unknown>)["home_image_scale"] ?? (r as Record<string, unknown>)["image_scale"] ?? .8),
            imageX: Number((r as Record<string, unknown>)["image_x"] ?? 50),
            imageY: Number((r as Record<string, unknown>)["image_y"] ?? 50),
            productCount: Number((r as Record<string, unknown>)["product_count"] ?? 0),
            icon: r.icon,
            visible: r.visible,
            featured: r.featured,
            description: r.description,
          })),
        );
      } else if (path === "/banners") {
        setMessage("جارٍ تحميل البنرات…");
        const { data, error } = await supabase.from("banners").select("*").order("sort_order");
        if (!active) return;
        if (error) {
          setMessage("تعذر تحميل البنرات");
          return;
        }
        setBanners(
          data.map((r) => ({
            id: r.id,
            title: r.title,
            subtitle: r.subtitle,
            buttonText: r.button_text,
            link: r.link,
            position: r.position,
            size: r.size,
            order: r.sort_order,
            active: r.active,
            home: r.home,
            start: r.start_date ?? "",
            end: r.end_date ?? "",
            image: r.image_url,
            style: r.style,
          })),
        );
      }
      setMessage("");
    }
    void load().catch(() => {
      if (active) setMessage("تعذر الاتصال");
    });
    return () => {
      active = false;
    };
  }, [path, revision]);
  async function confirmed(response: PromiseLike<{ error: unknown; data: unknown }>) {
    try {
      const { data, error } = await response;
      if (error || !data) throw Error();
      refresh((v) => v + 1);
      return true;
    } catch {
      toast.error("لم تُحفظ العملية. تحقق من الصلاحيات والحقول والسجلات المرتبطة.");
      return false;
    }
  }
  const saveCategory = (r: StoreCategory) =>
    confirmed(
      supabase
        .from("categories")
        .upsert({
          id: r.id,
          name: r.name.trim(),
          english_name: r.englishName,
          parent_id: r.parentId || null,
          sort_order: r.order,
          image_url: r.image,
          banner_url: r.banner,
          card_color: r.cardColor,
          show_on_home: r.showOnHome,
          image_scale: r.imageScale,
          home_image_scale: r.homeImageScale,
          image_x: r.imageX,
          image_y: r.imageY,
          icon: r.icon,
          visible: r.visible,
          featured: r.featured,
          description: r.description,
        } as never)
        .select("id")
        .single(),
    );
  const saveBanner = (r: StoreBanner) =>
    confirmed(
      supabase
        .from("banners")
        .upsert({
          id: r.id,
          title: r.title.trim(),
          subtitle: r.subtitle,
          button_text: r.buttonText,
          link: r.link,
          position: r.position,
          size: r.size,
          sort_order: r.order,
          active: r.active,
          home: r.home,
          start_date: r.start || null,
          end_date: r.end || null,
          image_url: r.image,
          style: r.style,
        })
        .select("id")
        .single(),
    );
  const removeCategory = (id: string) =>
    confirmed(supabase.from("categories").delete().eq("id", id).select("id").single());
  const removeBanner = (id: string) =>
    confirmed(supabase.from("banners").delete().eq("id", id).select("id").single());
  return {
    categories,
    banners,
    saveCategory,
    saveBanner,
    removeCategory,
    removeBanner,
    message,
    reload: () => refresh((n) => n + 1),
  };
}
const Context = createContext<ReturnType<typeof useContent> | null>(null);
export function StoreContentProvider({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const content = useContent(path);
  return <Context.Provider value={content}>{children}</Context.Provider>;
}
export function useStoreContent() {
  const content = useContext(Context);
  if (!content) throw Error("Missing content provider");
  return content;
}
