export const DEMO_DISCOUNT_CODE = "SUNTREE10";

export function getDemoDiscountPercent(code: string): number {
  return code.trim().toUpperCase() === DEMO_DISCOUNT_CODE ? 10 : 0;
}

export function calculateCheckoutTotal(subtotal: number, discountPercent: number): number {
  return Number((subtotal * (1 - discountPercent / 100)).toFixed(2));
}

export function canUseCashOnDelivery(completedOrders: number): boolean {
  return completedOrders >= 3;
}
