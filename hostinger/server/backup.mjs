import { spawn } from "node:child_process";
import { createHash, createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { rows, fail, audit } from "./db.mjs";

const root = path.resolve(process.env.BACKUP_DIR || fileURLToPath(new URL("../private/backups/", import.meta.url)));
const maxBytes = 256 * 1024 * 1024;
const digest = value => createHash("sha256").update(value).digest("hex");
const sections = {
  products: ["categories", "products", "public_media"],
  orders: ["orders", "order_items", "receipt_files", "receipt_reviews"],
  inventory: ["products", "stock_movements"],
  categories: ["categories", "public_media"],
  banners: ["banners", "public_media"],
  banks: ["bank_accounts", "public_media"],
  settings: ["store_settings", "public_media"],
};
function filePath(id, kind) {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["database", "full"].includes(kind)) fail("ملف غير صالح", 400);
  return path.join(root, id + (kind === "database" ? ".sql" : ".zip"));
}
async function dump(destination, section) {
  const db = process.env.DB_NAME;
  if (!/^[a-zA-Z0-9_$-]+$/.test(db)) throw Error("اسم قاعدة البيانات غير صالح");
  const container = process.env.BACKUP_DUMP_CONTAINER;
  if (container && !/^[a-zA-Z0-9_.-]+$/.test(container)) throw Error("إعداد حاوية النسخ غير صالح");
  const dumpArgs = [
    "--host=" + (process.env.BACKUP_DUMP_HOST || process.env.DB_HOST),
    "--port=" + (process.env.BACKUP_DUMP_PORT || process.env.DB_PORT || "3306"),
    "--user=" + process.env.DB_USER,
    "--single-transaction", "--quick", "--hex-blob", "--no-tablespaces", "--skip-dump-date",
    ...(section === "all" ? ["sessions", "account_tokens", "login_attempts", "backups"].map(table => "--ignore-table-data=" + db + "." + table) : []),
    db,
    ...(sections[section] || []),
  ];
  const program = container ? "docker" : (process.env.MARIADB_DUMP_PATH || "mariadb-dump");
  const args = container ? ["exec", "-e", "MYSQL_PWD", container, "mariadb-dump", ...dumpArgs] : dumpArgs;
  const child = spawn(program, args, { env: { ...process.env, MYSQL_PWD: process.env.DB_PASSWORD }, windowsHide: true });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", chunk => { if (stderr.length < 4096) stderr += chunk; });
  const exit = new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", code => code === 0 ? resolve() : reject(Error("تعذر تنفيذ أداة النسخ: " + stderr.slice(0,500))));
  });
  await Promise.all([pipeline(child.stdout, createWriteStream(destination, { flags: "wx" })), exit]);
  const info = await stat(destination);
  if (!info.size || info.size > maxBytes) throw Error("حجم النسخة غير مدعوم");
}
async function encryptionKey(create) {
  let key;
  if (process.env.BACKUP_ENCRYPTION_KEY) key = Buffer.from(process.env.BACKUP_ENCRYPTION_KEY, "base64");
  else {
    const keyPath = path.resolve(process.env.BACKUP_KEY_FILE || path.join(root, "../backup.key"));
    if (create) {
      try { await writeFile(keyPath, randomBytes(32), { flag:"wx", mode:0o600 }); }
      catch (error) { if (error.code !== "EEXIST") throw error; }
    }
    try { key = await readFile(keyPath); }
    catch { fail("مفتاح تشفير النسخ غير موجود", 503); }
  }
  if (key.length !== 32) fail("مفتاح تشفير النسخ غير صالح", 503);
  return key;
}
function validateZip(bytes) {
  if (bytes.length > maxBytes || bytes.length < 22) fail("حجم ملف النسخة غير صالح",400);
  const eocd = bytes.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));
  if (eocd < 0 || eocd + 22 > bytes.length || eocd < bytes.length - 65557) fail("ملف ZIP غير صالح",400);
  if (eocd >= 20 && bytes.readUInt32LE(eocd-20) === 0x07064b50) fail("صيغة ZIP64 غير مدعومة",400);
  const count = bytes.readUInt16LE(eocd+10);
  const size = bytes.readUInt32LE(eocd+12);
  const offset = bytes.readUInt32LE(eocd+16);
  if (count !== 2 || offset + size > eocd || bytes.readUInt16LE(eocd+8) !== 2 || bytes.readUInt16LE(eocd+4) !== 0 || bytes.readUInt16LE(eocd+6) !== 0)
    fail("محتويات النسخة غير صالحة",400);
  let cursor = offset;
  const names = new Set();
  for (let i=0; i<count; i++) {
    if (cursor+46 > offset+size || bytes.readUInt32LE(cursor) !== 0x02014b50) fail("فهرس ZIP غير صالح",400);
    const packed=bytes.readUInt32LE(cursor+20), unpacked=bytes.readUInt32LE(cursor+24);
    const method=bytes.readUInt16LE(cursor+10), local=bytes.readUInt32LE(cursor+42);
    if (method !== 0 || packed !== unpacked || local+30 > offset || bytes.readUInt32LE(local)!==0x04034b50)
      fail("صيغة ضغط النسخة غير صالحة",400);
    const localName=bytes.readUInt16LE(local+26), localExtra=bytes.readUInt16LE(local+28);
    if (local+30+localName+localExtra+packed > offset) fail("بيانات ZIP خارج الحدود",400);
    const nameLength=bytes.readUInt16LE(cursor+28), extra=bytes.readUInt16LE(cursor+30), comment=bytes.readUInt16LE(cursor+32);
    const end=cursor+46+nameLength+extra+comment;
    if (end > offset+size || unpacked>maxBytes || (packed && unpacked > packed*100)) fail("محتوى ZIP كبير جداً",400);
    const name=bytes.toString("utf8",cursor+46,cursor+46+nameLength);
    if (!["manifest.json","database.sql.enc"].includes(name) || names.has(name) || (name==="manifest.json" && unpacked>65536))
      fail("محتوى ZIP غير مسموح",400);
    names.add(name);
    cursor=end;
  }
  if (cursor !== offset+size) fail("فهرس ZIP غير صالح",400);
}
export async function inspectBackup(ctx, bytes) {
  try {
    validateZip(bytes);
    const entries = unzipSync(bytes);
    const manifest = JSON.parse(strFromU8(entries["manifest.json"]));
    const encrypted = entries["database.sql.enc"];
    if (manifest.version !== 1 || manifest.algorithm !== "AES-256-GCM" || !Array.isArray(manifest.migrations) ||
        digest(encrypted) !== manifest.encrypted_sha256) fail("بيانات النسخة غير صالحة",400);
    const iv=Buffer.from(manifest.iv,"base64"), tag=Buffer.from(manifest.tag,"base64");
    if (iv.length!==12 || tag.length!==16) fail("بيانات التشفير غير صالحة",400);
    const decipher=createDecipheriv("aes-256-gcm",await encryptionKey(false),iv);
    decipher.setAuthTag(tag);
    const sql=Buffer.concat([decipher.update(encrypted),decipher.final()]);
    if (!sql.length || sql.length > maxBytes || digest(sql)!==manifest.sql_sha256) fail("النسخة تالفة",400);
    const current=await rows(ctx.db,"SELECT name,checksum FROM schema_migrations WHERE status='applied' ORDER BY name");
    if (JSON.stringify(current)!==JSON.stringify(manifest.migrations)) fail("إصدار قاعدة البيانات في النسخة غير متوافق",409);
    await audit(ctx,"backups","uploaded","VERIFY");
    return { valid:true, bytes:sql.length, migrations:current.length };
  } catch (error) {
    if (error.status) throw error;
    fail("تعذر التحقق من النسخة أو مفتاح التشفير",400);
  }
}
export async function createBackup(ctx, kind, section = "all") {
  if (!["database", "full"].includes(kind)) fail("نوع النسخة غير صالح", 400);
  if (typeof section !== "string" || (section !== "all" && !Object.hasOwn(sections, section))) fail("قسم النسخة غير صالح", 400);
  await mkdir(root, { recursive: true, mode: 0o700 });
  const key = kind === "full" ? await encryptionKey(true) : undefined;
  const id = randomUUID();
  const temporary = path.join(root, id + ".tmp");
  const destination = filePath(id,kind);
  const stamp = new Date().toISOString().replace(/[-:]/g,"").replace("T","-").slice(0,15);
  const filename = kind === "database" ? "suntree-" + section + "-" + stamp + ".sql" : "suntree-" + section + "-" + stamp + ".zip";
  try {
    await dump(temporary, section);
    let output = await readFile(temporary);
    if (kind === "full") {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const encrypted = Buffer.concat([cipher.update(output),cipher.final()]);
      const migrations = await rows(ctx.db, "SELECT name,checksum FROM schema_migrations WHERE status='applied' ORDER BY name");
      const manifest = { version:1, section, algorithm:"AES-256-GCM", iv:iv.toString("base64"), tag:cipher.getAuthTag().toString("base64"), sql_sha256:digest(output), encrypted_sha256:digest(encrypted), migrations };
      output = Buffer.from(zipSync({ "manifest.json":strToU8(JSON.stringify(manifest,null,2)), "database.sql.enc":encrypted }, { level: 0 }));
    }
    await writeFile(destination, output, { flag:"wx", mode:0o600 });
    await rows(ctx.db, "INSERT INTO backups(id,filename,kind,bytes,sha256,created_by) VALUES(?,?,?,?,?,?)", [id,filename,kind,output.length,digest(output),ctx.user.id]);
    await audit(ctx,"backups",id,"INSERT");
    return { id,filename,kind,bytes:output.length };
  } catch (error) {
    await rm(destination,{force:true});
    throw error;
  } finally { await rm(temporary,{force:true}); }
}
export async function backupFile(ctx,id) {
  const [item] = await rows(ctx.db,"SELECT * FROM backups WHERE id=?",[id]);
  if (!item) fail("النسخة غير موجودة",404);
  const content = await readFile(filePath(item.id,item.kind));
  if (content.length !== Number(item.bytes) || digest(content) !== item.sha256) fail("النسخة تالفة",409);
  await audit(ctx,"backups",id,"DOWNLOAD");
  return { item,content };
}
export async function deleteBackup(ctx,id) {
  const [item] = await rows(ctx.db,"SELECT * FROM backups WHERE id=? FOR UPDATE",[id]);
  if (!item) fail("النسخة غير موجودة",404);
  await rows(ctx.db,"DELETE FROM backups WHERE id=?",[id]);
  await audit(ctx,"backups",id,"DELETE");
  ctx.afterCommit.push(() => rm(filePath(item.id,item.kind),{force:true}));
  return true;
}
