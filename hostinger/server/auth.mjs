import { pool } from "./pool.mjs";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { hash, rows, passwordHash, matches, fail, audit, permissions } from "./db.mjs";
const token = () => randomBytes(32).toString("base64url");
export function cookie(req, key) {
  return (
    (req.headers.cookie || "")
      .split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(key + "="))
      ?.slice(key.length + 1) || ""
  );
}
function cookieName(ctx,key){return (ctx.origin.startsWith("https://")?"__Host-":"")+key;}
function setCookie(ctx,key,value,age){
 ctx.res.appendHeader("Set-Cookie",cookieName(ctx,key)+"="+value+"; Path=/; HttpOnly; SameSite=Lax; Max-Age="+age+(ctx.origin.startsWith("https://")?"; Secure":""));
}
export async function sessionUser(db, req, scope) {
  const name = "suntree_" + scope;
  const s = cookie(req, name) || cookie(req, "__Host-" + name);
  if (!s) return null;
  const [u] = await rows(
    db,
    "SELECT u.id,u.email,p.full_name,p.phone FROM sessions s JOIN users u ON u.id=s.user_id JOIN profiles p ON p.id=u.id WHERE token_hash=? AND s.scope=? AND expires_at>UTC_TIMESTAMP()",
    [hash(s), scope],
  );
  return u
    ? {
        id: u.id,
        email: u.email,
        user_metadata: { full_name: u.full_name, phone: u.phone },
      }
    : null;
}
async function session(ctx, id) {
  if (ctx.scope === "admin" && !(await permissions(ctx.db, { id })).size)
    fail("ليس لديك صلاحية الدخول إلى لوحة الإدارة", 403);
  const name = "suntree_" + ctx.scope;
  const previous = cookie(ctx.req, name) || cookie(ctx.req, "__Host-" + name);
  if (previous) await rows(ctx.db, "DELETE FROM sessions WHERE token_hash=? AND scope=?", [hash(previous), ctx.scope]);
  const s = token();
  await rows(ctx.db,
    "INSERT INTO sessions(token_hash,user_id,expires_at,scope) VALUES(?,?,UTC_TIMESTAMP()+INTERVAL 12 HOUR,?)",
    [hash(s), id, ctx.scope]);
  setCookie(ctx, name, s, 43200);
  const [user] = await rows(ctx.db, "SELECT id,email FROM users WHERE id=?", [
    id,
  ]);
  return { ...user, user_metadata: {} };
}
// Count on an independent connection so a rejected login cannot roll back its own limit.
export async function throttle(key, max) {
  const fingerprint = hash(key);
  await rows(
    pool,
    "INSERT INTO login_attempts VALUES(?,1,UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE hits=IF(started<UTC_TIMESTAMP()-INTERVAL 15 MINUTE,1,hits+1),started=IF(started<UTC_TIMESTAMP()-INTERVAL 15 MINUTE,UTC_TIMESTAMP(),started)",
    [fingerprint],
  );
  if (
    (
      await rows(pool, "SELECT hits FROM login_attempts WHERE fingerprint=?", [
        fingerprint,
      ])
    )[0].hits > max
  )
    fail("حاول بعد 15 دقيقة", 429);
}
async function emailToken(ctx, id, email, purpose) {
  if (!process.env.SMTP_URL || !process.env.MAIL_FROM) {
    if(process.env.MAIL_PREVIEW==="1" && new URL(ctx.origin).protocol === "http:" && ["localhost","127.0.0.1"].includes(new URL(ctx.origin).hostname)){
      const t=token();await rows(ctx.db,"INSERT INTO account_tokens VALUES(?,?,?,UTC_TIMESTAMP()+INTERVAL 30 MINUTE)",[hash(t),id,purpose]);
      console.log("رابط التحقق المحلي",ctx.origin+(purpose==="reset"?"/reset-password":"/auth")+"#"+purpose+"="+t);return;
    }
    fail("إرسال البريد غير مضبوط على الخادم",503);
  }
  const t = token();
  await rows(
    ctx.db,
    "INSERT INTO account_tokens VALUES(?,?,?,UTC_TIMESTAMP()+INTERVAL 30 MINUTE)",
    [hash(t), id, purpose],
  );
  const { default: mailer } = await import("nodemailer");
  const mail = mailer.createTransport(process.env.SMTP_URL);
  const link =
    ctx.origin +
    (purpose === "reset" ? "/reset-password" : "/auth") +
    "#" +
    purpose +
    "=" +
    t;
  await mail.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject:
      "سنتري | " + (purpose === "reset" ? "تغيير كلمة المرور" : "تأكيد البريد"),
    text: link,
  });
}
export async function auth(ctx, name, a) {
  const { db, user } = ctx,
    email = String(a.email || "")
      .trim()
      .toLowerCase();
  if (name === "session") return user;
  if (name === "login") {
    const [u] = await rows(
      db,
      "SELECT id,password_hash,email_confirmed_at FROM users WHERE email=?",
      [email],
    );
    if (
      !(await matches(a.password, u?.password_hash)) ||
      !u?.email_confirmed_at
    )
      fail("تحقق من البريد وكلمة المرور وتأكيد الحساب", 401);
    return session(ctx, u.id);
  }
  if (name === "signup") {
    if (
      !/^\S+@\S+\.\S+$/.test(email) ||
      email.length > 254 ||
      !/^7\d{8}$/.test(a.phone)
    )
      fail("تحقق من البريد ورقم الهاتف", 400);
    const digest = await passwordHash(a.password),
      id = randomUUID();
    await rows(db, "INSERT INTO users(id,email,password_hash) VALUES(?,?,?)", [
      id,
      email,
      digest,
    ]);
    await rows(
      db,
      "INSERT INTO profiles(id,full_name,phone,email) VALUES(?,?,?,?)",
      [id, String(a.full_name || ""), a.phone, email],
    );
    await emailToken(ctx, id, email, "verify");
    return null;
  }
  if (name === "forgot") {
    const localPreview = process.env.MAIL_PREVIEW === "1" &&
      new URL(ctx.origin).protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(new URL(ctx.origin).hostname);
    if ((!process.env.SMTP_URL || !process.env.MAIL_FROM) && !localPreview)
      fail("إرسال البريد غير مضبوط على الخادم", 503);
    const [u] = await rows(
      db,
      "SELECT id FROM users WHERE email=? AND email_confirmed_at IS NOT NULL",
      [email],
    );
    if (u) await emailToken(ctx, u.id, email, "reset");
    return null;
  }
  if (name === "verify" || name === "password") {
    let id = user?.id,
      tokenRow;
    if (a.token) {
      [tokenRow] = await rows(
        db,
        "SELECT user_id FROM account_tokens WHERE token_hash=? AND purpose=? AND expires_at>UTC_TIMESTAMP() FOR UPDATE",
        [hash(a.token), name === "verify" ? "verify" : "reset"],
      );
      if (!tokenRow) fail("الرابط منتهي أو غير صالح", 400);
      id = tokenRow.user_id;
    } else if (
      name === "verify" ||
      !id ||
      !(await matches(
        a.current_password,
        (await rows(db, "SELECT password_hash FROM users WHERE id=?", [id]))[0]
          .password_hash,
      ))
    )
      fail("تحقق من كلمة المرور الحالية");
    if (name === "verify")
      await rows(
        db,
        "UPDATE users SET email_confirmed_at=UTC_TIMESTAMP() WHERE id=?",
        [id],
      );
    else {
      await rows(db, "UPDATE users SET password_hash=? WHERE id=?", [
        await passwordHash(a.password),
        id,
      ]);
      await rows(db, "DELETE FROM sessions WHERE user_id=?", [id]);
    }
    await rows(db, "DELETE FROM account_tokens WHERE user_id=? AND purpose=?", [
      id,
      name === "verify" ? "verify" : "reset",
    ]);
    return session(ctx, id);
  }
  if (name === "logout") {
    await rows(db, "DELETE FROM sessions WHERE token_hash=?", [
      hash(cookie(ctx.req, "suntree_" + ctx.scope) || cookie(ctx.req, "__Host-suntree_" + ctx.scope)),
    ]);
    setCookie(ctx, "suntree_" + ctx.scope, "", 0);
    return null;
  }
  if (name === "delete") {
    if (!user || ctx.perms.size) fail();
    if (
      (
        await rows(db, "SELECT id FROM orders WHERE user_id=? LIMIT 1", [
          user.id,
        ])
      ).length
    )
      fail("يتطلب حذف حساب مرتبط بطلبات مراجعة الإدارة");
    await audit(ctx, "users", user.id, "DELETE");
    await rows(db, "DELETE FROM users WHERE id=?", [user.id]);
    setCookie(ctx, "suntree_" + ctx.scope, "", 0);
    return null;
  }
  fail();
}
export function googleStart(ctx) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET)
    fail("يلزم إعداد ربط Google في الاستضافة", 503);
  const state = token(),
    verifier = token();
  setCookie(ctx, "google", state + "." + verifier, 600);
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: ctx.origin + "/api/google/callback",
    scope: "openid email profile",
    response_type: "code",
    state,
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  });
  return "https://accounts.google.com/o/oauth2/v2/auth?" + q;
}
export async function googleCallback(ctx, url) {
  const [state, verifier] = (cookie(ctx.req, "google") || cookie(ctx.req, "__Host-google")).split(".");
  if (!state || !verifier || state !== url.searchParams.get("state")) fail();
  setCookie(ctx, "google", "", 0);
  const result = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: ctx.origin + "/api/google/callback",
      code: url.searchParams.get("code") || "",
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
  });
  if (!result.ok) fail("تعذر تسجيل الدخول عبر Google");
  const { access_token } = await result.json();
  const info = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: "Bearer " + access_token },
  });
  const g = await info.json();
  if (!info.ok || g.email_verified !== true || !g.sub || !g.email) fail();
  let [u] = await rows(ctx.db, "SELECT id FROM users WHERE google_subject=?", [
    g.sub,
  ]);
  if (!u) {
    const email = g.email.toLowerCase();
    if (
      (await rows(ctx.db, "SELECT id FROM users WHERE email=?", [email])).length
    )
      fail("استخدم طريقة الدخول الأصلية لهذا البريد");
    u = { id: randomUUID() };
    await rows(
      ctx.db,
      "INSERT INTO users(id,email,email_confirmed_at,google_subject) VALUES(?,?,UTC_TIMESTAMP(),?)",
      [u.id, email, g.sub],
    );
    await rows(
      ctx.db,
      "INSERT INTO profiles(id,email,full_name) VALUES(?,?,?)",
      [u.id, email, g.name || ""],
    );
  }
  await session(ctx, u.id);
}
