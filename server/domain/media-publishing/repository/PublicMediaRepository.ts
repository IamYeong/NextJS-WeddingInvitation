export interface PublicMediaRepository {
  publishImage(data: Uint8Array): Promise<{ url: string }>;
}
