import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import type { CartItem, OrderRecord, OrderLine, Product } from "@/data/catalog";
import { supabase } from "@/integrations/mariadb/client";
import { useAuth } from "./auth";
import { useCatalog } from "./catalog";
export interface OrderDeliveryDetails {
  lines?: OrderLine[];
  city?: string;
  recipient?: string;
  note?: string;
  phone: string;
  deliveryLabel: string;
  deliveryAddress: string;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  bankId?: string;
  reference?: string;
  receipt?: File;
}
function useStoreState() {
  const { user, loading } = useAuth();
  const { products, acceptOrders } = useCatalog();
  const [cart, setCart] = useState<CartItem[]>([]),
    [favorites, setFavorites] = useState<string[]>([]),
    [orders, setOrders] = useState<OrderRecord[]>([]);
  const [notifOpen, setNotifOpen] = useState(false),
    [optionsProduct, setOptionsProduct] = useState<Product | null>(null);
  const [readNotifications, setReadNotifications] = useState<string[]>([]);
  const [scope, setScope] = useState("");
  const scopeKey = user?.id ?? "guest";
  const notificationKey = "suntree-notifications-read-" + scopeKey;
  const notifications = orders.filter((order) => order.status === "ملغي" && order.receiptStatus === "rejected").map((order) => ({
    id: `${order.uuid ?? order.id}:${order.rejectionReason ?? ""}`,
    orderId: order.id,
    reason: order.rejectionReason || "لم يُذكر سبب الرفض.",
  }));
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(notificationKey) ?? "[]");
      setReadNotifications(Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : []);
    } catch { setReadNotifications([]); }
  }, [notificationKey]);
  const sending = useRef(false);
  const attempt = useRef<{ id: string; path: string; signature: string } | null>(null);
  const operations = useRef<Promise<void>>(Promise.resolve());
  const currentScope = useRef(scopeKey);
  currentScope.current = scopeKey;
  const refreshCart = async () => {
    const { data, error } = await supabase.rpc("customer_cart" as never);
    if (error || !data) throw error ?? Error("تعذر تحميل السلة");
    return data as unknown as { cart: CartItem[]; favorites: string[] };
  };
  const applyServerState = (value: { cart: CartItem[]; favorites: string[] }, owner: string) => {
    if (currentScope.current !== owner) return;
    setCart(value.cart);
    setFavorites(value.favorites);
  };
  const changeServerState = (name: string, args: Record<string, unknown>) => {
    const owner = scopeKey;
    operations.current = operations.current.catch(() => {}).then(async () => {
      if (currentScope.current !== owner) return;
      const { data, error } = await supabase.rpc(name as never, args as never);
      if (error || !data) throw error ?? Error("تعذر تحديث السلة");
      applyServerState(data as unknown as { cart: CartItem[]; favorites: string[] }, owner);
    }).catch(() => { toast.error("تعذر تحديث السلة أو المفضلة. حاول مجدداً."); });
  };
  useEffect(() => {
    if (loading) return;
    let active = true;
    setScope("");
    setCart([]);
    setFavorites([]);
    setOrders([]);
    attempt.current = null;
    if (!user) {
      try {
        const raw = JSON.parse(localStorage.getItem("suntree-cart-v2-guest") ?? "{}");
        setCart(Array.isArray(raw.cart) ? raw.cart.filter((x: CartItem) => typeof x.productId === "string" && Number.isInteger(x.quantity) && x.quantity > 0) : []);
        setFavorites(Array.isArray(raw.favorites) ? raw.favorites.filter((x: unknown) => typeof x === "string") : []);
      } catch {}
      setScope("guest");
      return () => { active = false; };
    }
    const owner = user.id;
    async function load() {
      const mergeKey = "suntree-merge-" + owner;
      let requestId = localStorage.getItem(mergeKey);
      if (!requestId) {
        requestId = crypto.randomUUID();
        localStorage.setItem(mergeKey, requestId);
      }
      let guest = { cart: [] as CartItem[], favorites: [] as string[] };
      let legacy = { cart: [] as CartItem[], favorites: [] as string[] };
      try { guest = { ...guest, ...JSON.parse(localStorage.getItem("suntree-cart-v2-guest") ?? "{}") }; } catch {}
      if (!localStorage.getItem("suntree-migrated-" + owner)) {
        try { legacy = { ...legacy, ...JSON.parse(localStorage.getItem("suntree-cart-v2-" + owner) ?? "{}") }; } catch {}
      }
      const validId = (id: unknown): id is string => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id);
      const cart = [...(Array.isArray(guest.cart) ? guest.cart : []), ...(Array.isArray(legacy.cart) ? legacy.cart : [])]
        .filter(i => i && validId(i.productId) && Number.isSafeInteger(i.quantity) && i.quantity > 0 && i.quantity <= 999999 && !i.variantLabel).slice(0,500);
      const favorites = [...new Set([...(Array.isArray(guest.favorites) ? guest.favorites : []), ...(Array.isArray(legacy.favorites) ? legacy.favorites : [])])].filter(validId).slice(0,500);
      const { data, error } = await supabase.rpc("customer_cart_merge" as never, { request_id: requestId, cart, favorites } as never);
      if (error || !data) throw error ?? Error("تعذر دمج السلة");
      if (!active || currentScope.current !== owner) return;
      localStorage.setItem("suntree-migrated-" + owner, "1");
      localStorage.removeItem("suntree-cart-v2-guest");
      localStorage.removeItem("suntree-cart-v2-" + owner);
      localStorage.removeItem(mergeKey);
      applyServerState(data as unknown as { cart: CartItem[]; favorites: string[] }, owner);
      setScope(owner);
    }
    void load().catch(() => { if (active) toast.error("تعذرت مزامنة السلة. أعد تحميل الصفحة للمحاولة."); });
    return () => { active = false; };
  }, [scopeKey, loading]);
  useEffect(() => {
    if (scope !== "guest" || scopeKey !== "guest" || loading) return;
    try { localStorage.setItem("suntree-cart-v2-guest", JSON.stringify({ cart, favorites })); } catch {}
  }, [cart, favorites, scope, scopeKey, loading]);
  useEffect(() => {
    if (!user || scope !== user.id) return;
    const owner = user.id;
    const sync = () => {
      operations.current = operations.current.catch(() => {}).then(async () => {
        if (currentScope.current !== owner || document.visibilityState === "hidden") return;
        applyServerState(await refreshCart(), owner);
      }).catch(() => {});
    };
    const timer = window.setInterval(sync, 60000);
    window.addEventListener("focus", sync);
    return () => { clearInterval(timer); window.removeEventListener("focus", sync); };
  }, [user?.id, scope]);
  useEffect(() => {
    let active = true;
    if (!user) return;
    async function load() {
      const { data, error } = await supabase.rpc("customer_orders" as never);
      if (error) throw error;
      if (active) setOrders(data as unknown as OrderRecord[]);
    }
    void load().catch(() => toast.error("تعذر تحميل الطلبات"));
    const refresh = () => { if (document.visibilityState === "visible") void load().catch(() => {}); };
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [user?.id]);
  const addToCart = (p: Product, variantLabel?: string) => {
    if (!p.inStock || loading || scope !== scopeKey) return;
    if (variantLabel) {
      toast.error("خيارات المنتج غير مفعلة حالياً");
      return;
    }
    if (user) {
      changeServerState("customer_cart_change", { product_id: p.id, delta: 1 });
      return;
    }
    setCart((items) => {
      const old = items.find((i) => i.productId === p.id);
      if ((old?.quantity ?? 0) >= (p.stock ?? 0)) {
        toast.error("الكمية المطلوبة غير متاحة");
        return items;
      }
      return old
        ? items.map((i) => (i.productId === p.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...items, { productId: p.id, quantity: 1 }];
    });
  };
  const updateCartQty = (index: number, delta: number) => {
    if (user) {
      const item = cart[index];
      if (item) changeServerState("customer_cart_change", { product_id: item.productId, delta });
      return;
    }
    setCart((items) =>
      items.flatMap((i, k) => {
        if (k !== index) return [i];
        const qty = i.quantity + delta;
        const p = products.find((p) => p.id === i.productId);
        return qty <= 0
          ? []
          : [{ ...i, quantity: Math.min(qty, p?.stock ?? 0) }].filter((x) => x.quantity > 0);
      }),
    );
  };
  const checkout = async (_total: number, _count: number, details?: OrderDeliveryDetails) => {
    if (!user) throw Error("سجّل الدخول لإرسال الطلب");
    if (sending.current) throw Error("جارٍ إرسال الطلب");
    if (!acceptOrders) throw Error("المتجر لا يستقبل الطلبات حالياً");
    if (!cart.length) throw Error("السلة فارغة");
    if (!details?.bankId) throw Error("يرجى اختيار حساب بنكي");
    if (!details.reference?.trim()) throw Error("يرجى إدخال رقم الحوالة");
    if (!details.receipt) throw Error("يرجى إرفاق سند التحويل");
    const receipt = details.receipt;
    if (!["image/png", "image/jpeg", "image/webp"].includes(receipt.type) || receipt.size > 5242880)
      throw Error("اختر صورة PNG أو JPEG أو WebP بحجم 5 ميجابايت أو أقل");
    sending.current = true;
    try {
      await operations.current;
      const latest = await supabase.rpc("store_catalog" as never) as unknown as {
        data: { acceptOrders: boolean; currency: string; banks: Array<{id:string;currency:string}>; products: Product[] } | null;
        error: unknown;
      };
      if (latest.error || !latest.data) throw Error("تعذر تحديث إعدادات الدفع والمنتجات");
      const catalog = latest.data;
      if (!catalog.acceptOrders) throw Error("المتجر لا يستقبل الطلبات حالياً");
      const bank = catalog.banks.find(b => b.id === details.bankId);
      if (!bank) throw Error("الحساب البنكي المحدد غير متاح");
      if (bank.currency !== catalog.currency) throw Error("عملة الحساب البنكي لا تطابق عملة الطلب");
      for (const item of cart) {
        const old = products.find(p => p.id === item.productId);
        const current = catalog.products.find(p => p.id === item.productId);
        if (!current?.inStock || item.quantity > (current.stock ?? 0)) throw Error("الكمية المطلوبة لم تعد متاحة");
        if (!old || current.price !== old.price) throw Error("تغير سعر أحد المنتجات. راجع السلة وحاول مجدداً.");
      }
      const info = {
        name: details.recipient,
        phone: details.phone,
        city: details.city,
        address: details.deliveryAddress,
        notes: details.note,
        reference: details.reference,
        bank_id: details.bankId,
        delivery_lat: details.deliveryLat ?? null,
        delivery_lng: details.deliveryLng ?? null,
      };
      const items = cart.map((i) => ({ product_id: i.productId, qty: i.quantity, expected_price: products.find(p => p.id === i.productId)?.price }));
      const digest = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", await receipt.arrayBuffer())),
      )
        .map((x) => x.toString(16).padStart(2, "0"))
        .join("");
      const signature = JSON.stringify({ info, items, digest });
      if (!attempt.current) {
        try {
          const saved = JSON.parse(sessionStorage.getItem("suntree-checkout-" + user.id) ?? "null");
          if (saved?.signature === signature) attempt.current = saved;
        } catch {}
      }
      if (!attempt.current || attempt.current.signature !== signature) {
        const id = crypto.randomUUID();
        attempt.current = {
          id,
          signature,
          path:
            user.id +
            "/" +
            id +
            "." +
            (receipt.type === "image/png" ? "png" : receipt.type === "image/webp" ? "webp" : "jpg"),
        };
      }
      const current = attempt.current;
      sessionStorage.setItem("suntree-checkout-" + user.id, JSON.stringify(current));
      const uploaded = await supabase.storage
        .from("receipts")
        .upload(current.path, receipt, { upsert: false, contentType: receipt.type });
      // A retry can reuse an upload only when the immutable filename and content hash match this attempt.
      if (
        uploaded.error &&
        String((uploaded.error as { statusCode?: string }).statusCode) !== "409" &&
        (uploaded.error as { error?: string }).error !== "Duplicate"
      )
        throw uploaded.error;
      const result = await supabase.rpc(
        "customer_checkout" as never,
        {
          request_in: current.id,
          details_in: info,
          items_in: items,
          receipt_in: current.path,
        } as never,
      );
      if (result.error) throw result.error;
      const loaded = await supabase.rpc("customer_orders" as never);
      if (!loaded.error) setOrders(loaded.data as unknown as OrderRecord[]);
      await operations.current;
      try { applyServerState(await refreshCart(), user.id); } catch { toast.error("تعذر تحديث السلة بعد الطلب."); }
      attempt.current = null;
      sessionStorage.removeItem("suntree-checkout-" + user.id);
      toast.success("تم تسجيل طلبك بانتظار التأكيد");
      return {
        id: String(result.data),
        date: "اليوم",
        status: "بانتظار التأكيد",
        itemsCount: _count,
        total: _total,
      } as OrderRecord;
    } finally {
      sending.current = false;
    }
  };
  const replaceReceipt = async (orderId: string, file: File) => {
    if (!user) throw Error("يرجى تسجيل الدخول");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5242880)
      throw Error("اختر صورة PNG أو JPEG أو WebP بحجم 5 ميجابايت أو أقل");
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = user.id + "/" + crypto.randomUUID() + "." + extension;
    const uploaded = await supabase.storage.from("receipts").upload(path, file);
    if (uploaded.error) throw Error("تعذر رفع صورة السند");
    const result = await supabase.rpc("customer_replace_receipt" as never, { order_id: orderId, receipt_path: path } as never);
    if (result.error) throw result.error;
    const updated = await supabase.rpc("customer_orders" as never);
    if (updated.error) throw updated.error;
    setOrders(updated.data as unknown as OrderRecord[]);
  };
  return {
    replaceReceipt,
    cart,
    cartCount: useMemo(() => cart.reduce((n, i) => n + i.quantity, 0), [cart]),
    favorites,
    orders,
    notifications,
    hasUnreadNotif: notifications.some((item) => !readNotifications.includes(item.id)),
    notifOpen,
    optionsProduct,
    setNotifOpen,
    markNotifRead: () => {
      const ids = [...new Set([...readNotifications, ...notifications.map((item) => item.id)])];
      setReadNotifications(ids);
      try { localStorage.setItem(notificationKey, JSON.stringify(ids)); } catch {}
    },
    setOptionsProduct,
    addToCart,
    updateCartQty,
    removeCartItem: (index: number) => {
      const item = cart[index];
      if (user && item) changeServerState("customer_cart_change", { product_id: item.productId, delta: -item.quantity });
      else setCart((items) => items.filter((_, k) => k !== index));
    },
    toggleFavorite: (id: string) => {
      if (user) changeServerState("customer_favorite_change", { product_id: id, enabled: !favorites.includes(id) });
      else setFavorites((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
    },
    checkout,
  };
}
const Context = createContext<ReturnType<typeof useStoreState> | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const state = useStoreState();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export function useStore() {
  const state = useContext(Context);
  if (!state) throw Error("Missing store provider");
  return state;
}
