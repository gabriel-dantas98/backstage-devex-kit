import { resolvePackagePath } from '@backstage/backend-plugin-api';
import fs from 'fs';
import path from 'path';
import type { Response } from 'express';

export const MEDIA_FILES: Record<string, string> = {
  'rollout.gif': 'image/gif',
  'rollout.mp4': 'video/mp4',
  'rollout.vtt': 'text/vtt; charset=utf-8',
};

export const mediaAssetsDir = (): string => {
  const candidates = [
    resolvePackagePath(
      '@devex-kit/backstage-plugin-platform-bots-backend',
      'dev/assets',
    ),
    path.resolve(process.cwd(), 'dev/assets'),
    path.resolve(process.cwd(), 'plugins/platform-bots-backend/dev/assets'),
  ];
  return candidates.find(dir => fs.existsSync(dir)) ?? candidates[0]!;
};

/** Local demo fixtures only. Names are a whitelist, not a path. */
export const sendMedia = (name: string | undefined, res: Response): void => {
  if (!name || !Object.prototype.hasOwnProperty.call(MEDIA_FILES, name)) {
    res.status(404).end();
    return;
  }
  const root = path.resolve(mediaAssetsDir());
  const file = path.resolve(root, name);
  if (!file.startsWith(`${root}${path.sep}`) || !fs.existsSync(file)) {
    res.status(404).end();
    return;
  }
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.type(MEDIA_FILES[name] ?? 'application/octet-stream');
  res.sendFile(file);
};
