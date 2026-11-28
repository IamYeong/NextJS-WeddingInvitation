import sharp from "sharp";
import type { MediaOptimizer } from "@/server/domain/media-publishing/repository/MediaOptimizer";

export class SharpImageOptimizer implements MediaOptimizer {
  async optimizeImage(input: Uint8Array): Promise<Uint8Array> {
    return sharp(Buffer.from(input), { failOn: "error", limitInputPixels: 100_000_000 })
      .rotate().resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 }).toBuffer();
  }
}
