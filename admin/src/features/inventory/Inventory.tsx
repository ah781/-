import { useEffect, useState } from "react";
import { Boxes } from "lucide-react";
import { supabase } from "@/integrations/mariadb/client";
import { AdminPage, PageBanner } from "@/components/products/AdminPage";
import cover from "@/assets/suntree-breakers.webp";
type Item = { id: string; name: string; sku: string; stock: number; min_stock: number; track_inventory: boolean };
export function Inventory() {
  const [rows, setRows] = useState<Item[]>([]),
    [page, setPage] = useState(0),
    [revision, refresh] = useState(0);
  const [message, setMessage] = useState(""),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false);
  const [selected, select] = useState<Item | null>(null),
    [quantity, setQuantity] = useState(""),
    [reason, setReason] = useState(""),
    [type, setType] = useState<"in" | "out" | "adjust">("in");
  useEffect(() => {
    let active = true;
    setLoading(true);
    setMessage("");
    setRows([]);
    async function read() {
      const { data, error } = await supabase.rpc(
        "admin_inventory" as never,
        { page_in: page } as never,
      );
      if (!active) return;
      if (error || !Array.isArray(data))
        setMessage("تعذر تحميل المخزون. تحقق من الصلاحيات وتحديث قاعدة البيانات.");
      else setRows(data as Item[]);
      setLoading(false);
    }
    void read().catch(() => {
      if (active) {
        setMessage("تعذر الاتصال");
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [page, revision]);
  async function save() {
    if (!selected || busy) return;
    const qty = Number(quantity);
    if (!Number.isSafeInteger(qty) || qty < 0 || (!qty && type !== "adjust") || !reason.trim()) {
      setMessage("تحقق من الكمية والسبب");
      return;
    }
    setBusy(true);
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw Error();
      const { error } = await supabase
        .from("stock_movements")
        .insert({
          product_id: selected.id,
          delta: type === "out" ? -qty : qty,
          type,
          note: reason.trim(),
          created_by: data.user.id,
        });
      if (error) throw error;
      select(null);
      refresh((v) => v + 1);
    } catch {
      setMessage("تعذر تسجيل الحركة. تحقق من الرصيد والصلاحيات.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AdminPage active="products">
      <PageBanner
        title="إدارة المخزون"
        subtitle="الرصيد الفعلي للأصناف"
        image={cover}
        icon={Boxes}
      />
      {loading && <p role="status">جارٍ تحميل المخزون…</p>}
      {message && (
        <p role="alert">
          {message} <button onClick={() => refresh((v) => v + 1)}>تحديث</button>
        </p>
      )}
      {!loading && !message && !rows.length && <p>لا توجد أصناف في هذه الصفحة.</p>}
      {rows.map((i) => (
        <article key={i.id} className="suntree-card flex justify-between gap-3 p-4">
          <div>
            <strong>{i.name}</strong>
            <p>
              {i.sku} · {i.stock} قطعة ·{" "}
              {!i.track_inventory ? "دون تحديد الكمية" : i.stock === 0 ? "نفد المخزون" : i.stock <= i.min_stock ? "رصيد منخفض" : "متوفر"}
            </p>
          </div>
          <button
            onClick={() => {
              select(i);
              setReason("");
              setQuantity("");
              setType("in");
            }}
          >
            تعديل الرصيد
          </button>
        </article>
      ))}
      {selected && (
        <form
          className="content-section grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <h2>{selected.name}</h2>
          <label>
            نوع الحركة{" "}
            <select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              <option value="in">توريد</option>
              <option value="out">سحب</option>
              <option value="adjust">تعيين الرصيد بعد الجرد</option>
            </select>
          </label>
          <label>
            الكمية{" "}
            <input
              type="number"
              required
              min={type === "adjust" ? 0 : 1}
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </label>
          <label>
            السبب{" "}
            <input
              required
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button disabled={busy}>حفظ الحركة</button>
          <button type="button" disabled={busy} onClick={() => select(null)}>
            إلغاء
          </button>
        </form>
      )}
      <div className="flex justify-between">
        <button disabled={loading || !page} onClick={() => setPage((p) => p - 1)}>
          السابق
        </button>
        <button disabled={loading || rows.length < 25} onClick={() => setPage((p) => p + 1)}>
          التالي
        </button>
      </div>
    </AdminPage>
  );
}
