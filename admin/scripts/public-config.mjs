// Run before Vite can inline a browser-visible key.
import { loadEnv } from "vite";
const mode = process.argv[2] ?? "production";
const vars = { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env };
for (const [key, value] of Object.entries(vars)) {
  if (!key.startsWith("VITE_") || !value) continue;
  let role;
  try {
    role = JSON.parse(Buffer.from(value.split(".")[1] ?? "", "base64url").toString()).role;
  } catch {}
  if (
    /SECRET|SERVICE_ROLE|PRIVATE_KEY|DATABASE_URL|PASSWORD/i.test(key) ||
    value.startsWith("sb_secret_") ||
    role === "service_role"
  ) {
    throw new Error(
      "Unsafe browser configuration in " + key + ". Only public configuration is supported.",
    );
  }
}
