import test from "node:test";
import assert from "node:assert/strict";
import { createPublishSelectedImage } from "../server/domain/media-publishing/usecase/publishSelectedImage.ts";

const file = { id: "file_1", parents: ["folder_1"], mimeType: "image/jpeg", size: 3, trashed: false };
function setup(metadata = file) {
  const calls = [];
  const run = createPublishSelectedImage({
    allowedFolderId: "folder_1",
    source: { async getMetadata() { return metadata; }, async download() { calls.push("download"); return new Uint8Array([1, 2, 3]); } },
    optimizer: { async optimizeImage() { calls.push("optimize"); return new Uint8Array([4]); } },
    publicMedia: { async publishImage() { calls.push("publish"); return { url: "https://example.com/image.webp" }; } },
  });
  return { run, calls };
}

test("only selected permitted image is optimized and handed to publication", async () => {
  const { run, calls } = setup();
  assert.deepEqual(await run("file_1"), { url: "https://example.com/image.webp" });
  assert.deepEqual(calls, ["download", "optimize", "publish"]);
});

test("rejects disallowed folders, trashed files, oversized images and videos before download", async () => {
  for (const metadata of [
    { ...file, parents: ["other"] }, { ...file, trashed: true },
    { ...file, size: 50 * 1024 * 1024 }, { ...file, mimeType: "video/mp4" },
  ]) {
    const { run, calls } = setup(metadata);
    await assert.rejects(run("file_1"));
    assert.deepEqual(calls, []);
  }
});

test("rejects invalid or substituted file IDs", async () => {
  const { run, calls } = setup();
  await assert.rejects(run("../file"));
  await assert.rejects(run("other_id"));
  assert.deepEqual(calls, []);
});
