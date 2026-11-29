import { getLocalEndpoint } from '@/core/local-endpoint';

export function getManagementEndpoint(platform: NodeJS.Platform = process.platform): string {
  return getLocalEndpoint('core-management-v1', platform);
}
