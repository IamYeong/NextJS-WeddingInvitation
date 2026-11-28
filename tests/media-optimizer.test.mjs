import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { SharpImageOptimizer } from "../server/data/local/media-publishing/repository/SharpImageOptimizer.ts";

test("produces a bounded WebP without enlarging the image", async () => {
  const source = await sharp({ create: { width: 80, height: 120, channels: 3, background: "red" } }).jpeg().toBuffer();
  const output = await new SharpImageOptimizer().optimizeImage(source);
  const result = await sharp(output).metadata();
  assert.equal(result.format, "webp");
  assert.equal(result.width, 80);
  assert.equal(result.height, 120);
});

test("rejects invalid image bytes", async () => {
  await assert.rejects(new SharpImageOptimizer().optimizeImage(new Uint8Array([1, 2, 3])));
});
