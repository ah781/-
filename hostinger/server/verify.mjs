// Run with the same private DB_* settings as the deployed app.
import { pool } from "./pool.mjs";
import { rows } from "./db.mjs";
try {
  const [info] = await rows(pool, "SELECT VERSION() AS version");
  const [counts] = await rows(
    pool,
    "SELECT (SELECT COUNT(*) FROM products) AS products,(SELECT COUNT(*) FROM bank_accounts) AS banks,(SELECT COUNT(*) FROM store_settings WHERE id=1) AS settings",
  );
  if (counts.settings !== 1) throw Error("Store settings are missing");
  const columns = await rows(pool, "SHOW COLUMNS FROM public_products");
  if (columns.some((c) => c.Field === "cost_price"))
    throw Error("Public catalog contains a private column");
  console.log({ engine: info.version, ...counts });
} finally {
  await pool.end();
}
