import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { rpc } from "./rpc.mjs";
import { query } from "./tables.mjs";
import { passwordHash, matches } from "./db.mjs";
// Portable test of the real server handlers. MariaDB installation and locking need a separate server.
const database = new DatabaseSync(":memory:");
database.function("UTC_TIMESTAMP", () => new Date().toISOString());
database.exec(`
CREATE TABLE users(id TEXT PRIMARY KEY);
CREATE TABLE products(id TEXT PRIMARY KEY,name TEXT,sku TEXT,price NUMERIC,cost_price NUMERIC,stock INT CHECK(stock>=0),track_inventory INT DEFAULT 1,active INT,images TEXT,updated_at TEXT);
CREATE TABLE stock_movements(id TEXT,product_id TEXT,type TEXT,delta INT,note TEXT,created_by TEXT);
CREATE TABLE orders(order_number INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT UNIQUE,user_id TEXT,request_id TEXT,customer_name TEXT,phone TEXT,city TEXT,address TEXT,notes TEXT,transfer_reference TEXT,receipt_path TEXT,receipt_status TEXT,currency TEXT,bank_account_id TEXT,delivery_lat NUMERIC,delivery_lng NUMERIC,total NUMERIC,status TEXT DEFAULT 'pending',rejection_reason TEXT);
CREATE TABLE checkout_requests(user_id TEXT,request_id TEXT,payload TEXT,order_number INT, PRIMARY KEY(user_id,request_id));
CREATE TABLE order_items(order_id TEXT,product_id TEXT,name TEXT,sku TEXT,qty INT,unit_price NUMERIC,cost_price NUMERIC,image TEXT,stock_deducted INT DEFAULT 1);
CREATE TABLE activity(actor TEXT,entity TEXT,record_id TEXT,operation TEXT,previous_status TEXT,next_status TEXT,previous_receipt TEXT,next_receipt TEXT);
CREATE TABLE store_settings(id INTEGER,currency TEXT,accept_orders INT);
CREATE TABLE bank_accounts(id TEXT,visible INT,currency TEXT);
CREATE TABLE receipt_files(path TEXT,user_id TEXT);
CREATE TABLE cart_items(user_id TEXT,product_id TEXT,variant_label TEXT,quantity INT,updated_at TEXT);
CREATE TABLE receipt_reviews(id TEXT,order_id TEXT,receipt_path TEXT,status TEXT,reason TEXT,reviewed_at TEXT,reviewed_by TEXT);
`);
const db = {
  async execute(sql, params) {
    const stmt = database.prepare(
      sql
        .replaceAll(" FOR UPDATE", "")
        .replaceAll(" LOCK IN SHARE MODE", "")
        .replaceAll("UTC_TIMESTAMP(6)", "UTC_TIMESTAMP()"),
    );
    if (sql.startsWith("SELECT")) return [stmt.all(...params)];
    const result = stmt.run(...params);
    return [{ insertId: result.lastInsertRowid }];
  },
};
const user = { id: randomUUID() },
  shop = { db, user, perms: new Set() },
  manager = { ...shop, perms: new Set(["owner"]) };
