import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from './env.config';

export interface StorageConfig {
  driver: 'local' | 's3';
  localDir: string;
  maxFileSizeBytes: number;
  allowedMimeTypes: readonly string[];
  s3: {
    endpoint: string;
    region: string;
    bucket: string;
    accessKey: string;
    secretKey: string;
  };
}

export const ALLOWED_DOCUMENT_MIME_TYPES: readonly string[] = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'text/plain',
];

export const storageConfig: StorageConfig = {
  driver: env.STORAGE_DRIVER,
  localDir: path.resolve(process.cwd(), env.STORAGE_LOCAL_DIR),
  maxFileSizeBytes: env.UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024,
  allowedMimeTypes: ALLOWED_DOCUMENT_MIME_TYPES,
  s3: {
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKey: env.S3_ACCESS_KEY,
    secretKey: env.S3_SECRET_KEY,
  },
};

export async function ensureLocalStorageDir(): Promise<void> {
  if (storageConfig.driver === 'local') {
    await fs.mkdir(storageConfig.localDir, { recursive: true });
  }
}
