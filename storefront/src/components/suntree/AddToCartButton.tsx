import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Plus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/context/store";
import type { Product } from "@/data/catalog";
import { flyProductToCart, STORE_MOTION } from "@/lib/motion";

export function AddToCartButton({
  product,
  onAddToCart,
  variantLabel,
  wide = false,
  disabled = false,
}: {
  product: Product;
  onAddToCart: (product: Product) => void | Promise<void>;
  variantLabel?: string;
  wide?: boolean;
  disabled?: boolean;
}) {
  const { cart } = useStore();
  const quantity = cart
    .filter(
      (item) => item.productId === product.id && (item.variantLabel ?? "") === (variantLabel ?? ""),
    )
    .reduce((total, item) => total + item.quantity, 0);
  const [state, setState] = useState<"idle" | "loading" | "success">("idle");
  const pendingQuantity = useRef<number | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const attemptTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (
      state !== "loading" ||
      pendingQuantity.current === null ||
      quantity <= pendingQuantity.current
    )
      return;
    // Confirm the actual cart state change, not the click or an arbitrary delay.
    pendingQuantity.current = null;
    if (attemptTimer.current) clearTimeout(attemptTimer.current);
    setState("success");
    if (button.current) flyProductToCart(product.image, button.current);
  }, [quantity, state, product.image]);
  useEffect(() => {
    if (state !== "success") return;
    const timer = setTimeout(() => setState("idle"), STORE_MOTION.feedbackReset);
    return () => clearTimeout(timer);
  }, [state]);
  useEffect(
    () => () => {
      if (attemptTimer.current) clearTimeout(attemptTimer.current);
    },
    [],
  );

  const add = async () => {
    if (state !== "idle") return;
    pendingQuantity.current = quantity;
    setState("loading");
    attemptTimer.current = setTimeout(() => {
      pendingQuantity.current = null;
      setState("idle");
    }, 5000);
    try {
      await onAddToCart(product);
    } catch {
      pendingQuantity.current = null;
      setState("idle");
    }
  };
  return (
    <Button
      ref={button}
      variant="store"
      size="store"
      type="button"
      disabled={disabled || !product.inStock || state === "loading"}
      aria-busy={state === "loading"}
      data-feedback={state}
      aria-label={
        state === "success"
          ? `تمت إضافة ${product.title}`
          : wide
            ? "أضف إلى السلة"
            : product.inStock
              ? `أضف ${product.title} للسلة`
              : `${product.title} غير متوفر`
      }
      title={state === "success" ? "تمت الإضافة" : "إضافة للسلة"}
      onClick={() => void add()}
      className={
        wide
          ? "cart-add-button product-purchase-primary"
          : `cart-add-button flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${product.inStock ? "action-circle-btn text-primary-foreground" : "bg-muted text-muted-foreground/60"}`
      }
    >
      {state === "loading" ? (
        <Loader2 className="cart-loading-icon h-[18px] w-[18px]" />
      ) : state === "success" ? (
        <Check className="cart-success-icon h-[18px] w-[18px]" strokeWidth={2.5} />
      ) : product.actionType === "circle-plus" ? (
        <Plus className="h-5 w-5" strokeWidth={2.4} />
      ) : (
        <ShoppingCart className="h-[18px] w-[18px]" strokeWidth={2.1} />
      )}
      {wide ? (
        <span>
          {state === "success"
            ? "تمت الإضافة"
            : state === "loading"
              ? "جارٍ الإضافة"
              : "أضف إلى السلة"}
        </span>
      ) : null}
      <span className="sr-only" role="status">
        {state === "success" ? "تمت الإضافة" : state === "loading" ? "جارٍ الإضافة" : ""}
      </span>
    </Button>
  );
}
