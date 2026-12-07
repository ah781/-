import { createFileRoute } from "@tanstack/react-router";
import { LegalView } from "@/components/suntree/LegalView";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "الشروط والأحكام | سنتري SUNTREE" },
      {
        name: "description",
        content:
          "اطلع على شروط استخدام متجر سنتري وإنشاء الحساب وإدخال بيانات التوصيل وإتمام الطلبات التجريبية.",
      },
      { property: "og:title", content: "الشروط والأحكام | سنتري" },
      { property: "og:description", content: "الشروط الأساسية لاستخدام حساب ومتجر سنتري." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return <LegalView type="terms" />;
}
