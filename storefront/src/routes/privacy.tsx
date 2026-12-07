import { createFileRoute } from "@tanstack/react-router";
import { LegalView } from "@/components/suntree/LegalView";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "سياسة الخصوصية | سنتري SUNTREE" },
      {
        name: "description",
        content: "تعرّف على كيفية حفظ وحماية بيانات حساب سنتري وعنوانك ومفضلتك وسلتك وطلباتك.",
      },
      { property: "og:title", content: "سياسة الخصوصية | سنتري" },
      { property: "og:description", content: "خصوصية بيانات ملفك وسلتك ومفضلتك وطلباتك في سنتري." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return <LegalView type="privacy" />;
}
