import { randomUUID } from "node:crypto";
import { rows, allow, fail, audit } from "./db.mjs";
import { decode, changeStock } from "./tables.mjs";
import { createBackup, deleteBackup } from "./backup.mjs";
async function catalog(db) {
  const [s] = await rows(
    db,
    "SELECT currency,accept_orders FROM store_settings WHERE id=1",
  );
  const products = (
    await rows(db, "SELECT * FROM public_products ORDER BY created_at DESC,id")
  )
    .map(decode)
    .map((p) => ({
      id: p.id,
      title: p.name,
      subtitle: p.model || p.sku,
      sku: p.sku,
      searchBrand: p.brand,
      price: p.price,
      originalPrice: p.original_price,
      category: p.category_id || "",
      image: p.images[0] || "",
      images: p.images,
      inStock: !p.track_inventory || p.stock > 0,
      stock: p.track_inventory ? p.stock : 2147483647,
      trackInventory: Boolean(p.track_inventory),
      section: p.is_new ? "new" : "featured",
      badge: p.featured ? "مميز" : "",
      description: p.description,
      specs: p.specs,
      warranty: p.warranty,
      warrantyDetails: p.warranty_details,
      actionType: "circle-cart",
      currencyLabel: s.currency,
    }));
  const categories = await rows(
    db,
    "SELECT c.id,c.name AS label,c.image_url AS image,c.parent_id AS parentId,c.show_on_home AS showOnHome,c.banner_url AS banner,c.card_color AS cardColor,c.image_scale AS imageScale,c.home_image_scale AS homeImageScale,c.image_x AS imageX,c.image_y AS imageY,(SELECT COUNT(*) FROM public_products p WHERE p.category_id=c.id OR p.category_id IN (SELECT child.id FROM categories child WHERE child.parent_id=c.id AND child.visible=1)) AS productCount FROM categories c WHERE c.visible=1 AND (c.parent_id IS NULL OR EXISTS(SELECT 1 FROM categories parent WHERE parent.id=c.parent_id AND parent.visible=1)) ORDER BY c.sort_order,c.id",
  );
  const banners = await rows(
    db,
    "SELECT id,title,subtitle AS ribbon,image_url AS image FROM banners WHERE active AND home AND (start_date IS NULL OR start_date<=DATE(UTC_TIMESTAMP()+INTERVAL 3 HOUR)) AND (end_date IS NULL OR end_date>=DATE(UTC_TIMESTAMP()+INTERVAL 3 HOUR)) ORDER BY sort_order,id",
  );
  const banks = await rows(
    db,
    "SELECT id,bank_name AS name,beneficiary AS holder,account_number AS number,currency,logo FROM bank_accounts WHERE visible ORDER BY sort_order,id",
  );
  return {
    products,
    categories,
    banners: banners.map((b) => ({ ...b, features: ["", "", ""] })),
    banks,
    currency: s.currency,
    acceptOrders: !!s.accept_orders,
  };
}
async function checkout(ctx, a) {
  const { db, user } = ctx,
    d = a.details_in || {},
    items = a.items_in;
  if (
    !/^[0-9a-f-]{36}$/i.test(a.request_in) ||
    !Array.isArray(items) ||
    !items.length ||
    items.length > 100 ||
    !/^7\d{8}$/.test(d.phone) ||
    ![d.name, d.reference, d.address].every(
      (x) => typeof x === "string" && x.trim(),
    )
  )
    fail("تحقق من بيانات الطلب", 400);
  const lat = d.delivery_lat ?? null, lng = d.delivery_lng ?? null;
  if ((lat === null) !== (lng === null) || (lat !== null &&
      (typeof lat !== "number" || !Number.isFinite(lat) || lat < -90 || lat > 90 ||
       typeof lng !== "number" || !Number.isFinite(lng) || lng < -180 || lng > 180)))
    fail("موقع التوصيل غير صالح", 400);
  await rows(db, "SELECT id FROM users WHERE id=? FOR UPDATE", [user.id]);
  if (
    typeof a.receipt_in !== "string" ||
    a.receipt_in.slice(0, a.receipt_in.lastIndexOf(".")) !==
      user.id + "/" + a.request_in
  )
    fail("ارفع سند هذا الطلب", 400);
  const payload = JSON.stringify({ details: d, items, receipt: a.receipt_in });
  const [old] = await rows(
    db,
    "SELECT payload,order_number FROM checkout_requests WHERE user_id=? AND request_id=? FOR UPDATE",
    [user.id, a.request_in],
  );
  if (old) {
    if (old.payload !== payload) fail("تغيرت بيانات الطلب", 409);
    return old.order_number;
  }
  const [settings] = await rows(
    db,
    "SELECT accept_orders,currency FROM store_settings WHERE id=1 LOCK IN SHARE MODE",
  );
  if (!settings?.accept_orders) fail("المتجر لا يستقبل الطلبات حالياً", 409);
  const [selectedBank] = await rows(
    db,
    "SELECT id,currency,visible FROM bank_accounts WHERE id=? LOCK IN SHARE MODE",
    [d.bank_id ?? null],
  );
  if (!selectedBank?.visible) fail("الحساب البنكي المحدد غير متاح", 409);
  if (selectedBank.currency !== settings.currency)
    fail("عملة الحساب البنكي لا تطابق عملة الطلب", 409);
  const bank = { id: selectedBank.id, currency: settings.currency };
  const [receipt] = await rows(
    db,
    "SELECT path FROM receipt_files WHERE user_id=? AND path=?",
    [user.id, a.receipt_in],
  );
  if (!receipt) fail("يرجى إرفاق سند التحويل", 409);
  const id = randomUUID();
  const order = await rows(
    db,
    "INSERT INTO orders(id,user_id,request_id,customer_name,phone,city,address,notes,transfer_reference,receipt_path,receipt_status,currency,bank_account_id,delivery_lat,delivery_lng) VALUES(?,?,?,?,?,?,?,?,?,?,'pending',?,?,?,?)",
    [
      id,
      user.id,
      a.request_in,
      d.name,
      d.phone,
      d.city || "",
      d.address,
      d.notes || "",
      d.reference,
      a.receipt_in,
      bank.currency,
      bank.id,
      lat,
      lng,
    ],
  );
  await rows(db, "INSERT INTO receipt_reviews(id,order_id,receipt_path,status) VALUES(?,?,?,'pending')", [randomUUID(),id,a.receipt_in]);
  for (const item of [...items].sort((x, y) =>
    String(x.product_id).localeCompare(String(y.product_id)),
  )) {
    if (!Number.isSafeInteger(item.qty) || item.qty < 1 || item.qty > 999999)
      fail("كمية غير صالحة", 400);
    const [p] = await rows(
      db,
      "SELECT * FROM products WHERE active AND id=? FOR UPDATE",
      [item.product_id],
    );
    if (!p) fail("منتج غير متاح", 409);
    if (item.expected_price !== undefined &&
        (typeof item.expected_price !== "number" || !Number.isFinite(item.expected_price) ||
         Math.round(item.expected_price * 100) !== Math.round(Number(p.price) * 100)))
      fail("تغير سعر أحد المنتجات. راجع السلة وحاول مجدداً", 409);
    if (p.track_inventory)
      await changeStock(ctx, p.id, "out", -item.qty, "طلب " + order.insertId);
    await rows(
      db,
      "INSERT INTO order_items(order_id,product_id,name,sku,qty,unit_price,cost_price,image,stock_deducted) VALUES(?,?,?,?,?,?,?,?,?)",
      [
        id,
        p.id,
        p.name,
        p.sku,
        item.qty,
        p.price,
        p.cost_price,
        decode(p).images[0] || "",
        Boolean(p.track_inventory),
      ],
    );
  }
  await rows(
    db,
    "UPDATE orders SET total=(SELECT SUM(qty*unit_price) FROM order_items WHERE order_id=?) WHERE id=?",
    [id, id],
  );
  for (const item of items) {
    await rows(db, "DELETE FROM cart_items WHERE user_id=? AND product_id=? AND variant_label='' AND quantity<=?", [user.id,item.product_id,item.qty]);
    await rows(db, "UPDATE cart_items SET quantity=quantity-?,updated_at=UTC_TIMESTAMP(6) WHERE user_id=? AND product_id=? AND variant_label=''", [item.qty,user.id,item.product_id]);
  }
  await rows(db, "INSERT INTO checkout_requests VALUES(?,?,?,?)", [
    user.id,
    a.request_in,
    payload,
    order.insertId,
  ]);
  await audit(ctx, "orders", id, "INSERT", null, {
    status: "pending",
    receipt_status: "pending",
  });
  return order.insertId;
}
export async function rpc(ctx, name, a = {}) {
  const { db, user } = ctx;
  if (name === "store_catalog") return catalog(db);
  if (!user) fail("سجل الدخول", 401);
  if (["customer_cart", "customer_cart_change", "customer_favorite_change", "customer_cart_merge"].includes(name)) {
    if (ctx.scope !== "customer") fail("جلسة العميل مطلوبة", 403);
    await rows(db, "SELECT id FROM users WHERE id=? FOR UPDATE", [user.id]);
    const validId = value => typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);
    if (name === "customer_cart_change") {
      if (!validId(a.product_id) || !Number.isSafeInteger(a.delta) || Math.abs(a.delta) > 999999 || a.delta === 0)
        fail("بيانات السلة غير صالحة", 400);
      const [existing] = await rows(db, "SELECT quantity FROM cart_items WHERE user_id=? AND product_id=? AND variant_label=''", [user.id, a.product_id]);
      const quantity = (existing?.quantity || 0) + a.delta;
      if (quantity > 0) {
        const [product] = await rows(db, "SELECT stock,track_inventory FROM products WHERE id=? AND active=1", [a.product_id]);
        if (!product || (product.track_inventory && quantity > product.stock) || quantity > 999999)
          fail("الكمية المطلوبة غير متاحة", 409);
        await rows(db, "INSERT INTO cart_items(user_id,product_id,variant_label,quantity) VALUES(?,?,'',?) ON DUPLICATE KEY UPDATE quantity=VALUES(quantity),updated_at=UTC_TIMESTAMP(6)", [user.id,a.product_id,quantity]);
      } else await rows(db, "DELETE FROM cart_items WHERE user_id=? AND product_id=? AND variant_label=''", [user.id,a.product_id]);
    }
    if (name === "customer_favorite_change") {
      if (!validId(a.product_id) || typeof a.enabled !== "boolean") fail("بيانات المفضلة غير صالحة", 400);
      if (a.enabled) {
        const [product] = await rows(db, "SELECT id FROM products WHERE id=? AND active=1", [a.product_id]);
        if (!product) fail("المنتج غير متاح", 409);
        await rows(db, "INSERT IGNORE INTO favorites(user_id,product_id) VALUES(?,?)", [user.id,a.product_id]);
      } else await rows(db, "DELETE FROM favorites WHERE user_id=? AND product_id=?", [user.id,a.product_id]);
    }
    if (name === "customer_cart_merge") {
      if (!validId(a.request_id) || !Array.isArray(a.cart) || !Array.isArray(a.favorites) || a.cart.length > 500 || a.favorites.length > 500)
        fail("بيانات الدمج غير صالحة", 400);
      const [merged] = await rows(db, "SELECT request_id FROM customer_cart_merges WHERE user_id=? AND request_id=?", [user.id,a.request_id]);
      if (!merged) {
        for (const item of a.cart) {
          if (!validId(item.productId) || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 999999 || item.variantLabel)
            fail("بيانات السلة غير صالحة", 400);
          const [product] = await rows(db, "SELECT stock,track_inventory FROM products WHERE id=? AND active=1", [item.productId]);
          if (!product) continue;
          const qty = product.track_inventory ? Math.min(item.quantity,product.stock) : item.quantity;
          if (qty > 0) await rows(db, "INSERT INTO cart_items(user_id,product_id,variant_label,quantity) VALUES(?,?,'',?) ON DUPLICATE KEY UPDATE quantity=GREATEST(quantity,VALUES(quantity)),updated_at=UTC_TIMESTAMP(6)", [user.id,item.productId,qty]);
        }
        for (const id of new Set(a.favorites)) {
          if (!validId(id)) fail("بيانات المفضلة غير صالحة", 400);
          const [product] = await rows(db, "SELECT id FROM products WHERE id=? AND active=1", [id]);
          if (product) await rows(db, "INSERT IGNORE INTO favorites(user_id,product_id) VALUES(?,?)", [user.id,id]);
        }
        await rows(db, "INSERT INTO customer_cart_merges(user_id,request_id) VALUES(?,?)", [user.id,a.request_id]);
      }
    }
    const cart = await rows(db, "SELECT c.product_id AS productId,LEAST(c.quantity,IF(p.track_inventory,p.stock,999999)) AS quantity FROM cart_items c JOIN products p ON p.id=c.product_id AND p.active=1 WHERE c.user_id=? AND c.variant_label='' AND (NOT p.track_inventory OR p.stock>0) ORDER BY c.created_at,c.product_id", [user.id]);
    const favorites = await rows(db, "SELECT f.product_id AS id FROM favorites f JOIN products p ON p.id=f.product_id AND p.active=1 WHERE f.user_id=? ORDER BY f.created_at,f.product_id", [user.id]);
    return {cart, favorites:favorites.map(f => f.id)};
  }
  if (name === "admin_backup_list") {
    allow(ctx, "backup");
    return rows(db, "SELECT b.id,b.filename,b.kind,b.bytes,b.created_at,p.full_name AS creator FROM backups b LEFT JOIN profiles p ON p.id=b.created_by ORDER BY b.created_at DESC,b.id");
  }
  if (name === "admin_backup_create") {
    allow(ctx, "backup");
    const [[lock]] = await db.query("SELECT GET_LOCK('suntree_backup',0) AS acquired");
    if (!lock.acquired) fail("توجد عملية نسخ قيد التنفيذ",409);
    try { return await createBackup(ctx,a.kind,a.section); }
    finally { await db.query("SELECT RELEASE_LOCK('suntree_backup')"); }
  }
  if (name === "admin_backup_delete") {
    allow(ctx, "backup");
    return deleteBackup(ctx,a.id);
  }
  if (name === "customer_checkout") return checkout(ctx, a);
  if (name === "customer_replace_receipt") {
    if (ctx.scope !== "customer") fail("جلسة العميل مطلوبة", 403);
    if (typeof a.order_id !== "string" || typeof a.receipt_path !== "string" ||
        !a.receipt_path.startsWith(user.id + "/")) fail("السند غير صالح", 400);
    const [order] = await rows(db, "SELECT id,receipt_status,status FROM orders WHERE id=? AND user_id=? FOR UPDATE", [a.order_id,user.id]);
    if (!order || order.receipt_status !== "rejected" || order.status !== "pending")
      fail("لا يمكن استبدال هذا السند", 409);
    const [file] = await rows(db, "SELECT path FROM receipt_files WHERE path=? AND user_id=?", [a.receipt_path,user.id]);
    if (!file) fail("يرجى رفع صورة السند", 400);
    const [used] = await rows(db, "SELECT id FROM receipt_reviews WHERE receipt_path=?", [a.receipt_path]);
    if (used) fail("السند مستخدم مسبقاً", 409);
    await rows(db, "INSERT INTO receipt_reviews(id,order_id,receipt_path,status) VALUES(?,?,?,'pending')", [randomUUID(),order.id,a.receipt_path]);
    await rows(db, "UPDATE orders SET receipt_path=?,receipt_status='pending',rejection_reason='' WHERE id=?", [a.receipt_path,order.id]);
    await audit(ctx,"orders",order.id,"UPDATE");
    return true;
  }
  if (name === "admin_receipt_history") {
    allow(ctx, "receipts");
    if (typeof a.order_id !== "string") fail("طلب غير صالح",400);
    return rows(db, "SELECT r.receipt_path,r.status,r.reason,r.submitted_at,r.reviewed_at,p.full_name AS reviewer FROM receipt_reviews r LEFT JOIN profiles p ON p.id=r.reviewed_by WHERE r.order_id=? ORDER BY r.submitted_at DESC,r.id DESC", [a.order_id]);
  }
  if (name === "admin_receipts") {
    allow(ctx, "receipts");
    const page = a.page_in ?? 0;
    if (!Number.isSafeInteger(page) || page < 0 || page > 100000) fail("صفحة غير صالحة",400);
    return rows(db, "SELECT o.id,o.order_number,o.customer_name,o.phone,o.total,o.currency,o.transfer_reference,o.receipt_status,o.receipt_path,o.rejection_reason,b.bank_name,b.beneficiary,r.submitted_at,r.reviewed_at,r.reviewed_by,p.full_name AS reviewer FROM orders o LEFT JOIN bank_accounts b ON b.id=o.bank_account_id LEFT JOIN receipt_reviews r ON r.order_id=o.id AND r.receipt_path=o.receipt_path LEFT JOIN profiles p ON p.id=r.reviewed_by WHERE o.receipt_path<>'' ORDER BY o.created_at DESC,o.id LIMIT 30 OFFSET " + (page*30));
  }
  if (name === "customer_orders") {
    const result = await rows(
      db,
      "SELECT id AS uuid,CAST(order_number AS CHAR) AS id,DATE_FORMAT(created_at+INTERVAL 3 HOUR,'%Y-%m-%d') AS date,status,currency,total,phone,customer_name AS recipient,city,address AS deliveryAddress,notes AS note,receipt_status AS receiptStatus,rejection_reason AS rejectionReason FROM orders WHERE user_id=? ORDER BY created_at DESC",
      [user.id],
    );
    for (const o of result) {
      o.lines = await rows(
        db,
        "SELECT name AS title,sku AS model,qty AS quantity,unit_price AS unitPrice,image FROM order_items WHERE order_id=?",
        [o.uuid],
      );
      o.itemsCount = o.lines.reduce((n, i) => n + i.quantity, 0);
      o.status = {
        pending: "بانتظار التأكيد",
        preparing: "قيد التجهيز",
        shipping: "جاري الشحن",
        completed: "تم التوصيل",
        cancelled: "ملغي",
      }[o.status];
    }
    return result;
  }
  if (name === "has_perm")
    return ctx.perms.has("owner") || ctx.perms.has(a._perm);
  if (name === "admin_catalog" || name === "admin_inventory") {
    const full = name === "admin_catalog";
    allow(ctx, full ? "products" : "inventory");
    const n = a.page_in,
      size = full ? 50 : 25;
    if (!Number.isSafeInteger(n) || n < 0 || n > 1000000) fail();
    return (
      await rows(
        db,
        "SELECT " +
          (full ? "*" : "id,name,sku,stock,min_stock,track_inventory") +
          " FROM products ORDER BY id LIMIT " +
          size +
          " OFFSET " +
          n * size,
      )
    ).map(decode);
  }
  if (name === "admin_accept_orders") {
    allow(ctx, "settings");
    if (typeof a.enabled !== "boolean") fail();
    await rows(db, "UPDATE store_settings SET accept_orders=? WHERE id=1", [
      a.enabled,
    ]);
    await audit(ctx, "store_settings", "1", "UPDATE");
    return a.enabled;
  }
  if (name === "admin_dashboard") {
    allow(ctx, "reports");
    const start = {
      today: "CURDATE()",
      "7d": "CURDATE()-INTERVAL 6 DAY",
      "30d": "CURDATE()-INTERVAL 29 DAY",
      year: "MAKEDATE(YEAR(CURDATE()),1)",
    }[a.period_in];
    if (typeof start !== "string") fail();
    const cond =
      "created_at<=UTC_TIMESTAMP() AND created_at>=(" +
      start.replaceAll("CURDATE()", "DATE(UTC_TIMESTAMP()+INTERVAL 3 HOUR)") +
      ")-INTERVAL 3 HOUR";
    const [summary] = await rows(
      db,
      "SELECT COUNT(*) AS orders,COALESCE(SUM(IF(status='completed',total,0)),0) AS sales FROM orders WHERE " +
        cond,
    );
    summary.points = await rows(
      db,
      "SELECT DATE_FORMAT(created_at+INTERVAL 3 HOUR,'%Y-%m-%d') AS label,SUM(total) AS sales FROM orders WHERE status='completed' AND " +
        cond +
        " GROUP BY label ORDER BY label",
    );
    return summary;
  }
  if (["admin_order_status", "admin_review_receipt"].includes(name)) {
    const review = name === "admin_review_receipt";
    allow(ctx, review ? "receipts" : "orders");
    const [o] = await rows(db, "SELECT * FROM orders WHERE id=? FOR UPDATE", [
      a.order_id_in,
    ]);
    if (!o) fail();
    const next = { ...o };
    const restoreStock = async () => {
      for (const item of await rows(db, "SELECT product_id,qty FROM order_items WHERE order_id=? AND stock_deducted=1 AND product_id IS NOT NULL ORDER BY product_id", [o.id]))
        await changeStock(ctx, item.product_id, "in", item.qty, "إلغاء " + o.order_number);
    };
    if (review) {
      if (
        !["pending", "preparing"].includes(o.status) ||
        !o.receipt_path ||
        o.receipt_status !== "pending" ||
        typeof a.approved !== "boolean" ||
        (!a.approved && (typeof a.reason_in !== "string" || !a.reason_in.trim()))
      )
        fail();
      next.receipt_status = a.approved ? "approved" : "rejected";
      if (!a.approved) {
        next.status = "cancelled";
        await restoreStock();
      }
      await rows(db, "UPDATE receipt_reviews SET status=?,reason=?,reviewed_at=UTC_TIMESTAMP(6),reviewed_by=? WHERE order_id=? AND receipt_path=? AND status='pending'",
        [next.receipt_status,a.approved ? "" : a.reason_in.trim(),user.id,o.id,o.receipt_path]);
      await rows(
        db,
        "UPDATE orders SET receipt_status=?,rejection_reason=?,status=? WHERE id=?",
        [next.receipt_status, a.approved ? "" : a.reason_in.trim(), next.status, o.id],
      );
    } else {
      next.status = a.status_in;
      if (o.status === next.status) return true;
      if (
        !(
          {
            pending: ["preparing", "cancelled"],
            preparing: ["shipping", "cancelled"],
            shipping: ["completed"],
          }[o.status] || []
        ).includes(next.status)
      )
        fail();
      if (["preparing", "shipping"].includes(next.status) &&
          o.receipt_path && o.receipt_status !== "approved")
        fail("يجب اعتماد السند قبل تجهيز الطلب", 409);
      if (next.status === "cancelled") await restoreStock();
      await rows(db, "UPDATE orders SET status=? WHERE id=?", [
        next.status,
        o.id,
      ]);
    }
    await audit(ctx, "orders", o.id, "UPDATE", o, next);
    return true;
  }
  if (name === "admin_move_category") {
    allow(ctx, "categories");
    const list = await rows(
      db,
      "SELECT id FROM categories ORDER BY sort_order,id FOR UPDATE",
    );
    const i = list.findIndex((c) => c.id === a.category_in),
      j = i + a.direction_in;
    if (i < 0 || ![-1, 1].includes(a.direction_in) || !list[j]) fail();
    [list[i], list[j]] = [list[j], list[i]];
    for (const [n, c] of list.entries())
      await rows(db, "UPDATE categories SET sort_order=? WHERE id=?", [
        n + 1,
        c.id,
      ]);
    return true;
  }
  if (name === "admin_employees") {
    allow(ctx, "owner");
    const list = await rows(
      db,
      "SELECT p.id,p.full_name AS name,p.email,r.role FROM profiles p JOIN user_roles r ON p.id=r.user_id",
    );
    for (const e of list)
      e.permissions = (
        await rows(
          db,
          "SELECT permission FROM staff_permissions WHERE user_id=?",
          [e.id],
        )
      ).map((x) => x.permission);
    return list;
  }
  if (name === "admin_set_staff") {
    allow(ctx, "owner");
    const [target] = await rows(
      db,
      "SELECT id FROM users WHERE email=? AND email_confirmed_at IS NOT NULL FOR UPDATE",
      [a.email_in.trim().toLowerCase()],
    );
    if (
      !target ||
      target.id === user.id ||
      (
        await rows(
          db,
          "SELECT id FROM user_roles WHERE user_id=? AND role='admin'",
          [target.id],
        )
      ).length ||
      typeof a.enabled !== "boolean" ||
      !Array.isArray(a.permissions_in) ||
      !a.permissions_in.every((k) =>
        [
          "products",
          "categories",
          "banners",
          "orders",
          "receipts",
          "inventory",
          "banks",
          "reports",
          "settings",
        ].includes(k),
      )
    )
      fail();
    await rows(db, "DELETE FROM staff_permissions WHERE user_id=?", [
      target.id,
    ]);
    await rows(db, "DELETE FROM user_roles WHERE user_id=? AND role='staff'", [
      target.id,
    ]);
    if (a.enabled) {
      await rows(db, "INSERT INTO user_roles(user_id,role) VALUES(?,'staff')", [
        target.id,
      ]);
      for (const k of new Set(a.permissions_in))
        await rows(
          db,
          "INSERT INTO staff_permissions(user_id,permission) VALUES(?,?)",
          [target.id, k],
        );
    }
    await audit(ctx, "staff_permissions", target.id, "UPDATE");
    return true;
  }
  fail("عملية غير متاحة", 404);
}
