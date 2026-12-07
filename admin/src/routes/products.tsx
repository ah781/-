import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  Ban,
  Box,
  CheckCircle2,
  CircleCheck,
  Coins,
  Filter,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminPage, PageBanner, pageMeta } from "@/components/products/AdminPage";
import { useProducts } from "@/components/products/ProductProvider";
import { CATEGORIES, filterProducts, productStatus, type Product } from "@/data/products-data";
import cover from "@/assets/suntree-breakers.webp";
export const Route = createFileRoute("/products")({
  head: () => pageMeta("المنتجات", "إدارة منتجات متجر سنتري والأسعار والمخزون والفئات."),
  component: ProductsPage,
});
function ProductsPage() {
  const { products, categories, toggle, remove } = useProducts();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("default");
  const [deleting, setDeleting] = useState<Product | null>(null);
  const filtered = filterProducts(products, query, category, status).sort((a, b) =>
    sort === "price-up"
      ? a.price - b.price
      : sort === "price-down"
        ? b.price - a.price
        : sort === "name"
          ? a.name.localeCompare(b.name, "ar")
          : 0,
  );
  const icons = [Layers, Coins, Box, Settings];
  return (
    <AdminPage>
      <PageBanner title="المنتجات" subtitle="إدارة منتجات المتجر" image={cover} />
      <div className="product-search">
        <Search />
        <input
          aria-label="البحث عن منتج"
          placeholder="ابحث عن منتج..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="product-toolbar">
        <label>
          <Layers />
          <select
            aria-label="جميع الفئات"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">جميع الفئات</option>
            {categories.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <Filter />
          <select
            aria-label="تصفية المنتجات"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">تصفية</option>
            <option value="available">متاح</option>
            <option value="low">مخزون منخفض</option>
            <option value="inactive">غير نشط</option>
          </select>
        </label>
        <label>
          <ArrowDownUp />
          <select
            aria-label="ترتيب المنتجات"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="default">ترتيب</option>
            <option value="price-up">السعر: الأقل</option>
            <option value="price-down">السعر: الأعلى</option>
            <option value="name">الاسم</option>
          </select>
        </label>
      </div>
      <div className="category-tabs" role="tablist" aria-label="فئات المنتجات">
        {categories.map(({ id: c, name }, i) => {
          const Icon = icons[i % icons.length] ?? Box;
          return (
            <Button
              key={c}
              variant={category === c ? "secondary" : "outline"}
              role="tab"
              aria-selected={category === c}
              onClick={() => setCategory(category === c ? "all" : c)}
            >
              <Icon />
              {name}
            </Button>
          );
        })}
      </div>
      <div className="product-stats">
        <article>
          <Box />
          <div>
            <h2>إجمالي المنتجات</h2>
            <strong>{products.length.toLocaleString("en-US")}</strong>
          </div>
        </article>
        <article>
          <CircleCheck />
          <div>
            <h2>المنتجات النشطة</h2>
            <strong>{products.filter((p) => p.active).length.toLocaleString("en-US")}</strong>
          </div>
        </article>
        <article className="low-stock">
          <AlertTriangle />
          <div>
            <h2>منخفضة المخزون</h2>
            <strong>{products.filter((p) => productStatus(p) === "low").length}</strong>
          </div>
        </article>
      </div>
      <div className="product-list">
        {filtered.map((p) => {
          const state = productStatus(p);
          const Icon = state === "inactive" ? Ban : state === "low" ? AlertTriangle : CheckCircle2;
          return (
            <article className="product-row" key={p.id}>
              <div className="product-identity">
                <img src={p.images[0]} alt={p.name} />
                <div>
                  <h2>{p.name}</h2>
                  <span>
                    <Layers />
                    {categories.find((c) => c.id === p.category)?.name || "بدون قسم"}
                  </span>
                </div>
              </div>
              <div className="product-meta">
                <span className={`product-status ${state}`}>
                  <Icon />
                  {state === "available" ? "متاح" : state === "low" ? "منخفض" : "غير نشط"}
                </span>
                <p>
                  المخزون: <b>{p.stock}</b> {p.category === "الأسلاك" ? "لفة" : "قطعة"}
                </p>
                <strong>
                  {p.price.toFixed(2)} <small>ريال</small>
                </strong>
              </div>
              <div className="product-actions">
                <Switch
                  checked={p.active}
                  aria-label={`تفعيل ${p.name}`}
                  onCheckedChange={() => toggle(p.id)}
                />
                <Button
                  variant="outline"
                  size="icon"
                  title="تعديل المنتج"
                  aria-label={`تعديل ${p.name}`}
                  onClick={() => void navigate({ to: "/products/new", search: { id: p.id } })}
                >
                  <Pencil />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" aria-label={`خيارات ${p.name}`}>
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem
                      onSelect={() => void navigate({ to: "/products/new", search: { id: p.id } })}
                    >
                      تعديل المنتج
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDeleting(p)}>
                      <Trash2 />
                      أرشفة المنتج
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && (
          <div className="empty-products">
            <Box />
            <h2>لا توجد منتجات مطابقة</h2>
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setCategory("all");
                setStatus("all");
              }}
            >
              مسح التصفية
            </Button>
          </div>
        )}
      </div>
      <Button asChild className="add-product-float">
        <Link to="/products/new" search={{}}>
          <Plus />
          <span>
            إضافة
            <br />
            منتج
          </span>
        </Link>
      </Button>
      <Dialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>أرشفة المنتج</DialogTitle>
          </DialogHeader>
          <p>هل تريد أرشفة {deleting?.name}؟</p>
          <div className="flex gap-2">
            <Button
              variant="destructive"
              onClick={() => {
                if (deleting) remove(deleting.id);
                setDeleting(null);
              }}
            >
              أرشفة
            </Button>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              إلغاء
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}
