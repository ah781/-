import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bell, Package, Search, ShoppingBag, Sparkles } from "lucide-react";
import { useCatalog } from "@/context/catalog";
import { useStore } from "@/context/store";
import { BottomNav } from "@/components/suntree/BottomNav";
import { normalizeSearch } from "@/lib/search";

export const Route = createFileRoute("/categories")({
  head: () => ({ meta: [{ title: "الأقسام | سنتري SUNTREE" }, { name: "description", content: "تصفح أقسام منتجات سنتري." }] }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const { categories } = useCatalog();
  const { cartCount, setNotifOpen } = useStore();
  const [query, setQuery] = useState("");
  const matches = (name: string) => normalizeSearch(name).includes(normalizeSearch(query));
  const roots = categories.filter((category) => !category.parentId);
  const visible = roots.flatMap((parent) => {
    const children = categories.filter((item) => item.parentId === parent.id && (matches(item.label) || matches(parent.label)));
    return matches(parent.label) || children.length ? [parent, ...children] : [];
  });

  return (
    <div dir="rtl" className="min-h-screen bg-surface-canvas text-foreground">
      <main className="categories-ambient-bg mx-auto min-h-screen max-w-[430px] px-4 pb-32 pt-4 sm:imported-shadow-1">
        <header className="mb-5 grid grid-cols-[44px_1fr_44px] items-center">
          <Link to="/" search={{ tab: undefined }} aria-label="العودة للرئيسية" className="store-control flex size-11 items-center justify-center rounded-full text-primary"><ArrowRight className="size-5" /></Link>
          <h1 className="text-center text-xl font-extrabold text-primary-deep">الأقسام</h1>
          <button type="button" onClick={() => setNotifOpen(true)} aria-label="الإشعارات" className="store-control flex size-11 items-center justify-center rounded-full text-primary"><Bell className="size-5" /></button>
        </header>

        <div className="mb-4 grid grid-cols-2 gap-2">
          <Link to="/category/$categoryId" params={{ categoryId: "new" }} search={{ q: undefined }} className="store-control cta-new-pill flex min-h-12 items-center justify-center gap-2 rounded-2xl px-2 text-center text-sm font-extrabold text-primary-foreground"><Sparkles className="size-5 shrink-0" aria-hidden="true" />المضافة حديثاً</Link>
          <Link to="/category/$categoryId" params={{ categoryId: "all" }} search={{ q: undefined }} className="store-control categories-all-button flex min-h-12 items-center justify-center gap-2 rounded-2xl px-2 text-center text-sm font-extrabold text-primary-foreground"><ShoppingBag className="size-5 shrink-0" aria-hidden="true" />جميع المنتجات</Link>
        </div>

        <label className="mb-4 flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-5 text-primary" aria-hidden="true" />
          <span className="sr-only">البحث في الأقسام</span>
          <input className="min-w-0 flex-1 bg-transparent text-sm outline-none" type="search" placeholder="ابحث عن قسم" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>

        <section aria-label="قائمة الأقسام" className="grid grid-cols-2 gap-3">
          {visible.map((category) => (
            <Link key={category.id} to="/category/$categoryId" params={{ categoryId: category.id }} search={{ q: undefined }} className="category-hover-card store-control flex min-h-[126px] min-w-0 items-center gap-1 overflow-hidden rounded-[20px] bg-primary-soft p-3 text-primary-deep transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <div className="relative h-24 w-[48%] shrink-0 overflow-hidden" aria-hidden="true">
                {category.image ? <img src={category.image} alt="" loading="lazy" className="absolute max-w-none object-contain" style={{ width: `${Number(category.imageScale ?? .8) * 100}%`, height: `${Number(category.imageScale ?? .8) * 100}%`, left: `${Number(category.imageX ?? 50)}%`, top: `${Number(category.imageY ?? 50)}%`, transform: "translate(-50%, -50%)" }} /> : <Package className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 text-primary" />}
              </div>
              <div className="min-w-0 flex-1 text-center">
                <strong className="block break-words text-sm font-extrabold leading-snug">{category.label}</strong>
                <span className="mt-1 block text-xs font-semibold text-primary-soft-foreground">{category.parentId ? roots.find((parent) => parent.id === category.parentId)?.label : "قسم"}</span>
              </div>
            </Link>
          ))}
        </section>
        {!visible.length && <p className="rounded-xl bg-surface p-5 text-center text-sm">لا توجد أقسام مطابقة.</p>}
      </main>
      <BottomNav activeTab="categories" cartCount={cartCount} />
    </div>
  );
}
