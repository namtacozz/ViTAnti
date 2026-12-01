import { REPOSITORY_LATEST_DOWNLOAD_URL } from '@/shared/constants/repository';

const WINDOWS_UPDATE_BASE_URL = REPOSITORY_LATEST_DOWNLOAD_URL;

export function getWindowsUpdateBaseUrl({
  platform = process.platform,
  arch = process.arch,
}: {
  platform?: NodeJS.Platform;
  arch?: NodeJS.Architecture;
} = {}) {
  return `${WINDOWS_UPDATE_BASE_URL}/${platform}/${arch}`;
}

export function getWindowsNsisUpdateBaseUrl(_arch: NodeJS.Architecture = process.arch): string {
  return WINDOWS_UPDATE_BASE_URL;
}
