import { pool, transaction } from "./pool.mjs";
import http from "node:http";
import { stat, readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hash, rows, permissions, fail, allow } from "./db.mjs";
import {
  auth,
  sessionUser,
  googleStart,
  googleCallback,
  throttle,
} from "./auth.mjs";
import { rpc } from "./rpc.mjs";
import { backupFile, inspectBackup } from "./backup.mjs";
import { query } from "./tables.mjs";
import { prepareImage } from "./image-processing.mjs";
const roots={
 storefront:fileURLToPath(new URL("../public/storefront/",import.meta.url)),
 admin:fileURLToPath(new URL("../public/admin/",import.meta.url))
};
const origin = new URL(process.env.STORE_URL);
if (!["https:", "http:"].includes(origin.protocol) ||
    (origin.protocol === "http:" && !["localhost", "127.0.0.1"].includes(origin.hostname)))
  throw Error("STORE_URL must use HTTPS outside localhost");
const site = { origin: origin.origin, host: origin.host };

async function bytes(req, max) {
  const parts = [];
  let size = 0;
  for await (const p of req) {
    size += p.length;
    if (size > max) fail("الملف كبير", 413);
    parts.push(p);
  }
  return Buffer.concat(parts);
}
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain",
};
const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  try {
    if (site.host !== req.headers.host) fail("نطاق غير معروف", 400);
    const url = new URL(req.url, site.origin);
    if (/^\/media\/[a-f0-9]{64}$/.test(url.pathname) && req.method === "GET") {
      let [m] = await rows(
        pool,
        "SELECT mime,bytes FROM public_media WHERE digest=?",
        [url.pathname.slice(7)],
      );
      if (!m) fail("الصورة غير موجودة", 404);
      if (url.searchParams.get("size") === "thumbnail") {
        const [thumb] = await rows(pool, "SELECT bytes FROM public_media_thumbnails WHERE digest=?", [url.pathname.slice(7)]);
        if (thumb) m = { mime: "image/webp", bytes: thumb.bytes };
      }
      res.writeHead(200, {
        "Content-Type": m.mime,
        "Cache-Control": "public,max-age=31536000,immutable",
      });
      res.end(m.bytes);
      return;
    }
    if (url.pathname === "/visit-store") {
      res.writeHead(302, { Location: "/" });
      res.end();
      return;
    }
    if (url.pathname !== "/api" && !url.pathname.startsWith("/api/")) {
      if (!["GET", "HEAD"].includes(req.method)) fail();
      const isAdmin = url.pathname === "/admin" || url.pathname.startsWith("/admin/");
      const root = isAdmin ? roots.admin : roots.storefront;
      const relative = isAdmin ? url.pathname.slice(6) || "/" : url.pathname;
      let file = path.resolve(root, "." + decodeURIComponent(relative));
      if (file !== root.slice(0, -1) && !file.startsWith(root)) fail();
      if (!path.extname(file)) file = path.join(root, "index.html");
      if (!(await stat(file).catch(() => null))?.isFile())
        fail("الملف غير موجود", 404);
      res.setHeader(
        "Content-Type",
        types[path.extname(file)] || "application/octet-stream",
      );
      if (req.method === "HEAD") res.end();
      else
        createReadStream(file)
          .on("error", () => res.destroy())
          .pipe(res);
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    const scope = url.pathname.startsWith("/api/admin/") ? "admin" : "customer";
    const urlPath = scope === "admin" ? "/api/" + url.pathname.slice(11) : url.pathname;
    const callback = urlPath === "/api/google/callback" && req.method === "GET",
      receipt = urlPath === "/api/receipt" && req.method === "GET",
      backup = scope === "admin" && urlPath === "/api/backup" && req.method === "GET";
    if (
      !callback &&
      !receipt &&
      !backup &&
      (req.method !== "POST" ||
        req.headers.origin !== site.origin ||
        req.headers["x-suntree"] !== "1")
    )
      fail();
    let a = {},
      file;
    if (req.method === "POST") {
      if (urlPath === "/api/backup/inspect" && scope === "admin")
        file = await bytes(req, 256 * 1024 * 1024);
      else if (["/api/upload", "/api/media"].includes(urlPath))
        file = await bytes(req, 5242880);
      else {
        if (!req.headers["content-type"]?.startsWith("application/json"))
          fail();
        try {
          a = JSON.parse((await bytes(req, 12 * 1024 * 1024)).toString());
        } catch (e) {
          if (e.status) throw e;
          fail("طلب غير صالح", 400);
        }
      }
    }
    if (
      ["login", "signup", "forgot", "verify", "password"].includes(a.name) &&
      urlPath === "/api/auth"
    ) {
      await throttle(req.socket.remoteAddress + ":" + a.name, 150);
      if (a.email)
        await throttle(String(a.email).trim().toLowerCase() + ":" + a.name, 20);
    }
    const afterCommit = [];
    const data = await transaction(async (db) => {
      const user = await sessionUser(db, req, scope),
        ctx = {
          db,
          req,
          res,
          user,
          origin: site.origin,
          scope,
          afterCommit,
          perms: await permissions(db, user),
        };
      if (urlPath === "/api/backup/inspect" && scope === "admin") {
        allow(ctx, "backup");
        return inspectBackup(ctx,file);
      }
      if (backup) {
        allow(ctx, "backup");
        return backupFile(ctx,url.searchParams.get("id") || "");
      }
      if (callback) {
        await googleCallback(ctx, url);
        return;
      }
      if (urlPath === "/api/auth")
        return a.name === "google" ? googleStart(ctx) : auth(ctx, a.name, a);
      if (urlPath === "/api/query") return query(ctx, a);
      if (urlPath === "/api/rpc") return rpc(ctx, a.name, a.args);
      if (!user) fail("سجل الدخول", 401);
      const key = url.searchParams.get("path") || "";
      if (receipt) {
        const [item] = await rows(
          db,
          "SELECT user_id,mime,bytes FROM receipt_files WHERE path=?",
          [key],
        );
        if (!item) fail("السند غير موجود", 404);
        if (item.user_id !== user.id) allow(ctx, "receipts", "orders");
        return item;
      }
      if (["/api/upload", "/api/media"].includes(urlPath)) {
        const mime = req.headers["content-type"];
        const ok =
          (mime === "image/png" &&
            file
              .subarray(0, 8)
              .equals(Buffer.from("89504e470d0a1a0a", "hex"))) ||
          (mime === "image/jpeg" &&
            file[0] === 255 &&
            file[1] === 216 &&
            file[2] === 255) ||
          (mime === "image/webp" &&
            file.toString("ascii", 0, 4) === "RIFF" &&
            file.toString("ascii", 8, 12) === "WEBP");
        if (urlPath === "/api/media") {
          const scope = {
            products: "products",
            categories: "categories",
            banners: "banners",
            bank_accounts: "banks",
            store_settings: "settings",
          }[url.searchParams.get("table")];
          if (typeof scope !== "string" || !ok) fail();
          allow(ctx, scope);
          const variant = url.searchParams.get("variant");
          const dimensions = scope === "products" ? [1200,1200] : scope === "categories" && variant === "banner" ? [800,400] : scope === "categories" ? [800,800] : null;
          const processed = dimensions ? await prepareImage(file, dimensions[0], dimensions[1]) : file;
          const processedMime = dimensions ? "image/webp" : mime;
          const digest = hash(processed).toString("hex");
          await rows(
            db,
            "INSERT INTO public_media(digest,mime,bytes) VALUES(?,?,?) ON DUPLICATE KEY UPDATE digest=VALUES(digest)",
            [digest, processedMime, processed],
          );
          if (scope === "products") {
            const thumb = await prepareImage(file, 400, 400);
            await rows(db, "INSERT INTO public_media_thumbnails(digest,bytes) VALUES(?,?) ON DUPLICATE KEY UPDATE bytes=VALUES(bytes)", [digest, thumb]);
          }
          return "/media/" + digest;
        }
        if (
          !key.startsWith(user.id + "/") ||
          !/^[-\da-f]{36}\/[-\da-f]{36}\.(png|jpg|webp)$/.test(key) ||
          !ok
        )
          fail("صورة غير صالحة", 400);
        const [exists] = await rows(
          db,
          "SELECT bytes FROM receipt_files WHERE path=? AND user_id=?",
          [key, user.id],
        );
        if (exists) {
          if (!file.equals(exists.bytes)) fail("محتوى مختلف", 400);
          return { path: key };
        }
        await rows(
          db,
          "INSERT INTO receipt_files(path,user_id,mime,bytes) VALUES(?,?,?,?)",
          [key, user.id, mime, file],
        );
        return { path: key };
      }
      fail("مسار غير موجود", 404);
    });
    for (const task of afterCommit) await task().catch(() => console.error("Backup file cleanup failed"));
    if (backup) {
      res.setHeader("Content-Type", data.item.kind === "full" ? "application/zip" : "application/sql");
      res.setHeader("Content-Disposition", 'attachment; filename="' + data.item.filename + '"');
      res.end(data.content);
      return;
    }
    if (callback) {
      res.writeHead(303, { Location: new URL("/?tab=account",site.origin).href });
      res.end();
      return;
    }
    if (receipt) {
      res.setHeader("Content-Type", data.mime);
      res.end(data.bytes);
      return;
    }
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ data: data ?? null }));
  } catch (e) {
    res.removeHeader("Set-Cookie");
    const conflict =
      e.code === "ER_DUP_ENTRY" || e.code === "ER_ROW_IS_REFERENCED_2";
    res.statusCode = e.status || (conflict ? 409 : 500);
    if (res.statusCode === 500)
      console.error("Request failed", e.code || e.name);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(
      JSON.stringify({
        error: e.status
          ? e.message
          : conflict
            ? "السجل مكرر أو مرتبط ببيانات أخرى"
            : "تعذر إتمام العملية على الخادم",
      }),
    );
  }
});
const migrationDir = new URL("../migrations/", import.meta.url);
for (const name of (await readdir(migrationDir)).filter(n => /^\d+_.+\.sql$/.test(n)).sort()) {
  const content = await readFile(new URL(name, migrationDir));
  const checksum = createHash("sha256").update(content).digest("hex");
  const [migration] = await rows(pool, "SELECT status,checksum FROM schema_migrations WHERE name=?", [name]);
  if (migration?.status !== "applied" || migration.checksum !== checksum)
    throw Error("يلزم تطبيق تحديثات قاعدة البيانات والتحقق منها قبل تشغيل الخادم: " + name);
}
if (process.env.OWNER_EMAIL && process.env.OWNER_PASSWORD) {
  const { createOwner } = await import("./owner.mjs");
  if (await createOwner()) console.log("تم إنشاء حساب المالك");
}
server.listen(Number(process.env.PORT || 3000));
