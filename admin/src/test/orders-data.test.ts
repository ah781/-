import { describe, expect, it } from "vitest";
import {
  ORDERS,
  ORDER_STATUS_COUNTS,
  filterOrders,
  type OrdersQuery,
} from "@/data/orders-data";

const BASE: Omit<OrdersQuery, "query"> = {
  status: "all",
  city: null,
  bigOnly: false,
};

describe("Orders page data", () => {
  it("holds 286 orders split across the five statuses shown on the page", () => {
    expect(ORDERS).toHaveLength(286);
    expect(ORDER_STATUS_COUNTS).toEqual({
      pending: 42,
      preparing: 36,
      shipping: 28,
      completed: 168,
      cancelled: 12,
    });
  });

  it("shows the five designed orders first, in order", () => {
    expect(
      ORDERS.slice(0, 5).map((order) => [
        order.id,
        order.customer,
        order.amount,
        order.items,
        order.status,
      ]),
    ).toEqual([
      ["#10458", "محمد عبدالله", 5000, 3, "pending"],
      ["#10457", "فاطمة علي", 2350, 2, "preparing"],
      ["#10456", "سالم أحمد", 1200, 4, "shipping"],
      ["#10455", "أم محمد", 3780, 5, "completed"],
      ["#10454", "علي الحداد", 595, 1, "cancelled"],
    ]);
  });

  it("searches by customer name, order number and phone", () => {
    expect(filterOrders(ORDERS, { ...BASE, query: "فاطمة" }).map((o) => o.id)).toEqual([
      "#10457",
    ]);
    expect(filterOrders(ORDERS, { ...BASE, query: "10457" }).map((o) => o.id)).toEqual([
      "#10457",
    ]);
    expect(filterOrders(ORDERS, { ...BASE, query: "770555" }).map((o) => o.id)).toEqual([
      "#10456",
    ]);
  });

  it("keeps every order visible when the search box is empty", () => {
    expect(filterOrders(ORDERS, { ...BASE, query: "   " })).toHaveLength(286);
  });

  it("filters by status and by city", () => {
    expect(filterOrders(ORDERS, { ...BASE, query: "", status: "pending" })).toHaveLength(42);
    const riyadh = filterOrders(ORDERS, { ...BASE, query: "", city: "الرياض" });
    expect(riyadh.length).toBeGreaterThan(0);
    expect(riyadh.every((order) => order.city === "الرياض")).toBe(true);
  });

  it("keeps only orders above 3,000 real when the big-orders toggle is on", () => {
    const big = filterOrders(ORDERS, { ...BASE, query: "", bigOnly: true });
    expect(big.length).toBeGreaterThan(0);
    expect(big.every((order) => order.amount > 3000)).toBe(true);
  });
});
