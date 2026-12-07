import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pool } from "./pool.mjs";
import { query } from "./tables.mjs";

const db = await pool.getConnection();
try {
  await db.beginTransaction();
  const [[owner]] = await db.query("SELECT user_id FROM user_roles WHERE role='admin' LIMIT 1");
  if (!owner) throw Error("No admin account available for rollback test");
  const id = randomUUID();
  const ctx = { db, user: { id: owner.user_id }, perms: new Set(["owner"]), afterCommit: [] };
  await query(ctx, { table:"categories", verb:"upsert", body:{id,name:"temporary-test", parent_id:null, image_url:"", banner_url:"", card_color:"#E8F8EC", show_on_home:true, image_scale:2.5, home_image_scale:1.15, image_x:45, image_y:60, visible:true, sort_order:7} });
  const result = await query(ctx, { table:"categories", verb:"read", filters:{id} });
  assert.equal(result.length, 1);
  assert.equal(result[0].card_color, "#E8F8EC");
  assert.equal(Number(result[0].image_scale), 2.5);
  assert.equal(Number(result[0].home_image_scale), 1.15);
  await assert.rejects(() => query(ctx, { table:"categories", verb:"upsert", body:{id,home_image_scale:3.01} }));
  assert.equal(Number(result[0].image_x), 45);
  assert.equal(Number(result[0].product_count), 0);
  console.log("Category create/read passed; rolling back test transaction.");
} finally {
  await db.rollback();
  db.release();
  await pool.end();
}
