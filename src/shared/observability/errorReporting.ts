import type { OperationReport, ReportingReceipt } from './operationDiagnostic';

export interface ErrorReportingRuntime {
  initialize(): void;
  report: (payload: unknown) => string | undefined;
  flush(timeoutMs: number): Promise<boolean>;
}

export function configureErrorReportingRuntime(
  _adapter: ErrorReportingRuntime,
  _enabled: boolean,
  _hasDsn: boolean,
): void {}

export function setErrorReportingEnabled(_enabled: boolean): void {}

export function reportOperationFailure(_operation: OperationReport): ReportingReceipt {
  return { state: 'not-reported', reason: 'disabled' };
}

export async function flushErrorReporting(_timeoutMs = 2_000): Promise<void> {}
