import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SuntreeLogo } from "@/components/suntree/BrandMarks";
import { AuthView } from "@/components/suntree/AuthView";
import { BottomNav } from "@/components/suntree/BottomNav";
import { useStore } from "@/context/store";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول أو إنشاء حساب | سنتري SUNTREE" },
      {
        name: "description",
        content:
          "سجّل الدخول إلى حساب سنتري أو أنشئ حساباً جديداً لحفظ طلباتك ومفضلتك وعنوان التوصيل.",
      },
      { property: "og:title", content: "حساب سنتري | تسجيل الدخول وإنشاء حساب" },
      {
        property: "og:description",
        content: "احفظ مشترياتك ومفضلتك وبيانات التوصيل بأمان في حساب سنتري.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { cartCount } = useStore();
  return (
    <div className="min-h-screen bg-surface-canvas">
      <div className="auth-page categories-ambient-bg mx-auto min-h-screen w-full max-w-[430px] bg-background sm:imported-shadow-1">
        <header className="grid grid-cols-[44px_1fr_44px] items-center px-4 pt-4 pb-3">
          <Link
            to="/"
            search={{ tab: undefined }}
            aria-label="العودة للرئيسية"
            className="store-control flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-primary imported-shadow-2"
          >
            <ArrowRight className="h-5 w-5" />
          </Link>
          <Link
            to="/"
            search={{ tab: undefined }}
            aria-label="سنتري - الرئيسية"
            className="justify-self-center"
          >
            <SuntreeLogo />
          </Link>
          <span />
        </header>
        <main>
          <AuthView />
        </main>
        <BottomNav activeTab="account" cartCount={cartCount} />
      </div>
    </div>
  );
}
