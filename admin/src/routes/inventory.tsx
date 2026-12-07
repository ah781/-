import { createFileRoute } from "@tanstack/react-router";
import { Inventory } from "@/features/inventory/Inventory";
import { pageMeta } from "@/components/products/AdminPage";
export const Route = createFileRoute("/inventory")({
  head: () => pageMeta("إدارة المخزون", "رصيد الأصناف وحركاتها"),
  component: Inventory,
});
