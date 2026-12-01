export interface ModelAvailabilityEntry {
  accountId: string;
  modelId: string;
  available: boolean;
  status: 'available' | 'rate_limited' | 'quota_exhausted' | 'unavailable';
  reason?: string;
  detectedAt: number;
  unavailableUntil: number;
  message?: string | null;
}

const EMPTY_AVAILABILITY: ModelAvailabilityEntry[] = [];

export function useAccountModelAvailability(_accountId: string) {
  return EMPTY_AVAILABILITY;
}
