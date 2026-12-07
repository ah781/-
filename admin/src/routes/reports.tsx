import { createFileRoute } from "@tanstack/react-router";
import { Reports } from "@/features/dashboard/Reports";
import { pageMeta } from "@/components/products/AdminPage";
export const Route = createFileRoute("/reports")({
  head: () => pageMeta("التقارير", "مبيعات المتجر"),
  component: Reports,
});
