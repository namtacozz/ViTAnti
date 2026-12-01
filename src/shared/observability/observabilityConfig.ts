export interface ObservabilityConfig {
  errorReportingEnabled: boolean;
  telemetryEnabled: boolean;
}

export function getQuickObservabilityConfig(
  _reportError?: (message: string, error: unknown) => void,
  _desktopPreferencesPath?: string,
): ObservabilityConfig {
  return {
    errorReportingEnabled: false,
    telemetryEnabled: false,
  };
}
