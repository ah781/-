import { randomUUID } from "node:crypto";
import { allow, rows, fail, audit, hash } from "./db.mjs";
const fields = {
  products:
    "name sku category_id subcategory brand model price original_price cost_price min_stock track_inventory active images description specs warranty warranty_details featured is_new special seo_title seo_description",
  categories:
    "name english_name parent_id sort_order image_url banner_url card_color show_on_home image_scale home_image_scale image_x image_y icon visible featured description",
  banners:
    "title subtitle button_text link position size sort_order active home start_date end_date image_url style",
  bank_accounts:
    "bank_name beneficiary account_number iban visible sort_order account_name account_type currency logo",
  store_settings:
    "store_name logo_url phone whatsapp address email currency accept_orders low_stock_alerts",
  profiles: "full_name phone city address lat lng",
  delivery_addresses: "name address city phone lat lng is_default",
  user_roles: "",
  staff_permissions: "",
  orders: "",
  stock_movements: "",
};
const perms = {
  products: "products",
  categories: "categories",
  banners: "banners",
  bank_accounts: "banks",
  store_settings: "settings",
  stock_movements: "inventory",
};
const own = {
  profiles: "id",
  user_roles: "user_id",
  staff_permissions: "user_id",
  delivery_addresses: "user_id",
};
export function decode(r) {
  for (const k of ["images", "specs"])
    if (typeof r[k] === "string") r[k] = JSON.parse(r[k]);
  return r;
}
export async function changeStock(ctx, product, type, delta, note) {
  if (
    !Number.isSafeInteger(delta) ||
    Math.abs(delta) > 2147483647 ||
    !(
      (type === "in" && delta > 0) ||
      (type === "out" && delta < 0) ||
      (type === "adjust" && delta >= 0)
    ) ||
    typeof note !== "string" ||
    !note.trim()
  )
    fail("حركة مخزون غير صالحة", 400);
  const [p] = await rows(
    ctx.db,
    "SELECT stock FROM products WHERE id=? FOR UPDATE",
    [product],
  );
  if (!p) fail("المنتج غير موجود", 404);
  const next = type === "adjust" ? delta : p.stock + delta;
  if (next < 0) fail("الكمية غير متاحة", 409);
  const id = randomUUID();
  await rows(
    ctx.db,
    "UPDATE products SET stock=?,updated_at=UTC_TIMESTAMP(6) WHERE id=?",
    [next, product],
  );
  await rows(
    ctx.db,
    "INSERT INTO stock_movements(id,product_id,type,delta,note,created_by) VALUES(?,?,?,?,?,?)",
    [id, product, type, delta, note, ctx.user.id],
  );
  await audit(ctx, "stock_movements", id, "INSERT");
  return [{ id }];
}
export async function query(ctx, q) {
  const { table: t, verb: v, filters = {}, body = {} } = q;
  if (
    !ctx.user ||
    !Object.hasOwn(fields, t) ||
    !["read", "insert", "update", "upsert", "delete"].includes(v)
  )
    fail();
  const names = fields[t].split(" ").filter(Boolean);
  const initialStock = t === "products" && v === "insert" ? (body.initial_stock ?? 0) : 0;
  if (t === "products" && v === "insert") {
    if (!Number.isSafeInteger(initialStock) || initialStock < 0 || initialStock > 2147483647)
      fail("كمية المخزون غير صالحة", 400);
    if (body.track_inventory === false && initialStock !== 0)
      fail("لا يمكن تحديد كمية لمنتج دون تتبع المخزون", 400);
    if (initialStock > 0) allow(ctx, "inventory");
  }
  if (t === "orders") allow(ctx, "orders", "receipts");
  else if (!Object.hasOwn(own, t)) {
    if (
      t === "store_settings" &&
      v === "read" &&
      q.columns === "accept_orders"
    ) {
    } else if (t === "categories" && v === "read" && q.columns === "id,name")
      allow(ctx, "products", "categories");
    else allow(ctx, perms[t]);
  }
  if (v !== "read" && ["user_roles", "staff_permissions", "orders"].includes(t))
    fail();
  const where = [],
    params = [];
  if (own[t]) {
    where.push(own[t] + "=?");
    params.push(ctx.user.id);
  }
  for (const [k, value] of Object.entries(filters)) {
    if (!["id", "user_id", "status"].includes(k)) fail();
    where.push(k + "=?");
    params.push(value);
  }
  const clause = () => (where.length ? " WHERE " + where.join(" AND ") : "");
  if (v === "read") {
    if (t === "stock_movements") fail();
    if (q.since && t === "orders") {
      const d = new Date(q.since);
      if (isNaN(d)) fail();
      where.push("created_at>=?");
      params.push(d);
    }
    if (q.search && t === "orders") {
      where.push("(customer_name LIKE ? OR phone LIKE ? OR order_number=?)");
      params.push(
        "%" + q.search + "%",
        "%" + q.search + "%",
        /^\d+$/.test(q.search) ? q.search : 0,
      );
    }
    const order = (q.sort || []).map(([k, asc]) => {
      if (!["created_at", "id", "sort_order", "name"].includes(k)) fail();
      return k + (asc ? " ASC" : " DESC");
    });
    const limit = Number(q.limit ?? 1000),
      offset = Number(q.offset ?? 0);
    if (
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 5000 ||
      !Number.isSafeInteger(offset) ||
      offset < 0
    )
      fail();
    let cols =
      t === "store_settings" && q.columns === "accept_orders"
        ? "accept_orders"
        : "*";
    if (t === "categories" && q.columns === "id,name") cols = "id,name";
    if (t === "categories" && q.columns !== "id,name") cols = "categories.*,(SELECT COUNT(*) FROM products p WHERE p.category_id=categories.id) AS product_count";
    const result = await rows(
      ctx.db,
      "SELECT " +
        cols +
        " FROM " +
        t +
        clause() +
        (order.length ? " ORDER BY " + order.join(",") : "") +
        " LIMIT " +
        limit +
        " OFFSET " +
        offset,
      params,
    );
    if (t === "orders")
      for (const r of result)
        r.order_items = await rows(
          ctx.db,
          "SELECT name,qty,unit_price FROM order_items WHERE order_id=?",
          [r.id],
        );
    return result.map(decode);
  }
  if (t === "stock_movements") {
    if (v !== "insert") fail();
    return changeStock(ctx, body.product_id, body.type, body.delta, body.note);
  }
  if (
    v === "delete" &&
    !["categories", "banners", "bank_accounts", "delivery_addresses"].includes(
      t,
    )
  )
    fail();
  if (["profiles", "store_settings"].includes(t) && v !== "update") fail();
  if (v === "upsert" && !["categories", "banners"].includes(t)) fail();
  const productRequest = t === "products" && v === "insert" ? body.request_id : null;
  let requestHash;
  if (productRequest) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productRequest))
      fail("طلب الحفظ غير صالح", 400);
    requestHash = hash(JSON.stringify(body));
    await rows(ctx.db, "SELECT id FROM users WHERE id=? FOR UPDATE", [ctx.user.id]);
    const [previous] = await rows(ctx.db,
      "SELECT payload_hash,product_id FROM product_create_requests WHERE user_id=? AND request_id=?",
      [ctx.user.id, productRequest]);
    if (previous) {
      if (!previous.payload_hash.equals(requestHash)) fail("تغيرت بيانات محاولة الحفظ", 409);
      return [{ id: previous.product_id }];
    }
  }
  const id = filters.id ?? (v === "upsert" ? body.id : randomUUID());
  if (
    ["update", "delete"].includes(v) &&
    !filters.id &&
    !(t === "delivery_addresses" && body.is_default === false && v === "update")
  )
    fail();
  if (v === "upsert" && !/^[\da-f-]{36}$/i.test(id)) fail();
  if (t === "categories" && body.parent_id) {
    if (body.parent_id === id) fail("لا يمكن أن يكون القسم أباً لنفسه", 400);
    const [parent] = await rows(ctx.db, "SELECT id,parent_id FROM categories WHERE id=? FOR UPDATE", [body.parent_id]);
    if (!parent || parent.parent_id) fail("اختر قسماً رئيسياً صالحاً", 400);
    const [children] = await rows(ctx.db, "SELECT COUNT(*) AS count FROM categories WHERE parent_id=?", [id]);
    if (Number(children.count) > 0) fail("لا يمكن نقل قسم رئيسي يحتوي على أقسام فرعية", 409);
  }
  const data = {};
  for (const [k, val] of Object.entries(body)) {
    if (["initial_stock", "request_id"].includes(k) && t === "products" && v === "insert") continue;
    if (["id", "user_id", "created_at", "updated_at"].includes(k)) continue;
    if (!names.includes(k)) fail("حقل غير صالح", 400);
    if (k === "track_inventory" && typeof val !== "boolean") fail("إعداد المخزون غير صالح", 400);
    if (t === "categories" && k === "card_color" && (typeof val !== "string" || !/^#[0-9a-f]{6}$/i.test(val))) fail("لون القسم غير صالح", 400);
    if (t === "categories" && ["image_scale", "home_image_scale", "image_x", "image_y"].includes(k) && (typeof val !== "number" || !Number.isFinite(val) || (["image_scale", "home_image_scale"].includes(k) ? val < 0.2 || val > 3 : val < 0 || val > 100))) fail("إعداد الصورة غير صالح", 400);
    if (k === "currency" && !["YER", "SAR", "USD"].includes(val))
      fail("عملة غير صالحة", 400);
    if (["images", "specs"].includes(k) && !Array.isArray(val)) fail();
    data[k] = ["images", "specs"].includes(k) ? JSON.stringify(val) : val;
  }
  if (
    t === "bank_accounts" &&
    ["bank_name", "account_number", "beneficiary"].some(
      (k) => k in body && !String(body[k]).trim(),
    )
  )
    fail("أكمل بيانات البنك", 400);
  if (v === "insert" || v === "upsert") {
    data.id = id;
    if (t === "delivery_addresses") data.user_id = ctx.user.id;
    const keys = Object.keys(data);
    const mutable = keys.filter((k) => k !== "id");
    await rows(
      ctx.db,
      "INSERT INTO " +
        t +
        " (" +
        keys.map((k) => "\x60" + k + "\x60").join(",") +
        ") VALUES (" +
        keys.map(() => "?").join(",") +
        ")" +
        (v === "upsert"
          ? " ON DUPLICATE KEY UPDATE " +
            mutable
              .map((k) => "\x60" + k + "\x60=VALUES(\x60" + k + "\x60)")
              .join(",")
          : ""),
      Object.values(data),
    );
    if (t === "products" && v === "insert" && initialStock > 0)
      await changeStock(ctx, id, "in", initialStock, "الرصيد عند إضافة المنتج");
    if (productRequest)
      await rows(ctx.db, "INSERT INTO product_create_requests(user_id,request_id,payload_hash,product_id) VALUES(?,?,?,?)",
        [ctx.user.id, productRequest, requestHash, id]);
  } else {
    const targets = await rows(
      ctx.db,
      "SELECT id FROM " + t + clause() + " FOR UPDATE",
      params,
    );
    if (!targets.length) {
      if (t === "delivery_addresses" && !filters.id) return [];
      fail("السجل غير موجود", 404);
    }
    if (v === "delete")
      await rows(ctx.db, "DELETE FROM " + t + clause(), params);
    else {
      const keys = Object.keys(data);
      if (!keys.length) fail();
      await rows(
        ctx.db,
        "UPDATE " +
          t +
          " SET " +
          keys.map((k) => "\x60" + k + "\x60=?").join(",") +
          clause(),
        [...Object.values(data), ...params],
      );
    }
  }
  await audit(ctx, t, String(id), v.toUpperCase());
  if (v === "delete" || q.columns !== "*") return [{ id }];
  return (await rows(ctx.db, "SELECT * FROM " + t + " WHERE id=?", [id])).map(
    decode,
  );
}
