import PG from "embedded-postgres";
import sqlClient from "postgres";
import fs from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const password = randomUUID(),
  port = 54379;
const databaseDir = "/tmp/suntree-pg-" + randomUUID();
const pg = new PG({
  databaseDir,
  user: "postgres",
  password,
  port,
  persistent: false,
  autoRehydrateSymlinks: true,
  onLog: console.log,
  onError: console.error,
});
await pg.initialise();
fs.appendFileSync(databaseDir + "/postgresql.conf", "\nunix_socket_directories = ''\n");
await pg.start();
const sql = sqlClient({
  host: "127.0.0.1",
  port,
  database: "postgres",
  username: "postgres",
  password,
  max: 4,
  onnotice: () => {},
});
try {
  for (const f of [
    "tests/database/local-fixture.sql",
    ...fs
      .readdirSync("drizzle/migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort()
      .map((f) => "drizzle/migrations/" + f),
    ...fs
      .readdirSync("deployment/sql")
      .filter((f) => /^\d.*\.sql$/.test(f))
      .sort()
      .map((f) => "deployment/sql/" + f),
    "deployment/sql/verify.sql",
    "tests/database/customer-flow.sql",
  ])
    await sql.unsafe(fs.readFileSync(f, "utf8"));
  await sql`update public.store_settings set accept_orders=true`;
  const pid = randomUUID();
  await sql`insert into public.products(id,sku,name,price,stock) values(${pid},'LAST','test',20,1)`;
  const submit = () =>
    sql.begin(async (tx) => {
      const request = randomUUID();
      const path = "10000000-0000-4000-8000-000000000002/" + request + ".png";
      await tx`insert into storage.objects(bucket_id,name) values('receipts',${path})`;
      await tx`set local role authenticated`;
      await tx`select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true)`;
      return tx`select public.customer_checkout(${request},${tx.json({ name: "qa", phone: "712345678", address: "qa", bank_id: "30000000-0000-4000-8000-000000000001", reference: "qa" })}::jsonb,${tx.json([{ product_id: pid, qty: 1 }])}::jsonb,${path})`;
    });
  const pairs = await Promise.allSettled([submit(), submit()]);
  assert.equal(pairs.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal((await sql`select stock from public.products where id=${pid}`)[0].stock, 0);
  assert.equal(
    (await sql`select count(*)::int n from public.order_items where product_id=${pid}`)[0].n,
    1,
  );
  console.log("PASS parallel clients last-unit checkout, rollback, stock and snapshots");
} finally {
  await sql.end();
  await pg.stop();
}