test("passwords require 12 characters and are verified using salted scrypt", async () => {
  await assert.rejects(passwordHash("short"));
  const digest = await passwordHash("suntree-test-only");
  assert.equal(await matches("suntree-test-only", digest), true);
  assert.equal(await matches("wrong", digest), false);
});
test("public users and customers cannot write products, banks or their own roles", async () => {
  for (const ctx of [shop, { ...shop, user: null }])
    for (const table of ["products", "bank_accounts", "user_roles"])
      await assert.rejects(
        query(ctx, { table, verb: "insert", body: { role: "admin" } }),
        { status: 403 },
      );
});
test("checkout, retry, rejection, one-time restock and rollback on unavailable stock", async () => {
  const pid = randomUUID(),
    bid = randomUUID(),
    request = randomUUID(),
    path = user.id + "/" + request + ".png";
  for (const [sql, params] of [
    ["INSERT INTO users VALUES(?)", [user.id]],
    ["INSERT INTO store_settings VALUES(1,'YER',1)", []],
    ["INSERT INTO bank_accounts VALUES(?,1,'YER')", [bid]],
    ["INSERT INTO receipt_files VALUES(?,?)", [path, user.id]],
    ["INSERT INTO products(id,name,sku,price,cost_price,stock,active,images,updated_at) VALUES(?,'Test','T',125,60,1,1,'[]',NULL)", [pid]],
  ])
    await db.execute(sql, params);
  async function tx(work) {
    database.exec("BEGIN");
    try {
      const r = await work();
      database.exec("COMMIT");
      return r;
    } catch (e) {
      database.exec("ROLLBACK");
      throw e;
    }
  }
  const payload = {
    request_in: request,
    details_in: {
      phone: "712345678",
      name: "test",
      address: "test",
      reference: "ref",
      bank_id: bid,
      delivery_lat: 15.3694,
      delivery_lng: 44.1910,
    },
    receipt_in: path,
    items_in: [{ product_id: pid, qty: 1 }],
  };
  const place = (p) => tx(() => rpc(shop, "customer_checkout", p));
  await assert.rejects(place({ ...payload, details_in: { ...payload.details_in, delivery_lat: 91 } }), { status: 400 });
  const number = await place(payload);
  assert.equal(await place(payload), number);
  const order = database.prepare("SELECT * FROM orders").get();
  assert.equal(order.total, 125);
  assert.equal(order.delivery_lat, 15.3694);
  assert.equal(order.delivery_lng, 44.191);
  assert.equal(database.prepare("SELECT stock FROM products").get().stock, 0);
  const second = randomUUID(),
    newPath = user.id + "/" + second + ".png";
  await db.execute("INSERT INTO receipt_files VALUES(?,?)", [newPath, user.id]);
  await assert.rejects(
    place({ ...payload, request_in: second, receipt_in: newPath }),
    { status: 409 },
  );
  assert.equal(database.prepare("SELECT count(*) AS n FROM orders").get().n, 1);
  await assert.rejects(
    place({ ...payload, items_in: [{ product_id: pid, qty: 3 }] }),
    { status: 409 },
  );
  await assert.rejects(
    rpc(shop, "admin_review_receipt", { order_id_in: order.id }),
    { status: 403 },
  );
  await assert.rejects(
    rpc(manager, "admin_review_receipt", {
      order_id_in: order.id,
      approved: false,
      reason_in: "",
    }),
  );
  await tx(() => rpc(manager, "admin_review_receipt", {
    order_id_in: order.id,
    approved: false,
    reason_in: "مبلغ مختلف",
  }));
  const rejected = database.prepare("SELECT status,receipt_status,rejection_reason FROM orders WHERE id=?").get(order.id);
  assert.equal(rejected.status, "cancelled");
  assert.equal(rejected.receipt_status, "rejected");
  assert.equal(rejected.rejection_reason, "مبلغ مختلف");
  await assert.rejects(tx(() => rpc(manager, "admin_review_receipt", {
    order_id_in: order.id, approved: false, reason_in: "مكرر",
  })));
  for (let i = 0; i < 2; i++)
    await tx(() =>
      rpc(manager, "admin_order_status", {
        order_id_in: order.id,
        status_in: "cancelled",
      }),
    );
  assert.equal(database.prepare("SELECT stock FROM products").get().stock, 1);
  assert.equal(
    database.prepare("SELECT COUNT(*) AS n FROM stock_movements").get().n,
    2,
  );
});

test("approved orders progress through shipping and delivery", async () => {
  const id = randomUUID();
  database.prepare("INSERT INTO orders(id,user_id,customer_name,phone,receipt_path,receipt_status,status,total) VALUES(?,?,? ,?,?,'approved','pending',100)").run(id, user.id, "Test", "712345678", "receipt.png");
  for (const next of ["preparing", "shipping", "completed"]) {
    await rpc(manager, "admin_order_status", { order_id_in: id, status_in: next });
    assert.equal(database.prepare("SELECT status FROM orders WHERE id=?").get(id).status, next);
  }
});
