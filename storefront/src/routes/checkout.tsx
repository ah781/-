import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SuntreeLogo } from "@/components/suntree/BrandMarks";
import { BottomNav } from "@/components/suntree/BottomNav";
import { CheckoutView } from "@/components/suntree/CheckoutView";
import { useStore } from "@/context/store";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "سنتري SUNTREE | تفاصيل الطلب ومتابعة الشراء" },
      {
        name: "description",
        content:
          "راجع عنوان التوصيل واختر طريقة الدفع وأدخل كود الخصم قبل تأكيد طلبك التجريبي من سنتري.",
      },
      { property: "og:title", content: "سنتري SUNTREE | تفاصيل الطلب" },
      {
        property: "og:description",
        content: "أكمل مراجعة منتجاتك وطريقة الدفع وسند الحوالة في صفحة واحدة.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, cartCount, orders, hasUnreadNotif, setNotifOpen, markNotifRead, checkout } =
    useStore();
  const completedOrders = orders.filter((order) => order.status === "تم التوصيل").length;

  return (
    <div className="min-h-screen bg-surface-canvas">
      <div className="header-ambient-wave relative mx-auto min-h-screen w-full max-w-[430px] overflow-x-clip bg-background sm:imported-shadow-1">
        <header className="flex items-center justify-between px-4 pt-3.5 pb-2">
          <Link to="/" search={{ tab: undefined }} aria-label="العودة للرئيسية - سنتري">
            <SuntreeLogo />
          </Link>
          <Button
            variant="store"
            size="store"
            type="button"
            aria-label="الإشعارات"
            onClick={() => {
              setNotifOpen(true);
              markNotifRead();
            }}
            className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-primary imported-shadow-2"
          >
            <Bell className="h-[22px] w-[22px] fill-primary text-primary" strokeWidth={1.8} />
            {hasUnreadNotif ? (
              <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-primary" />
            ) : null}
          </Button>
        </header>

        <div className="grid grid-cols-[44px_1fr_44px] items-center px-4 py-2">
          <Link
            to="/"
            search={{ tab: "cart" }}
            aria-label="العودة إلى السلة"
            className="store-control flex h-10 w-10 items-center justify-center rounded-full text-primary"
          >
            <ArrowRight className="h-7 w-7" strokeWidth={1.8} />
          </Link>
          <h1 className="text-center text-[22px] font-black text-foreground">تفاصيل الطلب</h1>
          <span />
        </div>

        <main>
          <p className="px-4 text-sm"><Link to="/auth">تسجيل الدخول أو إنشاء حساب لإكمال الشراء</Link></p>
          {import.meta.env['VITE_STOREFRONT_DEMO'] === "1" && <p className="mx-4 rounded-lg bg-amber-50 p-3 text-center text-sm text-amber-900">صفحة تجريبية: لا ترسل حوالة، والطلب غير مفعّل بعد.</p>}
          <CheckoutView
            cart={cart}
            completedOrders={completedOrders}
            onComplete={async (total, itemsCount, details) => {
              await checkout(total, itemsCount, details)
                .then(() => navigate({ to: "/", search: { tab: "orders" } }));
            }}
          />
        </main>

        <BottomNav activeTab="cart" cartCount={cartCount} />
      </div>
    </div>
  );
}
