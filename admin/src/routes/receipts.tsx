import { createFileRoute } from "@tanstack/react-router";
import { ReceiptsPage } from "@/features/orders/ReceiptsPage";

export const Route = createFileRoute("/receipts")({
  component: ReceiptsPage,
});
