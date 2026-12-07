import type { Product } from "@/data/catalog";

export function normalizeSearch(value: string): string {
  return value.toLowerCase().normalize("NFKC")
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, " ").trim();
}

export function matchesProductSearch(product: Product, query: string): boolean {
  const term = normalizeSearch(query);
  if (!term) return true;
  const fields = [product.title, product.subtitle, product.sku, product.brand, product.searchBrand]
    .filter((value): value is string => typeof value === "string")
    .map(normalizeSearch);
  return term.split(" ").every((word) => fields.some((field) => field.includes(word)));
}
