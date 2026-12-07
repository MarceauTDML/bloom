import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { storageConfig } from '../config/storage.config';
import { AppError } from '../types/api.types';

function resolveSafeLocalPath(storageKey: string): string {
  const safeBase = path.resolve(storageConfig.localDir);
  const resolved = path.resolve(safeBase, storageKey);
  if (!resolved.startsWith(safeBase + path.sep) && resolved !== safeBase) {
    throw new AppError(400, 'INVALID_STORAGE_KEY', 'Clé de stockage fichier invalide.');
  }
  return resolved;
}

export const storageService = {
  async saveBuffer(
    buffer: Buffer,
    extension: string,
    prefix = 'doc'
  ): Promise<{ storageKey: string; fileSize: number }> {
    await fs.mkdir(storageConfig.localDir, { recursive: true });
    const normalizedExt = extension.startsWith('.') ? extension.toLowerCase() : `.${extension.toLowerCase()}`;
    const storageKey = `${prefix}-${Date.now()}-${crypto.randomUUID()}${normalizedExt}`;
    const targetPath = resolveSafeLocalPath(storageKey);
    await fs.writeFile(targetPath, buffer);
    return {
      storageKey,
      fileSize: buffer.byteLength,
    };
  },

  async getFilePath(storageKey: string): Promise<string> {
    const filePath = resolveSafeLocalPath(storageKey);
    try {
      await fs.access(filePath);
      return filePath;
    } catch {
      throw new AppError(404, 'FILE_NOT_FOUND', 'Le fichier demandé est introuvable sur le stockage.');
    }
  },

  async deleteFile(storageKey: string): Promise<void> {
    const filePath = resolveSafeLocalPath(storageKey);
    try {
      await fs.unlink(filePath);
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }
  },
};
