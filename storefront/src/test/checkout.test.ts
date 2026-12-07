import { describe, expect, it } from "vitest";
import {
  calculateCheckoutTotal,
  canUseCashOnDelivery,
  getDemoDiscountPercent,
} from "@/lib/checkout";

describe("checkout rules", () => {
  it("applies exactly 10% for the demo SUNTREE10 code", () => {
    expect(getDemoDiscountPercent(" suntree10 ")).toBe(10);
    expect(calculateCheckoutTotal(804.76, 10)).toBe(724.28);
  });

  it("does not discount an unknown or empty code", () => {
    expect(getDemoDiscountPercent("UNKNOWN")).toBe(0);
    expect(getDemoDiscountPercent("")).toBe(0);
  });

  it("allows cash on delivery only after three completed orders", () => {
    expect(canUseCashOnDelivery(2)).toBe(false);
    expect(canUseCashOnDelivery(3)).toBe(true);
  });
});
