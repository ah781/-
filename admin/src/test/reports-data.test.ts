import { describe, expect, it } from "vitest";
import { getReportStats, REPORT_STATUSES, TOP_PRODUCTS } from "@/data/reports-data";

describe("demo reports", () => {
  it("shows the reference monthly sales, profits and orders", () => {
    const stats = getReportStats("30d");
    expect(stats.totalSales).toBe("152,430");
    expect(stats.profit).toBe("48,320");
    expect(stats.totalOrders).toBe("286");
    expect(stats.average).toBe(533);
  });
  it("keeps order status totals consistent", () => {
    expect(REPORT_STATUSES.reduce((total, status) => total + status.value, 0)).toBe(286);
  });
  it("shows the top product sales from the reference", () => {
    expect(TOP_PRODUCTS.map(product => product.sold)).toEqual([45, 38, 27]);
    expect(TOP_PRODUCTS.map(product => product.revenue)).toEqual([28500, 11400, 6750]);
  });
  it("changes metrics when selecting another period", () => {
    expect(getReportStats("today").totalSales).toBe("8,550");
    expect(getReportStats("7d").totalOrders).toBe("74");
  });
});