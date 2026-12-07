import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { Heart, SlidersHorizontal } from "lucide-react";
import type { Product } from "@/data/catalog";
import { ProductBrandBadge } from "./BrandMarks";
import { AddToCartButton } from "./AddToCartButton";
import { MotionImage } from "./MotionImage";

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onOpenOptions: (product: Product) => void;
}

export function ProductCard({
  product,
  isFavorite,
  onToggleFavorite,
  onAddToCart,
  onOpenOptions,
}: ProductCardProps) {
  const formattedPrice = product.price.toFixed(2);

  return (
    <article className="premium-product-card product-card-surface flex flex-col justify-between rounded-[22px] p-3">
      <div>
        {/* Top row: Badge (right) & Heart (left) */}
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-primary-soft-foreground">
            {product.badge}
          </span>
          <Button
            variant="store"
            size="store"
            type="button"
            aria-label={isFavorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
            aria-pressed={isFavorite}
            onClick={() => onToggleFavorite(product.id)}
            className="favorite-button flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground"
          >
            <Heart
              className={`h-[18px] w-[18px] transition-colors ${
                isFavorite ? "fill-brand-red text-brand-red" : "text-muted-foreground"
              }`}
              strokeWidth={1.8}
            />
          </Button>
        </div>

        {/* Product Image */}
        <Link to="/product/$productId" params={{ productId: product.id }} className="block">
          <div className="product-image-frame my-2 flex aspect-square w-full items-center justify-center overflow-hidden bg-white">
            <MotionImage
              src={product.image.startsWith("/media/") ? product.image + "?size=thumbnail" : product.image}
              alt={product.title}
              className="product-card-image h-[80%] w-[80%] object-contain"
              loading="lazy"
            />
          </div>

          {/* Optional Brand Logo (Image 2 cards: liper, CROWN, CNC) */}
          {product.brand ? (
            <div className="mb-1.5 flex justify-start">
              <ProductBrandBadge brand={product.brand} />
            </div>
          ) : null}

          {/* Title & Subtitle */}
          <h3
            className={`product-card-title line-clamp-2 text-right text-[13.5px] leading-[1.35] font-bold text-foreground ${
              product.subtitle ? "" : "min-h-[2.45rem]"
            }`}
          >
            {product.title}
          </h3>

          {product.subtitle ? (
            <p
              className="font-latin mt-0.5 text-right text-[11.5px] font-medium text-muted-foreground"
              dir="ltr"
            >
              {product.subtitle}
            </p>
          ) : null}
        </Link>
      </div>

      {/* Bottom price & action */}
      <div className="mt-2.5">
        {!product.inStock ? (
          <div className="mb-1.5 flex justify-start">
            <span className="rounded-full border border-danger-border bg-danger-soft px-2.5 py-0.5 text-[10.5px] font-bold text-danger-foreground">
              غير متوفر
            </span>
          </div>
        ) : <p className="mb-1.5 text-[11px] font-bold text-primary">متوفر</p>}

        <div className="flex items-baseline justify-start gap-1 text-primary">
          <span className="font-latin text-[17px] font-extrabold ">{formattedPrice}</span>
          <span className="text-[13.5px] font-bold">{product.currencyLabel}</span>
        </div>
        {product.originalPrice != null && product.originalPrice > product.price && (
          <p className="text-xs text-muted-foreground">السعر السابق: <del className="font-latin">{product.originalPrice.toFixed(2)} {product.currencyLabel}</del></p>
        )}

        <div className="mt-2.5 flex justify-end">
          {product.actionType === "circle-options" ? (
            <Button
              variant="store"
              size="store"
              type="button"
              disabled={!product.inStock}
              aria-label={
                product.inStock ? `اختر مواصفات ${product.title}` : `${product.title} غير متوفر`
              }
              onClick={() => onOpenOptions(product)}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-95 ${
                product.inStock
                  ? "action-circle-btn text-primary-foreground"
                  : "cursor-not-allowed bg-muted text-muted-foreground/60"
              }`}
            >
              <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={2.1} />
            </Button>
          ) : (
            <AddToCartButton product={product} onAddToCart={onAddToCart} />
          )}
        </div>
      </div>
    </article>
  );
}
