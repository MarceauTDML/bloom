import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';
import { storageConfig } from '../config/storage.config';
import { AppError } from '../types/api.types';

const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(storageConfig.localDir, { recursive: true });
    cb(null, storageConfig.localDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, safeName);
  },
});

function documentFileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void {
  if (!storageConfig.allowedMimeTypes.includes(file.mimetype)) {
    cb(
      new AppError(
        400,
        'UNSUPPORTED_FILE_TYPE',
        `Type de fichier non autorisé (${file.mimetype}).`
      )
    );
    return;
  }
  cb(null, true);
}

function csvFileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void {
  const isCsvMime =
    file.mimetype === 'text/csv' ||
    file.mimetype === 'application/csv' ||
    file.mimetype === 'application/vnd.ms-excel' ||
    file.originalname.toLowerCase().endsWith('.csv');

  if (!isCsvMime) {
    cb(new AppError(400, 'INVALID_CSV_FILE', 'Seuls les fichiers CSV (.csv) sont acceptés.'));
    return;
  }
  cb(null, true);
}

export const uploadDocument = multer({
  storage: storageConfig.driver === 'local' ? diskStorage : multer.memoryStorage(),
  limits: {
    fileSize: storageConfig.maxFileSizeBytes,
  },
  fileFilter: documentFileFilter,
});

export const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: storageConfig.maxFileSizeBytes,
  },
  fileFilter: csvFileFilter,
});
