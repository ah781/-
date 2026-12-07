import { useEffect, useState } from "react";
import { ShoppingCart, Clock, Package, CircleCheck, Search, RefreshCw, CalendarDays, User, Coins, MapPin, EllipsisVertical, ClipboardList, Truck, Copy, Printer, MessageCircle, ArrowLeft, Menu, Flag, Check, X, Eye, Link2, FileText, Zap } from "lucide-react";
import { AdminPage, PageBanner } from "@/components/products/AdminPage";
import { supabase } from "@/integrations/mariadb/client";
import cover from "@/assets/suntree-breakers.webp";
import brandLogo from "@/assets/suntree-brand-transparent.png";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import "./orders.css";

export const statuses: Record<string, string> = {
  pending: "بانتظار التأكيد",
  preparing: "قيد التجهيز",
  shipping: "جاري الشحن",
  completed: "تم التوصيل",
  cancelled: "ملغي",
};
const transitions: Record<string, string[]> = {
  pending: ["preparing", "cancelled"],
  preparing: ["shipping", "cancelled"],
  shipping: ["completed"],
};
const columns =
  "id,order_number,customer_name,phone,city,address,notes,total,currency,status,created_at,transfer_reference,receipt_path,receipt_status,delivery_lat,delivery_lng,order_items(name,qty,unit_price)";
