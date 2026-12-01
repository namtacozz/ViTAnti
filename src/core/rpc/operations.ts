import type { LocalAccountOperations } from '@/modules/account/services/local-account-owner.service';
import type { getCloudAccountSwitchStatus } from '@/modules/cloud-account/services/cloud-account-switch-status.service';
import type { ServiceConfigOperations } from '@/modules/config/service-config.service';
import type { CloudAccountAlertPolicyOperations } from '@/modules/cloud-account/services/cloud-account-alert-policy.service';
import type { LocalAccountImportOwner } from '@/modules/cloud-account/local-import/transport.router';
import type { CloudAccountCredentialImport } from '@/modules/cloud-account/services/cloud-account-credential-import.schema';
import type { accountOwnerEvents } from '@/modules/cloud-account/services/account-owner-events.service';
import type { cloudAccountMonitorControl } from '@/modules/cloud-account/services/cloud-account-monitor-control.service';
import type {
  importCloudAccountFile,
  exportCloudAccountFile,
} from '@/modules/cloud-account/services/cloud-account-file.service';
import type { ImportStrategy } from '@/modules/cloud-account/services/cloud-account-file.schema';
import type { z } from 'zod';
import type { listCloudAccountSummaries } from '@/modules/cloud-account/services/cloud-account-summary.service';
import type { CloudAccountViewSchema } from '@/modules/cloud-account/services/cloud-account-view';
import type { cloudAccountListService } from '@/modules/cloud-account/services/cloud-account-list.service';
import type { CloudAccountMutationResultSchema } from '@/modules/cloud-account/services/cloud-account-mutation.schema';
import type { SetCloudAccountRoutingInput } from '@/modules/cloud-account/services/cloud-account-routing.schema';
import type { CloudAccountProjectIdOperations } from '@/modules/cloud-account/services/cloud-account-project-id.schema';
import type { CloudAccountSecurityStatus } from '@/modules/cloud-account/services/cloud-account-security-status.schema';
import type { AccountValidationUrlResultSchema } from '@/modules/cloud-account/services/account-validation-link.schema';
import type { CloudAccountSwitchResultSchema } from '@/modules/cloud-account/services/cloud-account-switch.schema';
import type {
  bindCloudIdentityProfile,
  bindCloudIdentityProfileWithPayload,
  getCloudIdentityProfiles,
  previewGenerateCloudIdentityProfile,
  restoreCloudBaselineProfile,
  restoreCloudIdentityProfileRevision,
} from '@/modules/cloud-account/services/cloud-account-identity-profile.service';
import type { CloudIdentityProfileMutationResultSchema } from '@/modules/cloud-account/services/cloud-account-identity-profile.schema';
import type { DeviceProfile } from '@/modules/identity-profile/types';
import type { AntigravityAppTarget } from '@/shared/platform/antigravityAppTarget';
import type { listOAuthClients } from '@/modules/cloud-account/services/cloud-account-oauth-settings.service';
import type {
  ActiveOAuthClientSchema,
  SetActiveOAuthClientResultSchema,
} from '@/modules/cloud-account/services/oauth-client-preference.schema';
import { ErrorReportingOperations } from '@/modules/config/error-reporting.service';

export interface CoreRpcOperations {
  errorDiagnostics: import('@/modules/error-diagnostics/public').ErrorDiagnosticOperations;
  diagnosticLogs: import('@/modules/app-shell/diagnostic-logs/core-router').CoreLogReader;
  errorReporting: ErrorReportingOperations;
  localAccount: LocalAccountOperations;
  accountAlertPolicy: CloudAccountAlertPolicyOperations;
  serviceConfig: ServiceConfigOperations;
  accountSwitchStatus: typeof getCloudAccountSwitchStatus;
  localImport: LocalAccountImportOwner;
  importCloudAccountCredential: CloudAccountCredentialImport;
  accountEvents: typeof accountOwnerEvents.read;
  monitor: typeof cloudAccountMonitorControl;
  accountFileImport(
    filePath: string,
    strategy: ImportStrategy,
  ): ReturnType<typeof importCloudAccountFile>;
  accountFileExport(
    filePath: string,
    stripTokens: boolean,
  ): ReturnType<typeof exportCloudAccountFile>;
  accountSummaries(): ReturnType<typeof listCloudAccountSummaries>;
  accountViews(): ReturnType<typeof cloudAccountListService.listViews>;
  accountSecurityStatus(): CloudAccountSecurityStatus;
  accountValidationUrl(
    accountId: string,
  ): Promise<z.infer<typeof AccountValidationUrlResultSchema>>;
  accountRefreshQuota(accountId: string): Promise<z.infer<typeof CloudAccountViewSchema>>;
  accountClearServiceDisabled(accountId: string): Promise<void>;
  accountSyncFromIde(
    appTarget?: AntigravityAppTarget,
  ): Promise<z.infer<typeof CloudAccountViewSchema> | null>;
  accountSwitch(
    accountId: string,
    appTarget?: AntigravityAppTarget,
    diagnosticId?: string,
  ): Promise<z.infer<typeof CloudAccountSwitchResultSchema>>;
  accountProfileGet(accountId: string): ReturnType<typeof getCloudIdentityProfiles>;
  accountProfilePreview(): ReturnType<typeof previewGenerateCloudIdentityProfile>;
  accountProfileBind(
    accountId: string,
    mode: 'capture' | 'generate',
  ): ReturnType<typeof bindCloudIdentityProfile>;
  accountProfileBindPayload(
    accountId: string,
    profile: DeviceProfile,
  ): ReturnType<typeof bindCloudIdentityProfileWithPayload>;
  accountProfileRestoreRevision(
    accountId: string,
    versionId: string,
  ): ReturnType<typeof restoreCloudIdentityProfileRevision>;
  accountProfileRestoreBaseline(accountId: string): ReturnType<typeof restoreCloudBaselineProfile>;
  accountProfileDeleteRevision(
    accountId: string,
    versionId: string,
  ): Promise<z.infer<typeof CloudIdentityProfileMutationResultSchema>>;
  accountSetProxy(
    accountId: string,
    proxyUrl: string | null,
  ): Promise<z.infer<typeof CloudAccountMutationResultSchema>>;
  accountProjectId: CloudAccountProjectIdOperations;
  accountSetRouting?(
    input: SetCloudAccountRoutingInput,
  ): Promise<z.infer<typeof CloudAccountMutationResultSchema>>;
  accountDelete(accountId: string): Promise<z.infer<typeof CloudAccountMutationResultSchema>>;
  oauthClientList(): ReturnType<typeof listOAuthClients>;
  oauthClientActive(): z.infer<typeof ActiveOAuthClientSchema>;
  oauthClientSet(clientKey: string): z.infer<typeof SetActiveOAuthClientResultSchema>;
}

export interface CoreRpcWorkLifecycle {
  closeAccountMutationAdmission(): void;
  drainAccountMutations(): Promise<void>;
}
