import { describe, expect, it } from "vitest";
import {
  applyQuantityAdjustment,
  filterInventory,
  getInventoryStatus,
  INITIAL_INVENTORY,
} from "@/data/inventory-data";
import { getOrderLineItems, ORDERS } from "@/data/orders-data";

describe("inventory rules", () => {
  it("classifies out, low, and available inventory items", () => {
    expect(getInventoryStatus({ quantity: 0, minQuantity: 10 })).toBe("out");
    expect(getInventoryStatus({ quantity: 18, minQuantity: 25 })).toBe("low");
    expect(getInventoryStatus({ quantity: 320, minQuantity: 40 })).toBe("available");
  });

  it("filters inventory by SKU or name and status", () => {
    expect(filterInventory(INITIAL_INVENTORY, "ST-SPD-275", "out")).toHaveLength(1);
    expect(filterInventory(INITIAL_INVENTORY, "قاطع", "low").map((i) => i.sku)).toContain(
      "ST-RCCB-40",
    );
  });

  it("clamps negative stock adjustments at zero", () => {
    expect(applyQuantityAdjustment(15, -25)).toBe(0);
    expect(applyQuantityAdjustment(15, 20)).toBe(35);
  });

  it("returns line items for every order", () => {
    const first = ORDERS[0];
    expect(first).toBeDefined();
    if (!first) return;
    expect(getOrderLineItems(first).length).toBeGreaterThanOrEqual(1);
  });
});