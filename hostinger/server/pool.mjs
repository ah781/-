import mysql from "mysql2/promise";
for (const key of ["DB_HOST", "DB_NAME", "DB_USER", "DB_PASSWORD"])
  if (!process.env[key]) throw Error("Missing " + key);
export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_CA_PEM
    ? { ca: process.env.DB_CA_PEM, rejectUnauthorized: true }
    : undefined,
  connectionLimit: 6,
  timezone: "Z",
  charset: "utf8mb4",
  decimalNumbers: true,
});
export async function transaction(work) {
  const db = await pool.getConnection();
  try {
    await db.query("SET time_zone='+00:00'");
    await db.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await db.beginTransaction();
    const data = await work(db);
    await db.commit();
    return data;
  } catch (e) {
    await db.rollback();
    throw e;
  } finally {
    db.release();
  }
}
