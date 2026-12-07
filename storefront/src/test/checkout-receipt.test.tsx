import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CheckoutView } from "@/components/suntree/CheckoutView";

vi.mock("@/context/auth", () => ({ useAuth: () => ({ user: { id: "customer" }, profile: { full_name: "عميل", phone: "+967712345678", address: "العنوان", city: "صنعاء" } }) }));
vi.mock("@/context/catalog", () => ({ useCatalog: () => ({
  ALL_CATALOG_PRODUCTS: [{ id: "product", title: "منتج", price: 100, currencyLabel: "YER", image: "", inStock: true }],
  banks: [{ id: "bank", name: "بنك", holder: "المستفيد", number: "123", currency: "YER", logo: "" }],
  acceptOrders: true, currency: "YER",
}) }));
vi.mock("@/hooks/useSavedLocations", () => ({ useSavedLocations: () => ({ locations: [], selectedLocation: null, saving: false, addLocation: vi.fn(), selectLocation: vi.fn(), deleteLocation: vi.fn() }) }));
vi.mock("@/components/suntree/LocationPickerDialog", () => ({ LocationPickerDialog: () => null }));

describe("receipt checkout", () => {
  it("submits the selected receipt with a local nine-digit phone number", async () => {
    const onComplete = vi.fn().mockResolvedValue(undefined);
    render(<CheckoutView cart={[{ productId: "product", quantity: 1 }]} completedOrders={0} onComplete={onComplete} />);
    fireEvent.click(screen.getByRole("button", { name: "تنفيذ الطلب" }));
    fireEvent.change(screen.getByLabelText("رقم الإيداع أو الحوالة"), { target: { value: "123" } });
    const receipt = new File(["receipt"], "receipt.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("اختيار ملف سند الحوالة"), { target: { files: [receipt] } });
    fireEvent.click(screen.getByRole("button", { name: "لقد قمت بالدفع" }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledWith(100, 1, expect.objectContaining({ phone: "712345678", receipt, bankId: "bank" })));
  });
});
