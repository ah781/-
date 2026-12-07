import { supabase } from "@/integrations/mariadb/client";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  ArrowUp,
  Box,
  Cable,
  Check,
  FileText,
  Folder,
  Layers,
  Minus,
  EllipsisVertical,
  Network,
  Pencil,
  Plug,
  Plus,
  Refrigerator,
  Settings2,
  Star,
  Trash2,
  Wrench,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminPage, pageMeta } from "@/components/products/AdminPage";
import { ContentField, ContentImage, ContentToggle } from "@/components/store/EditorControls";
import { useStoreContent } from "@/components/store/StoreContentProvider";
import { newCategory, type StoreCategory } from "@/data/store-content";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
export const Route = createFileRoute("/categories")({
  head: () =>
    pageMeta("إدارة الأقسام", "إضافة وتعديل أقسام متجر سنتري وصورها وأيقوناتها وترتيبها."),
  component: CategoriesPage,
});
const ICONS = [
  { key: "layers", icon: Layers, label: "طبقات" },
  { key: "tools", icon: Wrench, label: "أدوات" },
  { key: "box", icon: Refrigerator, label: "صندوق" },
  { key: "breaker", icon: Settings2, label: "قاطع" },
  { key: "cable", icon: Cable, label: "أسلاك" },
  { key: "plug", icon: Plug, label: "قابس" },
  { key: "zap", icon: Zap, label: "كهرباء" },
];
function CategoriesPage() {
  const navigate = useNavigate();
  const { categories, saveCategory, removeCategory, message, reload } = useStoreContent();
  const [category, setCategory] = useState(newCategory);
  const [tab, setTab] = useState("all");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [visibility, setVisibility] = useState("all");
  const [selected, setSelected] = useState<StoreCategory | null>(null);
  const update = <K extends keyof StoreCategory>(key: K, value: StoreCategory[K]) =>
    setCategory((row) => ({ ...row, [key]: value }));
  const ordered = [...categories].sort((a, b) => a.order - b.order);
  const parents = categories.filter((row) => !row.parentId && row.id !== category.id);
  const move = async (id: string, direction: number) => {
    const { error } = await supabase.rpc(
      "admin_move_category" as never,
      { category_in: id, direction_in: direction } as never,
    );
    if (error) toast.error("تعذر تغيير ترتيب القسم");
    else reload();
  };
  return (
    <AdminPage active="home">
      <header className="content-heading">
        <Button
          variant="ghost"
          size="icon"
          aria-label="العودة للرئيسية"
          onClick={() => void navigate({ to: "/" })}
        >
          <ArrowRight />
        </Button>
        <h1>إدارة الأقسام</h1>
      </header>
      {message && (
        <p role="status">
          {message} <button onClick={reload}>تحديث</button>
        </p>
      )}
      <div
        className="content-tabs category-management-tabs"
        role="tablist"
        aria-label="إدارة الأقسام"
      >
        {[
          { key: "add", label: "إضافة قسم", icon: Plus },
          { key: "all", label: "الأقسام", icon: Folder },
          { key: "children", label: "الأقسام الفرعية", icon: Network },
          { key: "order", label: "ترتيب الأقسام", icon: ArrowDown },
        ].map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            variant={tab === key ? "default" : "ghost"}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
          >
            <Icon />
            {label}
          </Button>
        ))}
      </div>
      {tab === "add" ? (
        <form
          className="content-form category-editor-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (saving) return;
            if (!category.image) {
              setError("يرجى رفع صورة القسم");
              return;
            }
            setSaving(true);
            try {
              if (!(await saveCategory({ ...category, id: category.id || crypto.randomUUID() }))) return;
              toast.success("تم حفظ القسم");
              setCategory(newCategory());
              setError("");
              setTab("all");
            } finally { setSaving(false); }
          }}
        >
          <section className="content-section">
            <h2>
              <Box />
              {category.id ? "تعديل القسم" : "إضافة قسم جديد"}
            </h2>
            <div className="editor-fields">
              <ContentField label="اسم القسم" required>
                <input
                  required
                  placeholder="مثال: قواطع MCCB"
                  value={category.name}
                  onChange={(e) => update("name", e.target.value)}
                />
              </ContentField>
              <ContentField label="الاسم بالإنجليزي (اختياري)">
                <input
                  dir="ltr"
                  placeholder="MCB Breakers"
                  value={category.englishName}
                  onChange={(e) => update("englishName", e.target.value)}
                />
              </ContentField>
              <ContentField label="القسم الأب">
                <select
                  value={category.parentId}
                  onChange={(e) => update("parentId", e.target.value)}
                >
                  <option value="">قسم رئيسي (بدون أب)</option>
                  {parents.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </select>
              </ContentField>
              <ContentField label="ترتيب الظهور">
                <div className="content-stepper">
                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    aria-label="زيادة الترتيب"
                    onClick={() => update("order", category.order + 1)}
                  >
                    <Plus />
                  </Button>
                  <input
                    required
                    type="number"
                    min="1"
                    value={category.order}
                    onChange={(e) => update("order", Number(e.target.value))}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    aria-label="تقليل الترتيب"
                    disabled={category.order <= 1}
                    onClick={() => update("order", category.order - 1)}
                  >
                    <Minus />
                  </Button>
                </div>
              </ContentField>
            </div>
          </section>
          <section className="content-section">
            <h2>
              صورة القسم <em>*</em>
            </h2>
            <ContentImage
              label="رفع صورة القسم"
              hint="المقاس المفضل: 800 × 800 بكسل"
              image={category.image}
              onChange={(v) => update("image", v)}
              onError={setError}
            />
            <h2 className="mt-5">بنر القسم (اختياري)</h2>
            <ContentImage label="رفع بنر القسم" hint="المقاس المفضل: 800 × 400 بكسل" image={category.banner} onChange={(v) => update("banner", v)} onError={setError} aspect={2} />
            <div className="category-image-controls">
              <ContentField label={`حجم الصورة في صفحة الأقسام: ${Math.round(category.imageScale * 100)}٪`}><input type="range" min="20" max="300" value={Math.round(category.imageScale * 100)} onChange={(e) => update("imageScale", Number(e.target.value) / 100)} /></ContentField>
              <ContentField label={`حجم الصورة في الرئيسية: ${Math.round(category.homeImageScale * 100)}٪`}><input type="range" min="20" max="300" value={Math.round(category.homeImageScale * 100)} onChange={(e) => update("homeImageScale", Number(e.target.value) / 100)} /></ContentField>
              <ContentField label="الموضع الأفقي"><input type="range" min="0" max="100" value={category.imageX} onChange={(e) => update("imageX", Number(e.target.value))} /></ContentField>
              <ContentField label="الموضع الرأسي"><input type="range" min="0" max="100" value={category.imageY} onChange={(e) => update("imageY", Number(e.target.value))} /></ContentField>
              <button type="button" onClick={() => { update("imageScale", .8); update("imageX", 50); update("imageY", 50); }}>إعادة ضبط الصورة</button>
              <ContentField label="لون خلفية البطاقة"><input type="color" value={category.cardColor} onChange={(e) => update("cardColor", e.target.value)} /></ContentField>
              <div className="category-live-preview" style={{backgroundColor:category.cardColor}}><div className="category-preview-window"><img src={category.image} alt="" style={{width:`${category.imageScale * 100}%`,height:`${category.imageScale * 100}%`,left:`${category.imageX}%`,top:`${category.imageY}%`}} /></div><strong>{category.name || "معاينة القسم"}</strong></div>
              <div><p className="text-sm font-semibold">معاينة الصورة في الرئيسية</p><div className="category-live-preview" style={{backgroundColor:category.cardColor}}><div className="category-preview-window"><img src={category.image} alt="" style={{width:`${category.homeImageScale * 100}%`,height:`${category.homeImageScale * 100}%`,left:`${category.imageX}%`,top:`${category.imageY}%`}} /></div><strong>{category.name || "معاينة القسم"}</strong></div></div>
            </div>
            <h2 className="mt-5">أيقونة القسم (اختياري)</h2>
            <div className="category-icons">
              {ICONS.map(({ key, icon: Icon, label }) => (
                <Button
                  type="button"
                  key={key}
                  variant={category.icon === key ? "secondary" : "outline"}
                  size="icon"
                  title={label}
                  aria-label={label}
                  aria-pressed={category.icon === key}
                  onClick={() => update("icon", key)}
                >
                  <Icon />
                </Button>
              ))}
            </div>
          </section>
          <section className="content-section">
            <ContentToggle
              label="إظهار القسم في المتجر"
              checked={category.visible}
              onChange={(v) => update("visible", v)}
            />
            <ContentToggle label="إظهار القسم في الرئيسية" checked={category.showOnHome} onChange={(v) => update("showOnHome", v)} />
            <ContentToggle
              label="قسم مميز"
              checked={category.featured}
              onChange={(v) => update("featured", v)}
            />
            <div className="mt-3">
              <ContentField label="وصف القسم (اختياري)">
                <textarea
                  maxLength={300}
                  placeholder="وصف مختصر عن القسم يظهر في صفحة الأقسام..."
                  value={category.description}
                  onChange={(e) => update("description", e.target.value)}
                />
                <span dir="ltr" className="text-muted-foreground">
                  {category.description.length} / 300
                </span>
              </ContentField>
            </div>
          </section>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="content-save">
            <Button type="submit" disabled={saving}>
              <Check />
              {saving ? "جارٍ الحفظ…" : "حفظ القسم"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="text-destructive border-destructive"
              onClick={() => void navigate({ to: "/" })}
            >
              <Trash2 />
              إلغاء
            </Button>
          </div>
        </form>
      ) : (
        <section className="content-saved category-list">
          <h2>
            {tab === "order" ? "ترتيب الأقسام" : tab === "children" ? "الأقسام الفرعية" : "الأقسام"}
          </h2>
          <div className="category-list-filters"><label><span className="sr-only">البحث في الأقسام</span><input type="search" placeholder="ابحث عن قسم" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label><span className="sr-only">حالة الظهور</span><select value={visibility} onChange={(event) => setVisibility(event.target.value)}><option value="all">كل الحالات</option><option value="visible">ظاهر</option><option value="hidden">مخفي</option></select></label></div>
          {ordered
            .filter((row) => (tab !== "children" || row.parentId) && row.name.includes(query.trim()) && (visibility === "all" || (visibility === "visible" ? row.visible : !row.visible)))
            .map((row, index) => (
              <article className="content-row" key={row.id}>
                <img src={row.image} alt={row.name} />
                <div>
                  <strong>
                    {row.name} {row.featured && <Star className="inline size-3 text-primary" />}
                  </strong>
                  <p>
                    {categories.find((parent) => parent.id === row.parentId)?.name || "قسم رئيسي"} ·{" "}
                    {row.visible ? "ظاهر" : "مخفي"} · {row.productCount} منتج
                  </p>
                </div>
                {tab === "order" ? (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`رفع ${row.name}`}
                      disabled={index === 0}
                      onClick={() => move(row.id, -1)}
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`خفض ${row.name}`}
                      disabled={index === ordered.length - 1}
                      onClick={() => move(row.id, 1)}
                    >
                      <ArrowDown />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`تعديل ${row.name}`}
                      onClick={() => {
                        setCategory(row);
                        setTab("add");
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={`خيارات ${row.name}`} onClick={() => setSelected(row)}><EllipsisVertical /></Button>
                  </>
                )}
              </article>
            ))}
          {!ordered.some((row) => tab !== "children" || row.parentId) && (
            <div className="content-empty">
              <Folder />
              <p>لا توجد أقسام {tab === "children" ? "فرعية" : "محفوظة"} بعد</p>
              <Button onClick={() => setTab("add")}>
                <Plus />
                إضافة قسم
              </Button>
            </div>
          )}
        </section>
      )}
      {tab !== "add" && <button type="button" className="category-add-fixed" onClick={() => { setCategory(newCategory()); setTab("add"); }}><Plus/> إضافة قسم</button>}
      <Sheet open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}><SheetContent side="bottom" dir="rtl" className="category-options-sheet" aria-describedby={undefined}><SheetTitle>خيارات {selected?.name}</SheetTitle>
        <button onClick={() => { if (selected) { setCategory(selected); setSelected(null); setTab("add"); } }}><Pencil/> تعديل القسم</button>
        <button onClick={() => { if (selected) { void move(selected.id,-1); setSelected(null); } }}><ArrowUp/> تقديم القسم</button>
        <button onClick={() => { if (selected) { void move(selected.id,1); setSelected(null); } }}><ArrowDown/> تأخير القسم</button>
        <button className="text-destructive" onClick={() => { if (selected && window.confirm("حذف القسم؟")) { void removeCategory(selected.id); setSelected(null); } }}><Trash2/> حذف القسم</button>
      </SheetContent></Sheet>
    </AdminPage>
  );
}
