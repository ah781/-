import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

export function prepareImage(input, width, height) {
  return new Promise((resolve, reject) => {
    const program = process.env.IMAGE_PYTHON || (process.platform === "win32" ? "python" : "python3");
    const child = spawn(program, [fileURLToPath(new URL("./prepare_image.py", import.meta.url)), String(width), String(height)], { windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
    const chunks = [];
    let size = 0;
    const timer = setTimeout(() => child.kill(), 20000);
    child.stdout.on("data", (chunk) => { size += chunk.length; if (size > 10 * 1024 * 1024) child.kill(); else chunks.push(chunk); });
    child.stderr.resume();
    child.on("error", () => { clearTimeout(timer); reject(Error("تعذر تشغيل معالجة الصور؛ تحقق من Python وPillow")); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0 || !size || size > 10 * 1024 * 1024) reject(Error("تعذرت معالجة الصورة؛ تحقق من نوع الملف أو توفر Pillow"));
      else resolve(Buffer.concat(chunks));
    });
    child.stdin.on("error", () => {});
    child.stdin.end(input);
  });
}
