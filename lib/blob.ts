import { Bucket, uniquePath } from '@upstash/blob';
import { normalizeMimeType } from './rules.js';

export const AUDIO_BUCKET_NAME = 'christmas-express-audio';

let cachedBucket: Bucket | null = null;

export function isBlobConfigured(): boolean {
  return Boolean(process.env.UPSTASH_BLOB_TOKEN && process.env.UPSTASH_BLOB_TOKEN.trim().length > 0);
}

export function getAudioBucket(): Bucket {
  if (!isBlobConfigured()) {
    throw new Error('UPSTASH_BLOB_TOKEN is not configured on the server.');
  }
  if (!cachedBucket) {
    cachedBucket = Bucket.fromEnv('UPSTASH_BLOB_TOKEN', { cache: 'no-store' });
  }
  return cachedBucket;
}

const MIME_EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/aac': 'aac',
};

export async function createSignedAudioUpload({
  userId,
  mimeType,
  sizeBytes,
}: {
  userId: string;
  mimeType: string;
  sizeBytes: number;
}) {
  const cleanMime = normalizeMimeType(mimeType);
  const ext = MIME_EXTENSIONS[cleanMime] || 'webm';
  const objectKey = uniquePath(`wishes/${userId}/voice.${ext}`);
  const bucket = getAudioBucket();
  const upload = await bucket.signedUploadUrl(objectKey, {
    contentType: cleanMime,
    size: sizeBytes,
    expiresIn: '10m',
  });
  return {
    objectKey,
    uploadUrl: upload.url,
    headers: upload.headers,
    expiresAt: upload.expiresAt,
    contentType: cleanMime,
    bucketName: AUDIO_BUCKET_NAME,
  };
}

export async function verifyAudioObject(objectKey: string) {
  const bucket = getAudioBucket();
  const info = await bucket.info(objectKey);
  return {
    key: objectKey,
    size: info.size,
    contentType: info.contentType,
  };
}

export async function createSignedAudioReadUrl(objectKey: string) {
  const bucket = getAudioBucket();
  const result = await bucket.signedReadUrl(objectKey, {
    expiresIn: '5m',
  });
  return {
    url: result.url,
    expiresAt: result.expiresAt,
  };
}
