import { useSummary } from "@/features/dashboard/live";
import { supabase } from "@/integrations/mariadb/client";
import { NAV_PATHS } from "@/components/products/AdminPage";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { WelcomeBanner } from "@/components/dashboard/WelcomeBanner";
import { KpiAndQuickActions } from "@/components/dashboard/KpiAndQuickActions";
import { SalesAnalyticsCard } from "@/components/dashboard/SalesAnalyticsCard";
import { RecentOrdersCard } from "@/components/dashboard/RecentOrdersCard";
import { BottomNav } from "@/components/dashboard/BottomNav";
import {
  type OrderStatus,
  type NavTabKey,
  type OrderItem,
  type PeriodKey,
} from "@/data/dashboard-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "لوحة تحكم سنتري | SUNTREE" },
      {
        name: "description",
        content: "لوحة تحكم متجر سنتري لإدارة المبيعات والطلبات والمنتجات وتحليلات الأداء.",
      },
      { property: "og:title", content: "لوحة تحكم سنتري | SUNTREE" },
      {
        property: "og:description",
        content: "لوحة تحكم متجر سنتري لإدارة المبيعات والطلبات والمنتجات وتحليلات الأداء.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const [storeActive, setStoreActive] = useState<boolean | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderItem | null>(null);
  const [recent, setRecent] = useState<OrderItem[]>([]);
  const [recentMessage, setRecentMessage] = useState("جارٍ تحميل الطلبات…");
  const { stats: currentStats, message } = useSummary(period);
  useEffect(() => {
    let alive = true;
    async function load() {
      const settings = await supabase
        .from("store_settings")
        .select("accept_orders")
        .eq("id", 1)
        .single();
      if (alive && settings.data) setStoreActive(settings.data.accept_orders);
      const user = await supabase.auth.getUser();
      if (!user.data.user) return;
      const allowed = await supabase.rpc("has_perm", {
        _user_id: user.data.user.id,
        _perm: "orders",
      });
      if (!allowed.data || allowed.error) {
        if (alive) setRecentMessage("عرض الطلبات يتطلب صلاحية الطلبات.");
        return;
      }
      const result = await supabase
        .from("orders")
        .select("order_number,created_at,customer_name,total,status,city,order_items(qty)")
        .order("created_at", { ascending: false })
        .limit(5);
      if (!alive) return;
      if (result.error) {
        setRecentMessage("تعذر تحميل آخر الطلبات");
        return;
      }
      setRecentMessage(result.data.length ? "" : "لا توجد طلبات بعد");
      setRecent(
        result.data.map((o) => ({
          id: "#" + o.order_number,
          time: new Date(o.created_at).toLocaleDateString("ar-YE", { timeZone: "Asia/Aden" }),
          customer: o.customer_name,
          amount: String(o.total),
          status: o.status as OrderStatus,
          city: o.city,
          itemsCount: o.order_items.reduce((n, item) => n + item.qty, 0),
        })),
      );
    }
    void load().catch(() => {
      if (alive) setRecentMessage("تعذر الاتصال");
    });
    return () => {
      alive = false;
    };
  }, []);
  const handleTabChange = (tab: NavTabKey) => void navigate({ to: NAV_PATHS[tab] });
  return (
    <div className="min-h-screen bg-background pb-[84px]">
      <DashboardHeader
        onOpenMenu={() => void navigate({ to: "/more" })}
        onPreviewStore={() => window.location.assign("/visit-store")}
      />

      <main className="mx-auto flex max-w-5xl flex-col gap-3 px-3 pt-3 sm:gap-4 sm:px-5 sm:pt-4">
        <WelcomeBanner
          period={period}
          onPeriodChange={setPeriod}
          storeActive={storeActive}
          onToggleStoreActive={async () => {
            if (storeActive === null) return;
            const { data, error } = await supabase.rpc(
              "admin_accept_orders" as never,
              { enabled: !storeActive } as never,
            );
            if (error || typeof data !== "boolean")
              toast.error("تعذر تحديث استقبال الطلبات. تحقق من صلاحية الإعدادات وتحديث القاعدة.");
            else setStoreActive(data);
          }}
        />

        {message && (
          <p role="status" className="text-sm text-muted-foreground">
            {message}
          </p>
        )}
        <KpiAndQuickActions
          stats={currentStats}
          onQuickAction={(label) => {
            if (label === "إضافة منتج") void navigate({ to: "/products/new" });
            else if (label === "إضافة قسم") void navigate({ to: "/categories" });
            else if (label === "إضافة بنر") void navigate({ to: "/banners" });
            else if (label === "إدارة الطلبات") void navigate({ to: "/orders" });
            else if (label === "إدارة المخزون") void navigate({ to: "/inventory" });
            else if (label === "إضافة حساب بنكي") void navigate({ to: "/banks" });
            else if (label === "إعدادات المتجر") void navigate({ to: "/more" });
            else toast(`فتح إجراء: ${label}`);
          }}
          onViewAllActions={() => void navigate({ to: "/more" })}
        />

        <SalesAnalyticsCard period={period} onPeriodChange={setPeriod} stats={currentStats} />

        <RecentOrdersCard
          orders={recent}
          message={recentMessage}
          onSelectOrder={(order) => setSelectedOrder(order)}
          onViewAllOrders={() => void navigate({ to: "/orders" })}
        />
      </main>

      <BottomNav activeTab="home" onTabChange={handleTabChange} />

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-3 sm:items-center"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <h3 className="text-base font-extrabold">تفاصيل الطلب {selectedOrder.id}</h3>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="إغلاق"
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">العميل</dt>
                <dd className="font-bold">{selectedOrder.customer}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">المدينة</dt>
                <dd className="font-semibold">{selectedOrder.city}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">عدد المنتجات</dt>
                <dd className="font-semibold">{selectedOrder.itemsCount} منتجات</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">الوقت</dt>
                <dd className="font-semibold">{selectedOrder.time}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <dt className="font-bold">الإجمالي</dt>
                <dd className="font-extrabold text-primary">{selectedOrder.amount} ريال</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
