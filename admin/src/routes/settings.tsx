import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/mariadb/client";
import { AdminPage, pageMeta } from "@/components/products/AdminPage";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
export const Route = createFileRoute("/settings")({
  head: () => pageMeta("إعدادات المتجر", "بيانات المتجر"),
  component: Settings,
});
function Settings() {
  const [row, setRow] = useState<Database["public"]["Tables"]["store_settings"]["Row"] | null>(
      null,
    ),
    [message, setMessage] = useState("جارٍ التحميل…"),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data, error }) => {
        if (error) setMessage("تعذر قراءة الإعدادات");
        else {
          setRow(data);
          setMessage("");
        }
      });
  }, []);
  return (
    <AdminPage active="more">
      <h1 className="text-2xl font-bold">إعدادات المتجر</h1>
      {message && <p role="status">{message}</p>}
      {row && (
        <form
          className="content-section grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const { data, error } = await supabase
                .from("store_settings")
                .update(row)
                .eq("id", 1)
                .select("id")
                .single();
              if (error || !data) throw Error();
              toast.success("تم حفظ الإعدادات");
            } catch {
              toast.error("تعذر الحفظ، تحقق من الصلاحيات");
            } finally {
              setBusy(false);
            }
          }}
        >
          {(["store_name", "phone", "whatsapp", "email", "address", "logo_url"] as const).map(
            (key, i) => (
              <label key={key} className="grid gap-1">
                {
                  ["اسم المتجر", "الهاتف", "واتساب", "البريد الإلكتروني", "العنوان", "رابط الشعار"][
                    i
                  ]
                }
                <input
                  className="rounded-lg border p-3"
                  value={row[key]}
                  onChange={(e) => setRow({ ...row, [key]: e.target.value })}
                />
              </label>
            ),
          )}
          <label>
            عملة التسعير{" "}
            <select
              value={row.currency}
              onChange={(e) => setRow({ ...row, currency: e.target.value })}
            >
              <option value="ريال">ريال — حدد نوع العملة</option>
              <option value="YER">ريال يمني</option>
              <option value="SAR">ريال سعودي</option>
              <option value="USD">دولار</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={row.accept_orders}
              onChange={(e) => setRow({ ...row, accept_orders: e.target.checked })}
            />{" "}
            استقبال الطلبات
          </label>
          <button className="rounded-lg bg-primary p-3 text-primary-foreground" disabled={busy}>
            حفظ الإعدادات
          </button>
        </form>
      )}
    </AdminPage>
  );
}
