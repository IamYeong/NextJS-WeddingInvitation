import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateDriveImage, isDriveImageSelected, driveImageUrl } from '../server/domain/media-publishing/entity/driveImage.ts';

const file = { id: 'image_1', mimeType: 'image/jpeg', size: 1024, parents: ['folder_1'], trashed: false };
test('Drive images must belong to the configured folder and be a supported, bounded image', () => {
  assert.doesNotThrow(() => validateDriveImage('image_1', 'folder_1', file));
  for (const changed of [{ ...file, parents: ['other'] }, { ...file, trashed: true }, { ...file, mimeType: 'video/mp4' }, { ...file, size: 50 * 1024 * 1024 }, { ...file, id: 'other' }]) {
    assert.throws(() => validateDriveImage('image_1', 'folder_1', changed));
  }
});
test('only images selected in the published invitation have a public route', () => {
  const url = driveImageUrl('image_1');
  assert.equal(isDriveImageSelected([{ media: [{ id: 'image_1', type: 'image', url }] }], 'image_1'), true);
  assert.equal(isDriveImageSelected([{ media: [{ id: 'image_1', type: 'video', url }] }], 'image_1'), false);
  assert.equal(isDriveImageSelected([{ media: [{ id: 'image_1', type: 'image', url: '/unrelated' }] }], 'image_1'), false);
  assert.equal(isDriveImageSelected([], 'image_1'), false);
});

test('Drive videos must be supported files in the configured folder and already published', async () => {
  const { validateDriveVideo, isDriveVideoSelected, driveImageUrl } = await import('../server/domain/media-publishing/entity/driveImage.ts');
  const video = { id: 'video_1', mimeType: 'video/mp4', size: 1024, parents: ['folder_1'], trashed: false };
  assert.doesNotThrow(() => validateDriveVideo('video_1', 'folder_1', video));
  for (const changed of [{ ...video, parents: ['other'] }, { ...video, mimeType: 'video/x-msvideo' }, { ...video, size: 101 * 1024 * 1024 }, { ...video, trashed: true }]) assert.throws(() => validateDriveVideo('video_1', 'folder_1', changed));
  assert.equal(isDriveVideoSelected([{ media: [{ id: 'video_1', type: 'video', url: driveImageUrl('video_1') }] }], 'video_1'), true);
  assert.equal(isDriveVideoSelected([{ media: [{ id: 'video_1', type: 'image', url: driveImageUrl('video_1') }] }], 'video_1'), false);
});
