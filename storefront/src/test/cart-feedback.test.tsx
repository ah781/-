import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CartItem } from "@/data/catalog";
import type { Product } from "@/data/catalog";
const product:Product={id:"fixture",title:"اختبار",price:10,currencyLabel:"YER",image:"",category:"breakers",section:"new",badge:"",actionType:"circle-cart",inStock:true,stock:2};
import { AddToCartButton } from "@/components/suntree/AddToCartButton";

let cart: CartItem[] = [];
vi.mock("@/context/store", () => ({ useStore: () => ({ cart }) }));
vi.mock("@/lib/motion", () => ({
  STORE_MOTION: { feedbackReset: 1500 },
  flyProductToCart: vi.fn(),
}));

afterEach(() => {
  cleanup();
  cart = [];
  vi.useRealTimers();
});
describe("Add-to-cart confirmation", () => {
  it("waits for an actual cart increase before success and resets after 1.5 seconds", async () => {
    vi.useFakeTimers();
    const add = vi.fn();
    const view = render(<AddToCartButton product={product} onAddToCart={add} />);
    await act(async () => fireEvent.click(view.getByRole("button")));
    expect(add).toHaveBeenCalledOnce();
    expect(view.getByRole("button").getAttribute("data-feedback")).toBe("loading");
    cart = [{ productId: product.id, quantity: 1 }];
    view.rerender(<AddToCartButton product={product} onAddToCart={add} />);
    expect(view.getByRole("button").getAttribute("data-feedback")).toBe("success");
    act(() => vi.advanceTimersByTime(1499));
    expect(view.getByRole("button").getAttribute("data-feedback")).toBe("success");
    act(() => vi.advanceTimersByTime(1));
    expect(view.getByRole("button").getAttribute("data-feedback")).toBe("idle");
  });
  it("does not show success when addition fails", async () => {
    const view = render(
      <AddToCartButton
        product={product}
        onAddToCart={() => Promise.reject(new Error("Rejected"))}
      />,
    );
    await act(async () => fireEvent.click(view.getByRole("button")));
    expect(view.getByRole("button").getAttribute("data-feedback")).toBe("idle");
    expect(cart).toEqual([]);
  });
});