async function fetchOrders(page: number, status: string, search: string, since: string) {
  let query = supabase
    .from("orders")
    .select(columns)
    .order("created_at", { ascending: false })
    .order("id")
    .range(page * 20, page * 20 + 19);
  if (status) query = query.eq("status", status);
  const term = search
    .trim()
    .replace(/[^\p{L}\p{N} +#-]/gu, "")
    .slice(0, 80);
  if (term) {
    const num = term.replace(/^#/, "");
    const filters = [`customer_name.ilike.*${term}*`, `phone.ilike.*${term}*`];
    if (/^\d{1,15}$/.test(num)) filters.push(`order_number.eq.${num}`);
    query = query.or(filters.join(","));
  }
  if (since) query = query.gte("created_at", since + "T00:00:00+03:00");
  const { data, error } = await query;
  if (error) throw error;
  return data as unknown as Array<{id:string; order_number:number; customer_name:string; phone:string; city:string; address:string; notes:string; total:number; currency:string; status:string; created_at:string; transfer_reference:string; receipt_path:string; receipt_status:string; delivery_lat:number|null; delivery_lng:number|null; order_items:Array<{name:string;qty:number;unit_price:number}>}>;
}
export function LiveOrders() {
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState("");
  const [search, setSearch] = useState(""),
    [since, setSince] = useState("");
  const [page, setPage] = useState(0),
    [status, setStatus] = useState(""),
    [revision, refresh] = useState(0);
  const [rows, setRows] = useState<Awaited<ReturnType<typeof fetchOrders>>>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError("");
    fetchOrders(page, status, search, since)
      .then((data) => {
        if (current) setRows(data);
      })
      .catch(() => {
        if (current) setError("تعذر تحميل الطلبات. تحقق من الاتصال والصلاحيات.");
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [page, status, revision, search, since]);
  async function change(id: string, next: string) {
    if (!window.confirm("تأكيد تغيير حالة الطلب إلى " + statuses[next] + "؟")) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc(
        "admin_order_status" as never,
        { order_id_in: id, status_in: next } as never,
      );
      if (error) throw error;
      refresh((n) => n + 1);
    } catch {
      setError("تعذر تحديث الحالة. تحقق من صلاحيتك وتحديث قاعدة البيانات وحالة الطلب الحالية.");
    } finally {
      setBusy(false);
    }
  }
  async function review(id: string, approved: boolean) {
    const reason = approved ? "" : window.prompt("رفض السند سيلغي الطلب ويعيد الكمية للمخزون. اكتب سبب الرفض ليظهر للعميل:");
    if (!approved && !reason?.trim()) return;
    if (approved && !window.confirm("اعتماد السند بعد مراجعة الصورة؟")) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc(
        "admin_review_receipt" as never,
        { order_id_in: id, approved, reason_in: reason ?? "" } as never,
      );
      if (error) throw error;
      refresh((n) => n + 1);
    } catch {
      setError("تعذر اعتماد المراجعة. تحقق من صلاحية السندات وحالته.");
    } finally {
      setBusy(false);
    }
  }
  async function receipt(path: string) {
    const { data, error } = await supabase.storage.from("receipts").createSignedUrl(path, 60);
    if (error || !data) {
      setError("تعذر تحميل السند المرفق.");
      return;
    }
    window.location.assign(data.signedUrl);
  }
  const summary = [
    { label: "إجمالي الطلبات", count: rows.length, hint: "في الصفحة الحالية", Icon: ShoppingCart, color: "order-stat-green" },
    { label: "بانتظار التأكيد", count: rows.filter((row) => row.status === "pending").length, hint: "تحتاج مراجعة", Icon: Clock, color: "order-stat-blue" },
    { label: "قيد التجهيز", count: rows.filter((row) => row.status === "preparing").length, hint: "في الصفحة الحالية", Icon: Package, color: "order-stat-amber" },
    { label: "مكتملة", count: rows.filter((row) => row.status === "completed").length, hint: "في الصفحة الحالية", Icon: CircleCheck, color: "order-stat-green" },
  ];
  const statusClass = (value: string) => `order-status order-status-${value}`;
  type Order = (typeof rows)[number];
  const orderDetails = (o: Order) => (
    <div className="order-details-view">
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="order-detail-summary">
        <div><small>رقم الطلب</small><strong dir="ltr">#{o.order_number}</strong></div>
        <div><small>تاريخ الطلب</small><strong>{new Date(o.created_at).toLocaleDateString("ar-YE", { timeZone: "Asia/Aden" })}</strong></div>
        <div><small>الوقت</small><strong>{new Date(o.created_at).toLocaleTimeString("ar-YE", { timeZone: "Asia/Aden", hour: "2-digit", minute: "2-digit" })}</strong></div>
        <div><small>حالة الطلب</small><span className={statusClass(o.status)}>{statuses[o.status] ?? o.status}</span></div>
        <div><small>إجمالي الطلب</small><strong>{o.total} {o.currency}</strong></div>
      </div>
      {o.status === "cancelled" ? <p className="order-message">الطلب ملغي</p> : <ol className="order-steps">{[{key:"pending",label:"بانتظار التأكيد",Icon:Clock},{key:"preparing",label:"قيد التجهيز",Icon:Package},{key:"shipping",label:"جاري الشحن",Icon:Truck},{key:"completed",label:"تم التوصيل",Icon:Flag}].map(({key,label,Icon},index) => <li key={key} className={["pending","preparing","shipping","completed"].indexOf(o.status) >= index ? "active" : ""}><Icon aria-hidden="true"/><span>{label}</span></li>)}</ol>}
      <div className="order-action-panel">
        <button className="order-action detail-accept" disabled={busy || !(transitions[o.status] ?? []).includes("preparing")} onClick={() => void change(o.id,"preparing")}><Check/> قبول الطلب</button>
        <button className="order-action detail-reject" disabled={busy || !(transitions[o.status] ?? []).includes("cancelled")} onClick={() => void change(o.id,"cancelled")}><X/> إلغاء الطلب</button>
        <button className="order-action detail-complete" disabled={busy || !(transitions[o.status] ?? []).includes("completed")} onClick={() => void change(o.id,"completed")}><Flag/> إتمام الطلب</button>
        <button className="order-action detail-progress" disabled={busy || !(transitions[o.status] ?? []).includes("shipping")} onClick={() => void change(o.id,"shipping")}><Truck/> بدء الشحن</button>
        <button className="order-action" onClick={() => window.print()}><Printer/> طباعة الطلب</button>
      </div>
      <div className="order-details">
      <div className="order-customer-delivery">
      <div className="order-detail-card"><h3><User/> بيانات العميل</h3><p><strong>الاسم:</strong> {o.customer_name}</p><p><strong>الهاتف:</strong> <a href={"tel:+967" + o.phone}>{o.phone}</a></p></div>
      <div className="order-detail-card"><h3><Truck/> بيانات التوصيل</h3><p><strong>المدينة:</strong> {o.city || "غير محددة"}</p><p><strong>العنوان:</strong> {o.address || "غير محدد"}</p>
        {o.delivery_lat != null && o.delivery_lng != null ? <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.delivery_lat},${o.delivery_lng}`)}`} target="_blank" rel="noopener noreferrer">فتح موقع التوصيل على الخريطة</a> : <p>لم يُحفظ موقع على الخريطة لهذا الطلب.</p>}
      </div>
      </div>
      <div className="order-detail-card"><h3><ClipboardList/> سند الطلب</h3>
        {o.transfer_reference && <p>مرجع التحويل: {o.transfer_reference}</p>}
        <div className="order-receipt-preview"><FileText/><strong>سند الطلب</strong><span>رقم الطلب: #{o.order_number}</span><span>التاريخ: {new Date(o.created_at).toLocaleDateString("ar-YE", { timeZone: "Asia/Aden" })}</span></div>
        {o.receipt_path ? <><button type="button" className="order-action detail-receipt-button" onClick={() => void receipt(o.receipt_path)}><Eye/> عرض السند</button><p>حالة السند: {({ pending: "قيد المراجعة", approved: "معتمد", rejected: "مرفوض" } as Record<string, string>)[o.receipt_status] ?? "غير محدد"}</p></> : <p>لا يوجد سند مرفق</p>}
        {o.receipt_path && o.receipt_status === "pending" && <div className="order-actions"><button className="order-action" disabled={busy} onClick={() => void review(o.id, true)}>اعتماد السند</button><button className="order-action" disabled={busy} onClick={() => void review(o.id, false)}>رفض السند</button></div>}
      </div>
      </div>
      <div className="order-detail-card"><h3><Package/> المنتجات المطلوبة ({o.order_items.length})</h3><div className="order-products-head"><span>المنتج</span><span>السعر</span><span>الكمية</span><span>الإجمالي</span></div><ul className="order-product-list">{o.order_items.map((item, index) => <li key={index}><strong>{item.name}</strong><span>{item.unit_price} {o.currency}</span><span>{item.qty}</span><b>{item.qty * item.unit_price} {o.currency}</b></li>)}</ul></div>
      <div className="order-detail-card"><h3>ملاحظات الطلب</h3><p>{o.notes || "لا توجد ملاحظات."}</p></div>
      <div className="order-actions order-contact-actions"><a className="order-action" href={"https://wa.me/967" + o.phone} target="_blank" rel="noopener noreferrer"><MessageCircle/> واتساب العميل</a><button className="order-action" onClick={() => void navigator.clipboard.writeText(`${o.customer_name}\n${o.phone}\n${o.city} ${o.address}`).then(() => setCopyMessage("تم نسخ بيانات العميل")).catch(() => setCopyMessage("تعذر النسخ"))}><Copy/> نسخ بيانات العميل</button><button className="order-action" onClick={() => { const url=new URL("/",window.location.origin); url.searchParams.set("tab","orders"); url.searchParams.set("order",JSON.stringify(String(o.order_number))); void navigator.clipboard.writeText(url.toString()).then(() => setCopyMessage("تم نسخ رابط الطلب")).catch(() => setCopyMessage("تعذر نسخ الرابط")); }}><Link2/> نسخ رابط الطلب</button><button className="order-action" onClick={() => window.print()}><Printer/> طباعة التفاصيل</button></div>
      <p role="status">{copyMessage}</p>
      <div className="order-detail-total"><strong>إجمالي الطلب</strong><strong>{o.total} {o.currency}</strong></div>
    </div>
  );
  return (
    <AdminPage active="orders">
      <PageBanner
        title="الطلبات"
        subtitle="طلبات المتجر حسب تاريخ الاستلام"
        image={cover}
        icon={ShoppingCart}
      />
      <section aria-label="ملخص الطلبات في الصفحة الحالية" className="order-stats">
        {summary.map(({ label, count, hint, Icon, color }) => (
          <div key={label} className={`order-stat ${color}`}><Icon aria-hidden="true" />
            <div><h2>{label}</h2><p className="order-stat-count">{loading ? "—" : count}</p><p className="order-stat-hint">{hint}</p></div>
          </div>
        ))}
      </section>
      <section aria-label="أدوات الطلبات" className="order-toolbar">
        <label className="order-filter order-search"><Search aria-hidden="true" /><span className="sr-only">البحث في الطلبات</span><input type="search" placeholder="البحث برقم الطلب أو اسم العميل أو الهاتف..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} /></label>
        <label className="order-filter"><CalendarDays aria-hidden="true" /><span className="sr-only">من تاريخ</span><input aria-label="من تاريخ" type="date" value={since} onChange={(e) => { setSince(e.target.value); setPage(0); }} /></label>
        <label className="order-filter"><span className="sr-only">حالة الطلب</span><select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}><option value="">كل الحالات</option>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <button type="button" className="order-action order-refresh" onClick={() => refresh((n) => n + 1)}><RefreshCw aria-hidden="true" /> تحديث</button>
      </section>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {loading && <p role="status" className="order-message">جارٍ تحميل الطلبات…</p>}
      {!loading && !error && !rows.length && <p className="order-message">لا توجد طلبات مطابقة في هذه الصفحة.</p>}
      {rows.length > 0 && <section aria-label="قائمة الطلبات" className="orders-list">
        <div className="orders-table-wrap"><table className="orders-table"><thead><tr><th>رقم الطلب</th><th>العميل</th><th>الهاتف</th><th>المدينة</th><th>إجمالي الطلب</th><th>الحالة</th><th>تاريخ الطلب</th><th>الإجراءات</th></tr></thead>
          <tbody>{rows.map((o) => <tr key={o.id}><td><span className="order-number" dir="ltr">#{o.order_number}</span></td><td><span className="order-cell"><User aria-hidden="true" />{o.customer_name}</span></td><td><a href={"tel:+967" + o.phone} dir="ltr">{o.phone}</a></td><td><span className="order-cell"><MapPin aria-hidden="true" />{o.city}</span></td><td><strong>{o.total} {o.currency}</strong></td><td><span className={statusClass(o.status)}>{statuses[o.status] ?? o.status}</span></td><td>{new Date(o.created_at).toLocaleString("ar-YE", { timeZone: "Asia/Aden" })}</td><td><button type="button" className="order-view" aria-label={`عرض تفاصيل الطلب ${o.order_number}`} onClick={() => { setCopyMessage(""); setSelectedOrder(o.id); }}><EllipsisVertical aria-hidden="true" /></button></td></tr>)}</tbody></table></div>
        <div className="orders-mobile">{rows.map((o) => <article className="order-mobile-card" key={o.id}><div className="order-mobile-top"><span className="order-number" dir="ltr">#{o.order_number}</span><span className="order-customer"><User aria-hidden="true" />{o.customer_name}</span><span className={statusClass(o.status)}>{statuses[o.status] ?? o.status}</span><button type="button" className="order-view" aria-label={`تفاصيل الطلب ${o.order_number}`} onClick={() => { setCopyMessage(""); setSelectedOrder(o.id); }}><EllipsisVertical aria-hidden="true" /></button></div><div className="order-mobile-meta"><span><CalendarDays aria-hidden="true" />{new Date(o.created_at).toLocaleString("ar-YE", { timeZone: "Asia/Aden" })}</span><span><Coins aria-hidden="true" />{o.total} {o.currency}</span></div></article>)}</div>
      </section>}
      <Dialog open={!!selectedOrder && rows.some((o) => o.id === selectedOrder)} onOpenChange={(open) => { if (!open) setSelectedOrder(null); }}>
        <DialogContent dir="rtl" className="order-dialog" aria-describedby={undefined}>
          <header className="order-detail-header"><button aria-label="فتح القائمة" onClick={() => window.location.assign("/admin/more")}><Menu/></button><div className="order-detail-brand"><Zap aria-hidden="true"/><img src={brandLogo} alt="سنتري SUNTREE"/></div><button className="order-detail-back" aria-label="العودة إلى الطلبات" onClick={() => setSelectedOrder(null)}><ArrowLeft/></button></header>
          <div className="order-detail-body"><DialogTitle className="order-detail-title"><span><ClipboardList/></span> تفاصيل الطلب</DialogTitle>{selectedOrder && rows.find((o) => o.id === selectedOrder) && orderDetails(rows.find((o) => o.id === selectedOrder)!)}</div>
        </DialogContent>
      </Dialog>
      <div className="flex items-center justify-between gap-3">
        <button className="min-h-11 rounded-xl border bg-card px-5 disabled:opacity-40" disabled={!page || loading} onClick={() => setPage((p) => p - 1)}>
          السابق
        </button>
        <button className="min-h-11 rounded-xl border bg-card px-5 disabled:opacity-40" disabled={rows.length < 20 || loading} onClick={() => setPage((p) => p + 1)}>
          التالي
        </button>
      </div>
    </AdminPage>
  );
}
