import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  Eye,
  FileText,
  Image,
  Palette,
  Pencil,
  Save,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminPage, pageMeta } from "@/components/products/AdminPage";
import { ContentField, ContentImage, ContentToggle } from "@/components/store/EditorControls";
import { useStoreContent } from "@/components/store/StoreContentProvider";
import { newBanner, type StoreBanner } from "@/data/store-content";
import breakers from "@/assets/suntree-breakers.webp";
export const Route = createFileRoute("/banners")({
  head: () => pageMeta("إضافة بنر", "إنشاء وتعديل بنرات سنتري والصور ومواعيد العرض ومعاينتها."),
  component: BannerPage,
});
function BannerPage() {
  const navigate = useNavigate();
  const { banners, saveBanner, removeBanner, message, reload } = useStoreContent();
  const [banner, setBanner] = useState(newBanner);
  const [tab, setTab] = useState("basic");
  const [error, setError] = useState("");
  const update = <K extends keyof StoreBanner>(key: K, value: StoreBanner[K]) =>
    setBanner((row) => ({ ...row, [key]: value }));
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
        <div>
          <h1>إضافة بنر</h1>
          <p>إنشاء بنر جديد لواجهة المتجر</p>
        </div>
      </header>
      <div className="content-tabs" role="tablist" aria-label="بيانات البنر">
        {[
          { key: "basic", label: "المعلومات الأساسية", icon: FileText },
          { key: "image", label: "الصورة والمعاينة", icon: Image },
          { key: "settings", label: "الإعدادات", icon: Settings },
        ].map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            variant={tab === key ? "default" : "ghost"}
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              document
                .getElementById(`banner-${key}`)
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
          >
            <Icon />
            {label}
          </Button>
        ))}
      </div>
      {message && (
        <p role="status">
          {message} <button onClick={reload}>تحديث</button>
        </p>
      )}
      <form
        className="content-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!banner.image) {
            setError("يرجى رفع صورة البنر");
            return;
          }
          if (!/^https:\/\//i.test(banner.link)) {
            setError("أدخل رابط HTTPS صالحاً");
            return;
          }
          const row = { ...banner, id: banner.id || crypto.randomUUID() };
          if (!(await saveBanner(row))) return;
          setBanner(row);
          setError("");
          toast.success("تم حفظ البنر");
        }}
      >
        <section id="banner-basic" className="content-section">
          <div className="editor-fields">
            <ContentField label="عنوان البنر" required>
              <input
                required
                placeholder="مثال: قواطع سنتري"
                value={banner.title}
                onChange={(e) => update("title", e.target.value)}
              />
            </ContentField>
            <ContentField label="عنوان فرعي">
              <input
                placeholder="مثال: حماية موثوقة لمشاريعك"
                value={banner.subtitle}
                onChange={(e) => update("subtitle", e.target.value)}
              />
            </ContentField>
            <ContentField label="نص الزر">
              <input
                placeholder="مثال: تسوق الآن"
                value={banner.buttonText}
                onChange={(e) => update("buttonText", e.target.value)}
              />
            </ContentField>
            <ContentField label="رابط الوجهة" required>
              <input
                required
                type="url"
                dir="ltr"
                placeholder="https://"
                value={banner.link}
                onChange={(e) => update("link", e.target.value)}
              />
            </ContentField>
            <ContentField label="موضع البنر" required>
              <select value={banner.position} onChange={(e) => update("position", e.target.value)}>
                <option>الرئيسية</option>
                <option>المنتجات</option>
                <option>الأقسام</option>
              </select>
            </ContentField>
            <ContentField label="حجم البنر" required>
              <select value={banner.size} onChange={(e) => update("size", e.target.value)}>
                <option>كبير</option>
                <option>متوسط</option>
                <option>صغير</option>
              </select>
            </ContentField>
            <ContentField label="ترتيب الظهور" required>
              <input
                required
                type="number"
                min="1"
                step="1"
                value={banner.order}
                onChange={(e) => update("order", Number(e.target.value))}
              />
            </ContentField>
            <div>
              <ContentToggle
                label="تفعيل البنر"
                checked={banner.active}
                onChange={(v) => update("active", v)}
              />
              <ContentToggle
                label="إظهار في الصفحة الرئيسية"
                checked={banner.home}
                onChange={(v) => update("home", v)}
              />
            </div>
            <ContentField label="تاريخ البداية">
              <input
                type="date"
                value={banner.start}
                onChange={(e) => update("start", e.target.value)}
              />
            </ContentField>
            <ContentField label="تاريخ النهاية">
              <input
                type="date"
                min={banner.start}
                value={banner.end}
                onChange={(e) => update("end", e.target.value)}
              />
            </ContentField>
          </div>
        </section>
        <section id="banner-image" className="content-section content-media-grid">
          <div>
            <h2>
              <Image />
              صورة البنر <em>*</em>
            </h2>
            <ContentImage
              label="رفع صورة البنر"
              hint="1200 × 400 بكسل (3:1)"
              image={banner.image}
              onChange={(v) => update("image", v)}
              onError={setError}
            />
          </div>
          <div>
            <h2>
              <Eye />
              معاينة البنر
            </h2>
            <div className={`banner-live-preview tone-${banner.style}`}>
              <img src={banner.image || breakers} alt={banner.title || "قواطع سنتري"} />
              <div>
                <strong>{banner.title || "قواطع سنتري"}</strong>
                <p>{banner.subtitle || "حماية موثوقة لمشاريعك"}</p>
                {(banner.buttonText || !banner.title) && (
                  <span>{banner.buttonText || "تسوق الآن"} ←</span>
                )}
              </div>
            </div>
          </div>
        </section>
        <section id="banner-settings" className="content-section">
          <h2>
            <Palette />
            لون الشارة / نمط البنر
          </h2>
          <div className="banner-styles">
            {[
              { key: "default", label: "النمط الافتراضي" },
              { key: "featured", label: "مميز" },
              { key: "offer", label: "عروض" },
              { key: "new", label: "جديد" },
            ].map(({ key, label }) => (
              <Button
                type="button"
                key={key}
                variant={banner.style === key ? "secondary" : "outline"}
                aria-pressed={banner.style === key}
                onClick={() => update("style", key)}
              >
                <span className={`style-swatch tone-${key}`} />
                {label}
              </Button>
            ))}
          </div>
        </section>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="content-save">
          <Button type="submit">
            <Save />
            حفظ البنر
          </Button>
          <Button
            type="button"
            variant="outline"
            className="text-destructive border-destructive"
            onClick={() => void navigate({ to: "/" })}
          >
            <X />
            إلغاء
          </Button>
        </div>
      </form>
      {banners.length > 0 && (
        <section className="content-saved">
          <h2>البنرات المحفوظة</h2>
          {banners.map((row) => (
            <article className="content-row" key={row.id}>
              <img src={row.image} alt={row.title} />
              <div>
                <strong>{row.title}</strong>
                <p>
                  {row.position} · {row.active ? "مفعّل" : "غير مفعّل"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`تعديل ${row.title}`}
                onClick={() => {
                  setBanner(row);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`حذف ${row.title}`}
                onClick={() => {
                  if (window.confirm("حذف البنر؟")) {
                    removeBanner(row.id);
                    if (row.id === banner.id) setBanner(newBanner());
                  }
                }}
              >
                <Trash2 />
              </Button>
            </article>
          ))}
        </section>
      )}
    </AdminPage>
  );
}
