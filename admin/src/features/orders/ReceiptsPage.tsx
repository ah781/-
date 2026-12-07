import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronLeft, Download, ExternalLink, FileImage, Receipt, X, ZoomIn, ZoomOut } from "lucide-react";
import { AdminPage, PageBanner } from "@/components/products/AdminPage";
import { supabase } from "@/integrations/mariadb/client";
import cover from "@/assets/suntree-breakers.webp";
import "./receipts.css";

type Entry = {
  id: string; order_number: number; customer_name: string; phone: string;
  total: number; currency: string; transfer_reference: string;
  receipt_status: string; receipt_path: string; rejection_reason: string;
  bank_name: string | null; beneficiary: string | null; submitted_at: string | null;
  reviewed_at: string | null; reviewer: string | null;
};
type History = { receipt_path: string; status: string; reason: string; submitted_at: string; reviewer: string | null };
const status: Record<string, string> = { pending: "قيد المراجعة", approved: "معتمد", rejected: "مرفوض" };
const imageUrl = (path: string) => "/api/admin/receipt?path=" + encodeURIComponent(path);
const date = (value: string | null) => value ? new Date(value).toLocaleString("ar-YE", { timeZone: "Asia/Aden" }) : "غير متاح";

export function ReceiptsPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [selected, setSelected] = useState<Entry | null>(null);
  const [error, setError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [reason, setReason] = useState("");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    let active = true;
    setLoading(true);
    async function load() {
      const { data, error } = await supabase.rpc("admin_receipts" as never, { page_in: page } as never);
      if (error || !data) throw error;
      if (active) { setEntries(data as unknown as Entry[]); setError(""); }
    }
    void load().catch(() => { if (active) setError("تعذر تحميل السندات. تحقق من الاتصال والصلاحيات."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, revision]);
  async function open(item: Entry) {
    setSelected(item); setReason(""); setDialogError(""); setZoom(1); setImageError(false); setHistory([]);
    dialog.current?.showModal();
    const { data, error } = await supabase.rpc("admin_receipt_history" as never, { order_id: item.id } as never);
    if (error) setDialogError("تعذر تحميل سجل السندات.");
    else setHistory((data ?? []) as unknown as History[]);
  }
  async function review(approved: boolean) {
    if (!selected || busy) return;
    if (!approved && !reason.trim()) { setDialogError("يرجى إدخال سبب الرفض."); return; }
    if (!approved && !window.confirm("سيؤدي رفض السند إلى إلغاء الطلب وإعادة الكمية للمخزون وإظهار السبب للعميل. هل تريد المتابعة؟")) return;
    if (approved && !window.confirm("هل تريد اعتماد هذا السند؟")) return;
    setBusy(true); setDialogError("");
    try {
      const { error } = await supabase.rpc("admin_review_receipt" as never, { order_id_in: selected.id, approved, reason_in: reason.trim() } as never);
      if (error) throw error;
      dialog.current?.close(); setSelected(null); setRevision(n => n + 1);
    } catch { setDialogError("تعذرت مراجعة السند. تحقق من حالته وصلاحيتك."); }
    finally { setBusy(false); }
  }
  return <AdminPage active="more">
    <PageBanner title="إدارة السندات" subtitle="راجع التحويلات المرتبطة بطلبات المتجر" image={cover} icon={Receipt}/>
    <section className="receipt-page" aria-label="السندات البنكية">
      <div className="receipt-heading"><div><h2>سندات التحويل</h2><p>افتح السند لمطابقة المبلغ وبيانات التحويل.</p></div><span><Receipt size={18}/> الصفحة {page + 1}</span></div>
      {error && <p role="alert" className="receipt-error">{error}</p>}
      {loading ? <p role="status" className="receipt-empty">جارٍ تحميل السندات…</p> : !entries.length && !error ? <div className="receipt-empty"><FileImage/><strong>لا توجد سندات في هذه الصفحة</strong><span>تظهر هنا السندات المرسلة مع الطلبات.</span></div> :
        <div className="receipt-list">{entries.map(item => <button type="button" key={item.id} onClick={() => void open(item)} className="receipt-row">
          <span className="receipt-row-icon"><FileImage/></span>
          <span className="receipt-row-main"><strong>طلب <bdi>#{item.order_number}</bdi> · {item.customer_name}</strong><small>{item.bank_name ?? "البنك غير متاح"} · <bdi>{item.phone}</bdi></small><small>{date(item.submitted_at)}</small></span>
          <span className="receipt-row-side"><b><bdi>{Number(item.total).toFixed(2)}</bdi> {item.currency}</b><span className={"receipt-status " + item.receipt_status}>{status[item.receipt_status] ?? item.receipt_status}</span></span>
          <ChevronLeft className="receipt-chevron" size={18}/>
        </button>)}</div>}
      <div className="receipt-pagination"><button type="button" disabled={!page || loading} onClick={() => setPage(p => p-1)}>السابق</button><button type="button" disabled={loading || entries.length < 30} onClick={() => setPage(p => p+1)}>التالي</button></div>
    </section>
    <dialog ref={dialog} onClose={() => setSelected(null)} className="receipt-dialog" dir="rtl" aria-labelledby="receipt-title">
      {selected && <div className="receipt-dialog-inner">
        <header className="receipt-dialog-header"><div><span className="receipt-kicker">مراجعة التحويل</span><h2 id="receipt-title">سند الطلب <bdi>#{selected.order_number}</bdi></h2></div><button type="button" onClick={() => dialog.current?.close()} aria-label="إغلاق"><X size={20}/></button></header>
        <div className="receipt-dialog-body">
          <div className="receipt-image-column">
            <div className="receipt-image-header"><strong><FileImage size={18}/> صورة السند</strong><span className={"receipt-status " + selected.receipt_status}>{status[selected.receipt_status] ?? selected.receipt_status}</span></div>
            <div className="receipt-image-frame">{imageError ? <p role="alert">تعذر تحميل صورة السند. تحقق من الاتصال والصلاحيات.</p> : <img ref={image} src={imageUrl(selected.receipt_path)} alt="صورة سند التحويل" onError={() => setImageError(true)} style={{ width: (zoom * 100) + "%", maxWidth: "none" }}/>}</div>
            <div className="receipt-tools"><button type="button" disabled={zoom >= 3} onClick={() => setZoom(v => Math.min(3, v + .25))}><ZoomIn/> تكبير</button><button type="button" disabled={zoom <= .5} onClick={() => setZoom(v => Math.max(.5, v - .25))}><ZoomOut/> تصغير</button><a href={imageUrl(selected.receipt_path)} target="_blank" rel="noreferrer"><ExternalLink/> فتح</a><a href={imageUrl(selected.receipt_path)} download><Download/> تنزيل</a></div>
          </div>
          <div className="receipt-info-column">
            <div className="receipt-amount"><span>مبلغ الطلب</span><strong><bdi>{Number(selected.total).toFixed(2)}</bdi> {selected.currency}</strong><small>طابق المبلغ مع صورة السند قبل الاعتماد</small></div>
            <dl className="receipt-details"><div><dt>العميل</dt><dd>{selected.customer_name}</dd></div><div><dt>رقم الهاتف</dt><dd><bdi>{selected.phone}</bdi></dd></div><div><dt>البنك</dt><dd>{selected.bank_name ?? "غير متاح"}</dd></div><div><dt>المستفيد</dt><dd>{selected.beneficiary ?? "غير متاح"}</dd></div><div><dt>مرجع الحوالة</dt><dd><bdi>{selected.transfer_reference || "غير متاح"}</bdi></dd></div><div><dt>تاريخ الإرسال</dt><dd>{date(selected.submitted_at)}</dd></div>{selected.reviewer && <div><dt>المراجع</dt><dd>{selected.reviewer}</dd></div>}</dl>
            {dialogError && <p role="alert" className="receipt-error">{dialogError}</p>}
            {selected.receipt_status === "pending" && <div className="receipt-review"><label htmlFor="receipt-reason">سبب الرفض <span>عند الرفض فقط</span></label><textarea id="receipt-reason" rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="اكتب سبب الرفض ليظهر للعميل"/><div className="receipt-review-actions"><button type="button" className="receipt-approve" disabled={busy} onClick={() => void review(true)}><CheckCircle2/> اعتماد السند</button><button type="button" className="receipt-reject" disabled={busy} onClick={() => void review(false)}>رفض السند</button></div></div>}
            {selected.rejection_reason && <p className="receipt-error">سبب الرفض: {selected.rejection_reason}</p>}
            <details className="receipt-history"><summary>سجل السندات السابقة ({history.length})</summary>{history.length ? <ul>{history.map(h => <li key={h.receipt_path}><a href={imageUrl(h.receipt_path)} target="_blank" rel="noreferrer">{status[h.status] ?? h.status}</a> · {date(h.submitted_at)} {h.reviewer && "· " + h.reviewer} {h.reason && "· " + h.reason}</li>)}</ul> : <p>لا يوجد سجل إضافي.</p>}</details>
          </div>
        </div>
      </div>}
    </dialog>
  </AdminPage>;
}
