import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { prepareImage } from "./image-processing.mjs";

test("image variants are valid WebP at the requested dimensions", async () => {
  const original = await readFile(new URL("../../admin/src/assets/suntree-brand-transparent.png", import.meta.url));
  for (const [width, height] of [[800, 800], [800, 400], [400, 400], [1200, 1200]]) {
    const output = await prepareImage(original, width, height);
    assert.equal(output.toString("ascii", 0, 4), "RIFF");
    assert.equal(output.toString("ascii", 8, 12), "WEBP");
    assert.ok(output.length > 100);
    const inspected = spawnSync(process.env.IMAGE_PYTHON || (process.platform === "win32" ? "python" : "python3"), ["-c", "import sys,io; from PIL import Image; im=Image.open(io.BytesIO(sys.stdin.buffer.read())); print(im.width, im.height, im.mode)"], { input: output, encoding: "utf8" });
    assert.equal(inspected.status, 0);
    assert.equal(inspected.stdout.trim(), `${width} ${height} RGBA`);
  }
  await assert.rejects(prepareImage(Buffer.from("not an image"), 800, 800));
});
