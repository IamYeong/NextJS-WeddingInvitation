export interface MediaOptimizer {
  optimizeImage(input: Uint8Array): Promise<Uint8Array>;
}
