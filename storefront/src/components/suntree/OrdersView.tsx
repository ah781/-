import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Bell, Box, CalendarDays, Check, ClipboardCheck, ClipboardList, Copy, EllipsisVertical, Home, Map, MapPin, MessageCircle, Package, PackageOpen, Phone, Printer, Search, Tag, Truck, UserRound, X } from "lucide-react";
import type { OrderRecord } from "@/data/catalog";
import { useStore } from "@/context/store";
import "./orders.css";

const filters = [
  ["all", "الكل"], ["review", "قيد المراجعة"], ["shipping", "جاري الشحن"], ["delivered", "تم التسليم"],
];
const stages = [
  { label: "استلام الطلب", icon: ClipboardCheck }, { label: "قيد التجهيز", icon: Package },
  { label: "جاري الشحن", icon: Truck }, { label: "تم التوصيل", icon: Check },
];
function group(status: OrderRecord["status"]) {
  if (status === "ملغي") return "cancelled";
  if (status === "تم التوصيل") return "delivered";
  if (status === "جاري الشحن") return "shipping";
  return "review";
}
function Money({ amount, currency }: { amount: number;currency?:string|undefined }) {
  return <span className="so-money"><bdi>{amount.toFixed(2)}</bdi> {currency??"عملة الطلب"}</span>;
}
function OrderDetails({ order }: { order: OrderRecord }) {
  const { replaceReceipt } = useStore();
  const [copyMessage, setCopyMessage] = useState("");
  const [receiptMessage, setReceiptMessage] = useState("");
  const [receiptBusy, setReceiptBusy] = useState(false);
  const receiptInput = useRef<HTMLInputElement>(null);
  async function replace(file: File | undefined) {
    if (!file || !order.uuid || receiptBusy) return;
    setReceiptBusy(true);
    setReceiptMessage("");
    try {
      await replaceReceipt(order.uuid, file);
      setReceiptMessage("تم رفع السند وإرساله للمراجعة");
    } catch (error) {
      setReceiptMessage(error instanceof Error ? error.message : "تعذر إعادة رفع السند");
    } finally {
      setReceiptBusy(false);
      if (receiptInput.current) receiptInput.current.value = "";
    }
  }
  const [imageErrors, setImageErrors] = useState<string[]>([]);
  const activeStep = order.status==="بانتظار التأكيد" ? 0 : group(order.status) === "delivered" ? 3 : group(order.status) === "shipping" ? 2 : 1;
  const rows = [
    { label: "الاسم", value: order.recipient, icon: UserRound },
    { label: "رقم الهاتف", value: order.phone, icon: Phone },
    { label: "المحافظة", value: order.province, icon: MapPin },
    { label: "المديرية / المدينة", value: order.city, icon: Map },
    { label: "العنوان الكامل", value: order.deliveryAddress, icon: Home },
  ];
  const share = "https://wa.me/?text=" + encodeURIComponent("استفسار عن طلب سنتري #" + order.id + "، بإجمالي " + order.total.toFixed(2) + " "+(order.currency??""));
  async function copy() {
    try { await navigator.clipboard.writeText(order.id); setCopyMessage("تم نسخ رقم الطلب"); }
    catch { setCopyMessage("رقم الطلب للنسخ: " + order.id); }
  }
  return <div className="so-details">
    <div className="so-heading"><h1>تفاصيل الطلب</h1>
      <button className="so-copy" onClick={copy} aria-label={'نسخ رقم الطلب ' + order.id}>رقم الطلب <bdi>#{order.id}</bdi><Copy size={16}/></button>
      <span role="status" className="so-copy-msg">{copyMessage}</span>
    </div>
    <section className="so-panel so-tracker" aria-label="تتبّع الطلب">
      {order.status === "ملغي" ? <div><strong>تم إلغاء الطلب</strong>{order.receiptStatus === "rejected" && <p>تم رفض السند. سبب الرفض: {order.rejectionReason || "لم يُذكر سبب الرفض."}</p>}</div> : <ol>{stages.map(({ label, icon: Icon }, i) =>
        <li key={label} className={i <= activeStep ? "passed" : ""} aria-current={i === activeStep ? "step" : undefined}>
          <span><Icon size={17}/></span><b>{label}</b>
        </li>)}</ol>}
    </section>
    <section className="so-summary" aria-label="ملخص الطلب">
      <div><small><Tag/>إجمالي الطلب</small><Money currency={order.currency} amount={order.total}/></div>
      <div><small><Box/>عدد المنتجات</small><strong>{order.itemsCount} منتجات</strong></div>
      <div><small><CalendarDays/>تاريخ الطلب</small><strong>{order.date}</strong></div>
    </section>
    <section className="so-panel"><h2><Package/>المنتجات ({order.itemsCount})</h2>
      {order.lines?.length ? <ul className="so-lines">{order.lines.map((line,i) => <li key={i}>
        <div className="so-thumb">{line.image && !imageErrors.includes(line.image) ? <img src={line.image} alt="" onError={() => setImageErrors(a => [...a, line.image])}/> : <Package/>}</div>
        <div className="so-line-name"><strong>{line.title}</strong><small>الموديل <bdi>{line.model}</bdi></small></div>
        <div className="so-line-value"><span dir="ltr">× {line.quantity}</span><Money currency={order.currency} amount={line.unitPrice * line.quantity}/></div>
      </li>)}</ul> : <p className="so-muted">لم تُحفظ تفاصيل الأصناف لهذا الطلب.</p>}
    </section>
    <section className="so-panel"><h2><Truck/>معلومات الشحن</h2>
      {rows.some(row => row.value) ? <dl className="so-address">{rows.filter(row => row.value).map(({ label, value, icon: Icon }) => <div key={label}><dt><Icon/>{label}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl> : <p className="so-muted">لا توجد معلومات شحن محفوظة.</p>}
    </section>
    {order.receiptStatus && order.receiptStatus !== "none" && <section className="so-panel">
      <h2>سند التحويل</h2>
      <p>{order.receiptStatus === "approved" ? "معتمد" : order.receiptStatus === "rejected" ? "مرفوض" : "قيد المراجعة"}</p>
      {order.receiptStatus === "rejected" && <>
        <p>سبب الرفض: {order.rejectionReason}</p>
        {order.status !== "ملغي" && <label>إعادة رفع السند <input ref={receiptInput} disabled={receiptBusy} type="file" accept="image/png,image/jpeg,image/webp" onChange={e => void replace(e.target.files?.[0])} /></label>}
      </>}
      {receiptMessage && <p role="status">{receiptMessage}</p>}
    </section>}
    <section className="so-panel so-note"><h2><ClipboardList/>ملاحظات الطلب</h2><p>{order.note || "لا توجد ملاحظات."}</p></section>
    <div className="so-actions"><button onClick={() => window.print()}><Printer/>طباعة الطلب</button><a href={share} target="_blank" rel="noopener noreferrer"><MessageCircle/>مشاركة عبر واتساب</a></div>
  </div>;
}
interface Props {
  orders: OrderRecord[];
  selectedId: string | undefined;
  unread: boolean;
  onBell: () => void;
}
export function OrdersView({ orders, selectedId, unread, onBell }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function close(event: PointerEvent) {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false;
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && menu.current?.open) {
        menu.current.open = false; menu.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, []);
  const selected = orders.find(order => order.id === selectedId);
  const q = query.trim().replace(/^#/, "").toLowerCase();
  const visible = orders.filter(order => (filter === "all" || group(order.status) === filter) && (order.id.toLowerCase().includes(q) || order.deliveryAddress?.includes(q)));
  const options = orders.some(o => o.status === "ملغي") ? [...filters, ["cancelled", "ملغي"]] : filters;
  const listSearch = { tab: "orders" as const };
  return <div dir="rtl" className={'so-page ' + (selectedId ? 'so-detail-page' : 'so-list-page')}>
    <header className="so-header">
      {selectedId ? <Link className="so-round" to="/" search={listSearch} aria-label="العودة إلى الطلبات"><ArrowRight/></Link> :
        <details className="so-menu" ref={menu}><summary className="so-round" aria-label="قائمة المتجر"><EllipsisVertical/></summary>
          <div><Link to="/" search={{ tab: undefined }}>الرئيسية</Link><Link to="/categories">الأقسام</Link><Link to="/" search={{ tab: "account" }}>حسابي</Link></div>
        </details>}
      <Link className="so-brand" to="/" search={{ tab: undefined }} aria-label="سنتري - الرئيسية"><img src="/images/suntree-logo.png" alt="سنتري SUNTREE"/></Link>
      <button className="so-round so-bell" aria-label="الإشعارات" onClick={onBell}><Bell fill="currentColor" size={21}/>{unread && <i/>}</button>
    </header>
    {selectedId ? selected ? <OrderDetails key={selected.id} order={selected}/> : <div className="so-empty"><PackageOpen/><h1>الطلب غير متاح</h1><Link to="/" search={listSearch}>العودة إلى الطلبات</Link></div> :
      <div className="so-list"><h1>الطلبات</h1>
        <label className="so-search"><span><Search/></span><input type="search" placeholder="ابحث عن طلب..." aria-label="ابحث عن طلب" value={query} onChange={e => setQuery(e.target.value)}/></label>
        <div className="so-filters" aria-label="تصفية حسب حالة الطلب">{options.map(([id,label]) => <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id!)}>{label}</button>)}</div>
        <div className="so-cards">{visible.map(order => {
          const Status = order.status === "ملغي" ? X : group(order.status) === "review" ? Package : Truck;
          return <Link key={order.id} className="so-card" to="/" search={{ tab: "orders", order: order.id }} aria-label={'تفاصيل الطلب ' + order.id}>
            <div className="so-card-main"><strong><i><Package/></i><bdi>#{order.id}</bdi></strong>
              <div className="so-meta"><span><CalendarDays/>{order.date}</span><span><Box/>{order.itemsCount} منتجات</span></div></div>
            <div className="so-card-side"><span className={'so-badge ' + group(order.status)}><Status/>{order.status}</span><Money currency={order.currency} amount={order.total}/></div>
          </Link>;
        })}</div>
        {!visible.length && <div className="so-empty"><PackageOpen/><h2>{orders.length ? "لا توجد طلبات مطابقة" : "لا توجد طلبات حالياً"}</h2>{orders.length ? <button onClick={() => {setFilter("all");setQuery("");}}>عرض كل الطلبات</button> : <Link to="/" search={{ tab: undefined }}>تصفح المنتجات</Link>}</div>}
      </div>}
  </div>;
}
