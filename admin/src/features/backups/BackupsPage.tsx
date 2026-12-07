import { useEffect, useState } from "react";
import { Database } from "lucide-react";
import { AdminPage, PageBanner } from "@/components/products/AdminPage";
import { supabase } from "@/integrations/mariadb/client";
import cover from "@/assets/suntree-breakers.webp";

type Backup = { id: string; filename: string; kind: "database" | "full"; bytes: number; created_at: string; creator: string | null };
export function BackupsPage() {
  const [backups, setBackups] = useState<Backup[]>([]);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [verification, setVerification] = useState("");
  const [section, setSection] = useState("all");
  useEffect(() => {
    let active = true;
    supabase.rpc("admin_backup_list" as never).then(({data,error}) => {
      if (!active) return;
      if (error) setError("تعذر تحميل النسخ الاحتياطية.");
      else { setBackups((data ?? []) as unknown as Backup[]); setError(""); }
    });
    return () => { active = false; };
  }, [revision]);
  async function create(kind: "database" | "full") {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const { error } = await supabase.rpc("admin_backup_create" as never, {kind, section} as never);
      if (error) throw error;
      setRevision(n => n + 1);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر إنشاء النسخة."); }
    finally { setBusy(false); }
  }
  async function inspect(file?: File) {
    if (!file || busy) return;
    if (file.size > 256 * 1024 * 1024) { setError("حجم الملف يتجاوز الحد المسموح."); return; }
    setBusy(true); setError(""); setVerification("");
    try {
      const response = await fetch("/api/admin/backup/inspect", { method:"POST", headers:{ "X-Suntree":"1", "Content-Type":"application/zip" }, body:file });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "تعذر فحص النسخة");
      setVerification("النسخة سليمة ومتوافقة مع إصدار قاعدة البيانات الحالي.");
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر فحص النسخة"); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (busy || !window.confirm("حذف النسخة الاحتياطية المحددة؟")) return;
    setBusy(true); setError("");
    try {
      const { error } = await supabase.rpc("admin_backup_delete" as never, {id} as never);
      if (error) throw error;
      setRevision(n => n + 1);
    } catch { setError("تعذر حذف النسخة."); }
    finally { setBusy(false); }
  }
  return <AdminPage active="more">
    <PageBanner title="النسخ الاحتياطي والاستعادة" subtitle="إنشاء نسخ قابلة للتنزيل" image={cover} icon={Database}/>
    <p>النسخة الشاملة مشفرة. احتفظ بمفتاح التشفير في مكان مستقل وآمن، إذ يتعذر فتح النسخة إذا فُقد المفتاح.</p>
    <p>ملف SQL غير مشفر ويحتوي على بيانات المتجر. احتفظ به في مكان آمن.</p>
    <p>فحص النسخة متاح حالياً، والاستعادة الآمنة لا تزال قيد التطوير.</p>
    <label className="grid max-w-sm gap-2 font-bold">محتوى النسخة
      <select className="rounded-lg border bg-card p-3" value={section} onChange={(event) => setSection(event.target.value)} disabled={busy}>
        <option value="all">جميع بيانات المتجر</option>
        <option value="products">المنتجات والأقسام والصور</option>
        <option value="orders">الطلبات والسندات</option>
        <option value="inventory">المخزون وحركاته</option>
        <option value="categories">الأقسام والصور</option>
        <option value="banners">البنرات والصور</option>
        <option value="banks">الحسابات البنكية والصور</option>
        <option value="settings">إعدادات المتجر والصور</option>
      </select>
    </label>
    {section !== "all" && <p>النسخة الجزئية تحتوي على القسم المحدد فقط وقد تعتمد على بيانات في أقسام أخرى؛ لا تُعد نسخة استعادة شاملة.</p>}
    <div className="flex flex-wrap gap-3 py-3">
      <button className="rounded-lg border p-3" disabled={busy} onClick={() => void create("database")}>إنشاء نسخة SQL</button>
      <button className="rounded-lg border p-3" disabled={busy} onClick={() => void create("full")}>إنشاء نسخة شاملة مشفرة</button>
    </div>
    <label className="block py-3">فحص نسخة شاملة مشفرة قبل الاستعادة
      <input className="block" type="file" accept=".zip,application/zip" disabled={busy} onChange={e => void inspect(e.target.files?.[0])} />
    </label>
    {verification && <p role="status">{verification}</p>}
    {busy && <p role="status">جارٍ تنفيذ العملية…</p>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {!backups.length && !error && <p>لا توجد نسخ محفوظة.</p>}
    <div className="space-y-3">{backups.map(item => <section className="suntree-card p-4" key={item.id}>
      <strong dir="ltr">{item.filename}</strong>
      <p>{new Date(item.created_at).toLocaleString("ar-YE")} · {(item.bytes / 1048576).toFixed(2)} MB · {item.creator ?? "مستخدم محذوف"}</p>
      <div className="flex gap-4"><a className="underline" href={"/api/admin/backup?id=" + encodeURIComponent(item.id)}>تنزيل</a><button disabled={busy} onClick={() => void remove(item.id)}>حذف</button></div>
    </section>)}</div>
  </AdminPage>;
}
