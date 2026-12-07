import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AdminPage, pageMeta } from "@/components/products/AdminPage";
import { supabase } from "@/integrations/mariadb/client";
export const Route = createFileRoute("/employees")({
  head: () => pageMeta("الموظفون", "الموظفون وصلاحيات الإدارة"),
  component: Employees,
});
const permissions = {
  products: "المنتجات",
  categories: "الأقسام",
  banners: "البنرات",
  orders: "الطلبات",
  receipts: "السندات",
  inventory: "المخزون",
  banks: "الحسابات البنكية",
  reports: "التقارير",
  settings: "الإعدادات",
};
function Employees() {
  const [rows, setRows] = useState<
      { id: string; name: string; email: string; role: string; permissions: string[] }[]
    >([]),
    [email, setEmail] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [enabled, setEnabled] = useState(true),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [revision, refresh] = useState(0);
  useEffect(() => {
    supabase.rpc("admin_employees" as never).then(({ data, error }) => {
      if (error) setMessage("تعذر قراءة الموظفين، صلاحية المالك مطلوبة");
      else setRows(data as unknown as typeof rows);
    });
  }, [revision]);
  return (
    <AdminPage active="more">
      <h1 className="text-2xl font-bold">الموظفون والصلاحيات</h1>
      <p>أدخل بريد حساب موجود ومؤكد لتعيين صلاحياته.</p>
      {message && <p role="status">{message}</p>}
      <form
        className="content-section grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            const { error } = await supabase.rpc(
              "admin_set_staff" as never,
              { email_in: email, permissions_in: selected, enabled } as never,
            );
            if (error) throw error;
            setMessage("تم حفظ صلاحيات الموظف");
            refresh((n) => n + 1);
          } catch {
            setMessage("تعذر الحفظ. تحقق من حساب الموظف وصلاحيتك.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          البريد الإلكتروني
          <input
            type="email"
            dir="ltr"
            className="w-full rounded-lg border p-3"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />{" "}
          السماح بالدخول الإداري
        </label>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(permissions).map(([k, l]) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={selected.includes(k)}
                onChange={(e) =>
                  setSelected((s) => (e.target.checked ? [...s, k] : s.filter((v) => v !== k)))
                }
              />{" "}
              {l}
            </label>
          ))}
        </div>
        <button disabled={busy} className="rounded-lg bg-primary p-3 text-primary-foreground">
          حفظ الصلاحيات
        </button>
      </form>
      {rows.map((r) => (
        <article className="suntree-card p-4" key={r.id}>
          <strong>{r.name || r.email}</strong> · {r.role === "admin" ? "المالك" : "موظف"}{" "}
          {r.role === "staff" && (
            <button
              onClick={() => {
                setEmail(r.email);
                setSelected(r.permissions);
                setEnabled(true);
              }}
            >
              تعديل
            </button>
          )}
        </article>
      ))}
    </AdminPage>
  );
}
