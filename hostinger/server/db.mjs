import {
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(scryptCb);
export function fail(message = "العملية غير مسموحة", status = 403) {
  throw Object.assign(new Error(message), { status });
}
export const hash = (value) => createHash("sha256").update(value).digest();
export async function passwordHash(password) {
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 200
  )
    fail("اختر كلمة مرور من 12 إلى 200 حرف", 400);
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + (await scrypt(password, salt, 64)).toString("hex");
}
export async function matches(password, stored) {
  const [salt, digest] = (
    stored || "0000000000000000:" + "00".repeat(64)
  ).split(":");
  if (typeof password !== "string" || password.length > 200) return false;
  return (
    timingSafeEqual(
      await scrypt(password, salt, 64),
      Buffer.from(digest, "hex"),
    ) && !!stored
  );
}
export async function rows(db, sql, args = []) {
  return (await db.execute(sql, args))[0];
}
export async function permissions(db, user) {
  if (!user) return new Set();
  const roles = await rows(db, "SELECT role FROM user_roles WHERE user_id=?", [
    user.id,
  ]);
  if (roles.some((r) => r.role === "admin")) return new Set(["owner"]);
  if (!roles.some((r) => r.role === "staff")) return new Set();
  return new Set(
    (
      await rows(
        db,
        "SELECT permission FROM staff_permissions WHERE user_id=?",
        [user.id],
      )
    ).map((r) => r.permission),
  );
}
export function allow(ctx, ...keys) {
  if (ctx.scope && ctx.scope !== "admin") fail();
  if (!ctx.perms.has("owner") && !keys.some((k) => ctx.perms.has(k))) fail();
}
export async function audit(
  ctx,
  entity,
  id,
  operation,
  before = null,
  after = null,
) {
  await rows(
    ctx.db,
    "INSERT INTO activity(actor,entity,record_id,operation,previous_status,next_status,previous_receipt,next_receipt) VALUES(?,?,?,?,?,?,?,?)",
    [
      ctx.user?.id ?? null,
      entity,
      id,
      operation,
      before?.status ?? null,
      after?.status ?? null,
      before?.receipt_status ?? null,
      after?.receipt_status ?? null,
    ],
  );
}
