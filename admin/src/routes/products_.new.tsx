import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState, type ReactNode } from "react";
import {
  Bold,
  Box,
  Check,
  Coins,
  Eye,
  FileText,
  Image,
  Info,
  Italic,
  List,
  Plus,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { AdminPage, PageBanner, pageMeta } from "@/components/products/AdminPage";
import { useProducts } from "@/components/products/ProductProvider";
import {
  blankProduct,
  CATEGORIES,
  imageUploadError,
  type Product,
  type Category,
} from "@/data/products-data";
import cover from "@/assets/suntree-breakers.webp";
import { ImageEditor } from "@/components/store/ImageEditor";
export const Route = createFileRoute("/products_/new")({
  validateSearch: (search: Record<string, unknown>): { id?: string } =>
    typeof search["id"] === "string" ? { id: search["id"] } : {},
  head: () =>
    pageMeta("إضافة منتج", "إضافة وتعديل منتجات سنتري والصور والأسعار والمواصفات والضمان."),
  component: ProductEditor,
});
function Field({
  label,
  required = false,
  full = false,
  children,
}: {
  label: string;
  required?: boolean;
  full?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`editor-field ${full ? "full" : ""}`}>
      <span>
        {label} {required && <em>*</em>}
      </span>
      {children}
    </label>
  );
}
const TABS = [
  { id: "basic", label: "المعلومات الأساسية", icon: Info },
  { id: "pricing", label: "السعر والمخزون", icon: Coins },
  { id: "specs", label: "المواصفات", icon: Settings },
  { id: "photos", label: "الصور", icon: Image },
  { id: "warranty", label: "الضمان", icon: ShieldCheck },
  { id: "seo", label: "SEO", icon: Search },
];
function ProductEditor() {
  const { id } = Route.useSearch();
  const { products, categories, save } = useProducts();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product>(
    () => products.find((p) => p.id === id) ?? blankProduct(),
  );
  const [tab, setTab] = useState("basic");
  const [error, setError] = useState("");
  const [editingImage, setEditingImage] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const requestId = useRef(crypto.randomUUID());
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const update = <K extends keyof Product>(key: K, value: Product[K]) =>
    setProduct((p) => ({ ...p, [key]: value }));
  const upload = async (files: FileList | null) => {
    if (!files) return;
    const list = Array.from(files);
    const err = imageUploadError(list, product.images.length);
    if (err) {
      setError(err);
      return;
    }
    const urls = await Promise.all(
      list.map(
        (f) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              typeof reader.result === "string"
                ? resolve(reader.result)
                : reject(new Error("Image read failed"));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(f);
          }),
      ),
    );
    setProduct((p) => ({ ...p, images: [...p.images, ...urls] }));
    setError("");
  };
  const submit = async (publish: boolean) => {
    if (savingRef.current || !formRef.current?.reportValidity()) return;
    const existing = products.find((p) => p.sku === product.sku && p.id !== product.id);
    if (existing) {
      setError("كود المنتج مستخدم بالفعل");
      return;
    }
    if (id && !products.some((p) => p.id === id)) {
      setError("المنتج غير موجود");
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      if (!(await save({ ...product, active: publish }, requestId.current))) return;
      toast.success(publish ? "تم حفظ المنتج" : "تم حفظ المسودة");
      void navigate({ to: "/products" });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  const format = (kind: string) => {
    const el = descriptionRef.current;
    if (!el) return;
    const a = el.selectionStart,
      b = el.selectionEnd;
    const selected = product.description.slice(a, b);
    const text =
      kind === "list" ? `• ${selected}` : kind === "bold" ? `**${selected}**` : `_${selected}_`;
    update("description", product.description.slice(0, a) + text + product.description.slice(b));
    el.focus();
  };
  return (
    <AdminPage hideNav>
      <PageBanner
        title={id ? "تعديل المنتج" : "إضافة منتج جديد"}
        subtitle="إضافة منتج إلى متجر سنتري"
        image={cover}
      />
      <div className="editor-tabs" role="tablist" aria-label="بيانات المنتج">
        {TABS.map(({ id: key, label, icon: Icon }) => (
          <Button
            key={key}
            variant={tab === key ? "default" : "ghost"}
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              document.getElementById(key)?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <Icon />
            {label}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <form
        ref={formRef}
        onSubmit={(e) => {
          e.preventDefault();
          submit(true);
        }}
        className="editor-grid"
      >
        <section className="editor-panel" id="basic">
          <h2>
            <Box />
            معلومات المنتج الأساسية
          </h2>
          <div className="editor-fields">
            <Field label="اسم المنتج" required full>
              <input
                required
                value={product.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="قاطع MCCB سنتري 250A – 3P"
              />
            </Field>
            <Field label="كود المنتج (SKU)" required full>
              <input
                required
                dir="ltr"
                value={product.sku}
                onChange={(e) => update("sku", e.target.value)}
                placeholder="ST-MCCB-250-3P"
              />
            </Field>
            <Field label="القسم الرئيسي" required>
              <select
                value={product.category}
                onChange={(e) => update("category", e.target.value as Category)}
              >
                <option value="">بدون قسم</option>
                {categories.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="القسم الفرعي">
              <input
                value={product.subcategory}
                onChange={(e) => update("subcategory", e.target.value)}
              />
            </Field>
            <Field label="العلامة التجارية" required>
              <select value={product.brand} onChange={(e) => update("brand", e.target.value)}>
                <option>SUNTREE</option>
              </select>
            </Field>
            <Field label="الموديل">
              <input
                dir="ltr"
                value={product.model}
                onChange={(e) => update("model", e.target.value)}
                placeholder="ST250N"
              />
            </Field>
          </div>
        </section>
        <section className="editor-panel" id="photos">
          <h2>
            <Image />
            صور المنتج
          </h2>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              void upload(e.target.files).catch(() => setError("تعذر قراءة الصورة"));
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="ghost"
            className="image-upload"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void upload(e.dataTransfer.files).catch(() => setError("تعذر قراءة الصورة"));
            }}
          >
            <UploadCloud />
            <strong>رفع الصور هنا</strong>
            <span>JPG، PNG، WebP</span>
            <span>حتى 5 صور، الحد الأقصى للصورة 5MB</span>
          </Button>
          <div className="image-previews">
            {product.images.map((url, i) => (
              <div key={`${url.slice(-30)}-${i}`}>
                <button type="button" aria-label={`تحرير صورة المنتج ${i + 1}`} onClick={() => setEditingImage(i)}><img src={url} alt={`صورة المنتج ${i + 1}`} /></button>
                {i > 0 && (
                  <button
                    type="button"
                    className="rounded-lg bg-card px-2 py-1 text-xs"
                    onClick={() => {
                      const images = [...product.images];
                      const item = images.splice(i, 1)[0];
                      if (item) images.splice(i - 1, 0, item);
                      update("images", images);
                    }}
                  >
                    تقديم الصورة
                  </button>
                )}
                <Button
                  variant="secondary"
                  size="icon"
                  type="button"
                  aria-label={`إزالة الصورة ${i + 1}`}
                  onClick={() =>
                    update(
                      "images",
                      product.images.filter((_, j) => i !== j),
                    )
                  }
                >
                  <X />
                </Button>
              </div>
            ))}
          </div>
          {editingImage !== null && <ImageEditor src={product.images[editingImage] ?? ""} open onClose={() => setEditingImage(null)} onSave={(value) => { setProduct(p => ({...p, images: value ? p.images.map((image,index) => index === editingImage ? value : image) : p.images.filter((_,index) => index !== editingImage)})); }} />}
        </section>
        <section className="editor-panel" id="description">
          <h2>
            <FileText />
            وصف المنتج
          </h2>
          <div className="description-toolbar">
            <Button
              variant="ghost"
              type="button"
              size="icon"
              title="غامق"
              onClick={() => format("bold")}
            >
              <Bold />
            </Button>
            <Button
              variant="ghost"
              type="button"
              size="icon"
              title="مائل"
              onClick={() => format("italic")}
            >
              <Italic />
            </Button>
            <Button
              variant="ghost"
              type="button"
              size="icon"
              title="قائمة"
              onClick={() => format("list")}
            >
              <List />
            </Button>
          </div>
          <Field label="وصف المنتج" full>
            <textarea
              ref={descriptionRef}
              value={product.description}
              onChange={(e) => update("description", e.target.value)}
            />
          </Field>
          <p className="mt-2 text-xs text-muted-foreground">
            عدد الأحرف: {product.description.length}
          </p>
        </section>
        <section className="editor-panel" id="pricing">
          <h2>
            <Coins />
            السعر والمخزون
          </h2>
          <div className="editor-fields">
            <Field label="السعر القديم">
              <input
                type="number"
                min="0"
                step="0.01"
                value={product.originalPrice || ""}
                onChange={(e) => update("originalPrice", Number(e.target.value))}
              />
            </Field>
            <Field label="سعر البيع" required>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={product.price || ""}
                onChange={(e) => update("price", Number(e.target.value))}
              />
            </Field>
            <Field label="نسبة الخصم">
              <input
                readOnly
                value={`${product.originalPrice > product.price ? Math.round((1 - product.price / product.originalPrice) * 100) : 0}%`}
              />
            </Field>
            <Field label="سعر التكلفة">
              <input
                type="number"
                min="0"
                step="0.01"
                value={product.cost ?? 0}
                onChange={(e) => update("cost", Number(e.target.value))}
              />
            </Field>
            <Field label="إدارة المخزون">
              <select value={product.trackInventory ? "tracked" : "unlimited"} onChange={(e) => update("trackInventory", e.target.value === "tracked")}>
                <option value="tracked">تحديد الكمية</option>
                <option value="unlimited">دون تحديد الكمية</option>
              </select>
            </Field>
            {product.trackInventory && <>
            <Field label={id ? "الرصيد • يُعدّل من المخزون" : "الكمية الأولية"}>
              <input type="number" min="0" max="2147483647" step="1" readOnly={!!id} value={product.stock} onChange={(e) => update("stock", Number(e.target.value))} />
            </Field>
            <Field label="الحد الأدنى للمخزون">
              <input
                type="number"
                min="0"
                step="1"
                value={product.minStock}
                onChange={(e) => update("minStock", Number(e.target.value))}
              />
            </Field>
            </>}
          </div>
        </section>
        <section className="editor-panel" id="specs">
          <h2>
            <Settings />
            المواصفات الفنية
          </h2>
          {product.specs.map((spec, i) => (
            <div className="spec-row" key={i}>
              <input
                aria-label={`اسم المواصفة ${i + 1}`}
                value={spec.name}
                onChange={(e) =>
                  update(
                    "specs",
                    product.specs.map((s, j) => (i === j ? { ...s, name: e.target.value } : s)),
                  )
                }
              />
              <input
                aria-label={`قيمة المواصفة ${i + 1}`}
                dir="ltr"
                value={spec.value}
                onChange={(e) =>
                  update(
                    "specs",
                    product.specs.map((s, j) => (i === j ? { ...s, value: e.target.value } : s)),
                  )
                }
              />
              <Button
                variant="ghost"
                type="button"
                size="icon"
                aria-label={`حذف المواصفة ${i + 1}`}
                onClick={() =>
                  update(
                    "specs",
                    product.specs.filter((_, j) => i !== j),
                  )
                }
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button
            variant="outline"
            className="w-full text-primary"
            type="button"
            onClick={() => update("specs", [...product.specs, { name: "", value: "" }])}
          >
            <Plus />
            إضافة مواصفة أخرى
          </Button>
        </section>
        <section className="editor-panel" id="warranty">
          <h2>
            <ShieldCheck />
            الضمان وخدمة ما بعد البيع
          </h2>
          <div className="editor-fields">
            <Field label="مدة الضمان" full>
              <select value={product.warranty} onChange={(e) => update("warranty", e.target.value)}>
                <option>سنتان (24 شهر)</option>
                <option>سنة (12 شهر)</option>
                <option>بدون ضمان</option>
              </select>
            </Field>
            <Field label="تفاصيل الضمان" full>
              <input
                value={product.warrantyDetails}
                onChange={(e) => update("warrantyDetails", e.target.value)}
              />
            </Field>
          </div>
        </section>
        <section className="editor-panel" id="seo">
          <h2>
            <Search />
            إعدادات متقدمة (SEO)
          </h2>
          <div className="editor-fields">
            <Field label="عنوان SEO" full>
              <input
                value={product.seoTitle}
                onChange={(e) => update("seoTitle", e.target.value)}
              />
            </Field>
            <Field label="وصف SEO" full>
              <textarea
                value={product.seoDescription}
                onChange={(e) => update("seoDescription", e.target.value)}
              />
            </Field>
          </div>
        </section>
        <section className="editor-panel" id="display">
          <h2>
            <Eye />
            خيارات العرض
          </h2>
          {(
            [
              { key: "active", label: "إظهار المنتج في المتجر", icon: Eye },
              { key: "featured", label: "منتج مميز", icon: Star },
              { key: "isNew", label: "منتج جديد", icon: Sparkles },
              { key: "special", label: "منتج في عرض خاص", icon: Tag },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <label className="display-option" key={key}>
              <span>
                <Icon />
                {label}
              </span>
              <Switch checked={product[key]} onCheckedChange={(v) => update(key, v)} />
            </label>
          ))}
        </section>
      </form>
      <footer className="editor-footer">
        <div>
          <Button disabled={saving} onClick={() => submit(true)}>
            <Check />
            {saving ? "جارٍ الحفظ..." : "حفظ ونشر المنتج"}
          </Button>
          <Button disabled={saving} variant="outline" onClick={() => submit(false)}>
            <Save />
            {saving ? "جارٍ الحفظ..." : "حفظ كمسودة"}
          </Button>
          <Button
            variant="outline"
            className="text-destructive border-destructive"
            onClick={() => {
              if (!product.name || window.confirm("إلغاء التغييرات والعودة إلى المنتجات؟"))
                void navigate({ to: "/products" });
            }}
          >
            <Trash2 />
            إلغاء
          </Button>
        </div>
      </footer>
    </AdminPage>
  );
}
