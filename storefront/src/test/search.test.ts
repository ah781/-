import { describe, expect, it } from "vitest";
import { matchesProductSearch, normalizeSearch } from "@/lib/search";
import type { Product } from "@/data/catalog";

const product = {
  title: "إضاءة كهربائية",
  subtitle: "Model-123",
  sku: "SKU-456",
  brand: "liper",
  searchBrand: "SUNTREE",
} as Product;

describe("store search", () => {
  it("matches Arabic spelling and diacritics", () => {
    expect(matchesProductSearch(product, "اضاءَة")).toBe(true);
    expect(normalizeSearch("علَى")).toBe("علي");
  });

  it("finds model, SKU, brand, and Arabic numerals", () => {
    expect(matchesProductSearch(product, "MODEL-١٢٣")).toBe(true);
    expect(matchesProductSearch(product, "sku-456")).toBe(true);
    expect(matchesProductSearch(product, "LIPER")).toBe(true);
    expect(matchesProductSearch(product, "missing")).toBe(false);
    expect(matchesProductSearch(product, "  ")).toBe(true);
  });

  it("matches words across fields in any order", () => {
    expect(matchesProductSearch(product, "١٢٣ اضاءة liper")).toBe(true);
    expect(matchesProductSearch(product, "suntree ٤٥٦")).toBe(true);
    expect(matchesProductSearch(product, "اضاءة missing")).toBe(false);
  });
});
