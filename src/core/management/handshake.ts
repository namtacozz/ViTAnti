import { createHash } from 'node:crypto';
import { app } from 'electron';

export const CORE_OWNER_EPOCH_HEADER = 'x-core-owner-epoch';

export interface CoreHandshake {
  pid: number;
  epoch: string;
  profile: string;
  ready?: boolean;
}

export function getProfileFingerprint(): string {
  let profilePath = process.env.ANTIGRAVITY_PROFILE_DIR || process.cwd();
  try {
    profilePath = app?.getPath?.('userData') || profilePath;
  } catch {
    // Fallback when running outside Electron app context
  }
  return createHash('sha256').update(profilePath).digest('hex').slice(0, 16);
}
