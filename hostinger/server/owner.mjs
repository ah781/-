import { transaction } from "./pool.mjs";
import { rows, passwordHash } from "./db.mjs";
import { randomUUID } from "node:crypto";
export async function createOwner() {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw Error("Set OWNER_EMAIL");
  const digest = await passwordHash(process.env.OWNER_PASSWORD);
  return transaction(async (db) => {
    await rows(db, "SELECT id FROM store_settings WHERE id=1 FOR UPDATE");
    if ((await rows(db, "SELECT id FROM user_roles WHERE role='admin'")).length)
      return false;
    const id = randomUUID();
    await rows(
      db,
      "INSERT INTO users(id,email,password_hash,email_confirmed_at) VALUES(?,?,?,UTC_TIMESTAMP())",
      [id, email, digest],
    );
    await rows(db, "INSERT INTO profiles(id,email,full_name) VALUES(?,?,?)", [
      id,
      email,
      "مالك المتجر",
    ]);
    await rows(db, "INSERT INTO user_roles(user_id,role) VALUES(?,'admin')", [
      id,
    ]);
    await rows(
      db,
      "INSERT INTO activity(actor,entity,record_id,operation) VALUES(?,'user_roles',?,'INSERT')",
      [id, id],
    );
    return true;
  });
}
