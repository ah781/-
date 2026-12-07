import { createFileRoute } from "@tanstack/react-router";
import { LiveOrders } from "@/features/orders/OrdersPage";
export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { title: "الطلبات | لوحة تحكم سنتري" },
      {
        name: "description",
        content: "إدارة ومتابعة جميع طلبات عملاء متجر سنتري: البحث والفرز والتصفية وتصدير الطلبات.",
      },
      { property: "og:title", content: "الطلبات | لوحة تحكم سنتري" },
      {
        property: "og:description",
        content: "إدارة ومتابعة جميع طلبات عملاء متجر سنتري: البحث والفرز والتصفية وتصدير الطلبات.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LiveOrders,
});
