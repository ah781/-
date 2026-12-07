import { pool } from "./pool.mjs";
import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const db = await pool.getConnection();
let locked = false;
try {
  const [[lock]] = await db.query("SELECT GET_LOCK('suntree_schema_migrations', 30) AS acquired");
  if (lock.acquired !== 1) throw Error("تعذر قفل تحديث قاعدة البيانات");
  locked = true;
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name VARCHAR(191) PRIMARY KEY, checksum CHAR(64) NOT NULL,
    status ENUM('running','applied','failed') NOT NULL, applied_at DATETIME NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  const directory = new URL("../migrations/", import.meta.url);
  const files = (await readdir(directory)).filter(name => /^\d+_.+\.sql$/.test(name)).sort();
  for (const name of files) {
    const sql = await readFile(new URL(name, directory), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    const [existing] = await db.execute("SELECT * FROM schema_migrations WHERE name=?", [name]);
    if (existing.length) {
      if (existing[0].checksum !== checksum || existing[0].status !== "applied")
        throw Error("تحديث غير متوافق أو لم يكتمل: " + name);
      continue;
    }
    await db.execute("INSERT INTO schema_migrations(name,checksum,status) VALUES(?,?,'running')", [name, checksum]);
    try {
      for (const statement of sql.split(";").map(part => part.trim()).filter(Boolean))
        await db.query(statement);
      await db.execute("UPDATE schema_migrations SET status='applied',applied_at=UTC_TIMESTAMP() WHERE name=?", [name]);
      console.log("Applied", name);
    } catch (error) {
      await db.execute("UPDATE schema_migrations SET status='failed' WHERE name=?", [name]);
      throw error;
    }
  }
} finally {
  if (locked) await db.query("SELECT RELEASE_LOCK('suntree_schema_migrations')");
  db.release();
  await pool.end();
}
