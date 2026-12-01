import { LogSourceSchema } from '@/modules/app-shell/diagnostic-logs/schema';
import { createErrorDiagnosticClient } from '@/modules/error-diagnostics/public';
import { CloudAccountSwitchStatusSchema } from '@/modules/cloud-account/services/cloud-account-switch-status.schema';
import {
  CloudAccountAlertPolicySchema,
  type CloudAccountAlertPolicyUpdate,
} from '@/modules/cloud-account/services/cloud-account-alert-policy.schema';
import {
  ServiceConfigSnapshotSchema,
  ServiceConfigWriteResultSchema,
  ServiceSecretRevealSchema,
  type ServiceConfigUpdate,
  type ServiceSecretWrite,
  type ServiceSecretName,
} from '@/modules/config/service-config.schema';
import {
  LocalAccountImportPreviewSchema,
  LocalAccountImportResultSchema,
  LocalAccountImportDiscardResultSchema,
  LocalAccountPostImportTaskSnapshotSchema,
} from '@/modules/cloud-account/local-import/transport.schema';
import { AccountOwnerEventBatchSchema } from '@/modules/cloud-account/services/account-owner-events.schema';
import {
  CloudAccountCredentialImportResultSchema,
  type CloudAccountCredentialImportInput,
} from '@/modules/cloud-account/services/cloud-account-credential-import.schema';
import {
  CloudMonitorModelsSchema,
  CloudMonitorWarmupSchema,
  CloudMonitorMutationResultSchema,
} from '@/modules/cloud-account/services/cloud-account-monitor.schema';
import type { AutoSwitchModelConfig } from '@/modules/cloud-account/types';
import type { WeeklyWarmupConfig } from '@/modules/cloud-account/services/weekly-warmup-contract';
import {
  CloudAccountImportSummarySchema,
  type CloudAccountImportSummary,
  type ImportStrategy,
} from '@/modules/cloud-account/services/cloud-account-file.schema';
import { createORPCClient, ORPCError } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { RouterClient } from '@orpc/server';
import { z } from 'zod';
import { getManagementEndpoint } from '@/core/management/endpoint';
import { CloudAccountSummarySchema } from '@/modules/cloud-account/services/cloud-account-summary.schema';
import { CloudAccountViewSchema } from '@/modules/cloud-account/services/cloud-account-view';
import { CloudAccountMutationResultSchema } from '@/modules/cloud-account/services/cloud-account-mutation.schema';
import {
  AccountProjectIdResultSchema,
  type FetchAccountProjectIdInput,
  type GetAccountProjectIdInput,
  type SetAccountProjectIdInput,
} from '@/modules/cloud-account/services/cloud-account-project-id.schema';
import {
  CloudAccountRoutingResultSchema,
  type SetCloudAccountRoutingInput,
} from '@/modules/cloud-account/services/cloud-account-routing.schema';
import {
  ActiveOAuthClientSchema,
  OAuthClientDescriptorSchema,
  SetActiveOAuthClientResultSchema,
  type OAuthClientDescriptor,
} from '@/modules/cloud-account/services/oauth-client-preference.schema';
import { createLocalRpcFetch } from './local-fetch';
import { CORE_ACCOUNT_MUTATION_TIMEOUT_MS } from './timeouts';
import type { CoreRpcRouter } from './router';
import type { AntigravityAppTarget } from '@/shared/platform/antigravityAppTarget';
import { CloudAccountSecurityStatusSchema } from '@/modules/cloud-account/services/cloud-account-security-status.schema';
import { AccountValidationUrlResultSchema } from '@/modules/cloud-account/services/account-validation-link.schema';
import { CloudAccountSwitchResultSchema } from '@/modules/cloud-account/services/cloud-account-switch.schema';
import { parseCloudAccountSwitchORPCErrorData } from '@/modules/cloud-account/services/cloud-account-switch.schema';
import { CloudSwitchDiagnosticSchema } from '@/modules/cloud-account/diagnostics';
import { OperationContext } from '@/shared/observability/operationContext';
import {
  CloudIdentityProfileSchema,
  CloudIdentityProfilesSnapshotSchema,
  CloudIdentityProfileMutationResultSchema,
} from '@/modules/cloud-account/services/cloud-account-identity-profile.schema';
import type { DeviceProfile, DeviceProfilesSnapshot } from '@/modules/identity-profile/types';

import { createLocalAccountClient } from '@/modules/account/services/local-account-client';
import type { LocalAccountOperations } from '@/modules/account/services/local-account-owner.service';

export class CoreRpcClient {
  readonly errorDiagnostics: import('@/modules/error-diagnostics/public').ErrorDiagnosticOperations;
  async diagnosticLogs(until: number) {
    return LogSourceSchema.parse(await this.rpc.diagnosticLogs({ until }));
  }
  async setErrorReportingEnabled(enabled: boolean): Promise<void> {
    await this.rpc.errorReporting.setEnabled({ enabled });
  }
  readonly endpoint: string;
  readonly localAccounts: LocalAccountOperations;
  async readAccountAlertPolicy() {
    return CloudAccountAlertPolicySchema.parse(await this.rpc.accountAlertPolicy.read());
  }
  async updateAccountAlertPolicy(input: CloudAccountAlertPolicyUpdate) {
    return CloudAccountAlertPolicySchema.parse(
      await this.accountMutationRpc.accountAlertPolicy.update(input),
    );
  }
  async readServiceConfig() {
    return ServiceConfigSnapshotSchema.parse(await this.rpc.serviceConfig.read());
  }
  async updateServiceConfig(input: ServiceConfigUpdate) {
    return ServiceConfigWriteResultSchema.parse(
      await this.accountMutationRpc.serviceConfig.update(input),
    );
  }
  async writeServiceSecret(input: ServiceSecretWrite) {
    return ServiceConfigWriteResultSchema.parse(
      await this.accountMutationRpc.serviceConfig.writeSecret(input),
    );
  }
  async revealServiceSecret(name: ServiceSecretName) {
    return ServiceSecretRevealSchema.parse(await this.rpc.serviceConfig.revealSecret({ name }));
  }
  async generateServiceApiKey() {
    return ServiceConfigWriteResultSchema.parse(
      await this.accountMutationRpc.serviceConfig.generateKey(),
    );
  }
  private readonly rpc: RouterClient<CoreRpcRouter>;
  private readonly accountMutationRpc: RouterClient<CoreRpcRouter>;

  constructor(endpoint: string = getManagementEndpoint(), timeoutMs?: number, ownerEpoch?: string) {
    this.endpoint = endpoint;
    const connect = (requestTimeoutMs?: number): RouterClient<CoreRpcRouter> =>
      createORPCClient<RouterClient<CoreRpcRouter>>(
        new RPCLink({
          url: 'http://localhost/rpc',
          fetch: createLocalRpcFetch(endpoint, requestTimeoutMs, ownerEpoch),
        }),
      );
    this.rpc = connect(timeoutMs);
    this.accountMutationRpc = connect(timeoutMs ?? CORE_ACCOUNT_MUTATION_TIMEOUT_MS);
    this.errorDiagnostics = createErrorDiagnosticClient(this.accountMutationRpc.errorDiagnostics);
    this.localAccounts = createLocalAccountClient(
      this.rpc.localAccount,
      this.accountMutationRpc.localAccount,
    );
  }

  async importAccountFile(
    filePath: string,
    strategy: ImportStrategy,
  ): Promise<CloudAccountImportSummary> {
    return CloudAccountImportSummarySchema.parse(
      await this.accountMutationRpc.accountFileImport({ filePath, strategy }),
    );
  }

  async exportAccountFile(filePath: string, stripTokens: boolean): Promise<{ status: 'saved' }> {
    return z
      .strictObject({ status: z.literal('saved') })
      .parse(await this.accountMutationRpc.accountFileExport({ filePath, stripTokens }));
  }

  async getAutoSwitchEnabled(): Promise<boolean> {
    return z.boolean().parse(await this.rpc.monitorGetAutoSwitchEnabled());
  }
  async setAutoSwitchEnabled(enabled: boolean): Promise<void> {
    CloudMonitorMutationResultSchema.parse(
      await this.accountMutationRpc.monitorSetAutoSwitchEnabled({ enabled }),
    );
  }
  async getAutoSwitchModelsConfig(): Promise<Record<string, AutoSwitchModelConfig>> {
    return CloudMonitorModelsSchema.parse(await this.rpc.monitorGetAutoSwitchModelsConfig());
  }
  async setAutoSwitchModelsConfig(config: Record<string, AutoSwitchModelConfig>): Promise<void> {
    CloudMonitorMutationResultSchema.parse(
      await this.accountMutationRpc.monitorSetAutoSwitchModelsConfig(config),
    );
  }
  async forcePoll(): Promise<void> {
    CloudMonitorMutationResultSchema.parse(await this.accountMutationRpc.monitorForcePoll());
  }
  async getWeeklyWarmupConfig(): Promise<WeeklyWarmupConfig> {
    return CloudMonitorWarmupSchema.parse(await this.rpc.monitorGetWeeklyWarmupConfig());
  }
  async setWeeklyWarmupConfig(config: WeeklyWarmupConfig): Promise<void> {
    CloudMonitorMutationResultSchema.parse(
      await this.accountMutationRpc.monitorSetWeeklyWarmupConfig(config),
    );
  }

  async readAccountOwnerEvents(epoch: string | undefined, after: number) {
    return AccountOwnerEventBatchSchema.parse(await this.rpc.accountEvents({ epoch, after }));
  }

  async localImportPreview() {
    return LocalAccountImportPreviewSchema.parse(
      await this.accountMutationRpc.localImport.preview(),
    );
  }
  async importCloudAccountCredential(input: CloudAccountCredentialImportInput) {
    return CloudAccountCredentialImportResultSchema.parse(
      await this.accountMutationRpc.credentialImport.importToken(input),
    );
  }
  async localImportConfirm(sessionId: string) {
    return LocalAccountImportResultSchema.parse(
      await this.accountMutationRpc.localImport.confirm({ sessionId }),
    );
  }
  async localImportDiscard(sessionId: string) {
    return LocalAccountImportDiscardResultSchema.parse(
      await this.rpc.localImport.discard({ sessionId }),
    );
  }
  async localImportStatus(taskId: string) {
    return LocalAccountPostImportTaskSnapshotSchema.parse(
      await this.rpc.localImport.getPostImportStatus({ taskId }),
    );
  }

  async accountSwitchStatus() {
    return CloudAccountSwitchStatusSchema.parse(await this.rpc.accountSwitchStatus());
  }

  async ping(): Promise<'pong'> {
    return z.literal('pong').parse(await this.rpc.ping());
  }

  async accountSummaries(): Promise<z.infer<typeof CloudAccountSummarySchema>[]> {
    return z.array(CloudAccountSummarySchema).parse(await this.rpc.accountSummaries());
  }

  async accountViews(): Promise<z.infer<typeof CloudAccountViewSchema>[]> {
    return z.array(CloudAccountViewSchema).parse(await this.rpc.accountViews());
  }

  async accountSecurityStatus(): Promise<z.infer<typeof CloudAccountSecurityStatusSchema>> {
    return CloudAccountSecurityStatusSchema.parse(await this.rpc.accountSecurityStatus());
  }

  async resolveAccountValidationUrl(accountId: string): Promise<string> {
    return AccountValidationUrlResultSchema.parse(
      await this.rpc.accountValidationUrl({ accountId }),
    ).url;
  }

  async refreshAccountQuota(accountId: string): Promise<z.infer<typeof CloudAccountViewSchema>> {
    return CloudAccountViewSchema.parse(
      await this.accountMutationRpc.accountRefreshQuota({ accountId }),
    );
  }

  async clearServiceDisabled(accountId: string): Promise<void> {
    await this.accountMutationRpc.accountClearServiceDisabled({ accountId });
  }

  async syncFromIde(
    appTarget?: AntigravityAppTarget,
  ): Promise<z.infer<typeof CloudAccountViewSchema> | null> {
    return CloudAccountViewSchema.nullable().parse(
      await this.accountMutationRpc.accountSyncFromIde({ appTarget }),
    );
  }

  async switchCloudAccount(accountId: string, appTarget?: AntigravityAppTarget): Promise<void> {
    const operation = new OperationContext('cloud-account-switch');
    try {
      CloudAccountSwitchResultSchema.parse(
        await this.accountMutationRpc.accountSwitch({
          accountId,
          appTarget,
          diagnosticId: operation.diagnosticId,
        }),
      );
    } catch (error) {
      const forwarded =
        error instanceof ORPCError ? parseCloudAccountSwitchORPCErrorData(error.data) : null;
      if (forwarded?.diagnostic?.diagnosticId === operation.diagnosticId) {
        throw error;
      }
      throw new ORPCError('INTERNAL_SERVER_ERROR', {
        message: 'Cloud account switch failed',
        data: {
          switchCode: 'switch-failed',
          diagnostic: CloudSwitchDiagnosticSchema.parse(
            operation.finish({
              stage: 'management-transport',
              reason: 'management-failed',
              target: appTarget ?? 'classic',
            }),
          ),
        },
      });
    }
  }

  async getIdentityProfiles(accountId: string): Promise<DeviceProfilesSnapshot> {
    return CloudIdentityProfilesSnapshotSchema.parse(
      await this.rpc.accountProfileGet({ accountId }),
    );
  }

  async previewIdentityProfile(): Promise<DeviceProfile> {
    return CloudIdentityProfileSchema.parse(await this.rpc.accountProfilePreview());
  }

  async bindIdentityProfile(
    accountId: string,
    mode: 'capture' | 'generate',
  ): Promise<DeviceProfile> {
    return CloudIdentityProfileSchema.parse(
      await this.accountMutationRpc.accountProfileBind({ accountId, mode }),
    );
  }

  async bindIdentityProfileWithPayload(
    accountId: string,
    profile: DeviceProfile,
  ): Promise<DeviceProfile> {
    return CloudIdentityProfileSchema.parse(
      await this.accountMutationRpc.accountProfileBindPayload({ accountId, profile }),
    );
  }

  async restoreIdentityProfileRevision(
    accountId: string,
    versionId: string,
  ): Promise<DeviceProfile> {
    return CloudIdentityProfileSchema.parse(
      await this.accountMutationRpc.accountProfileRestoreRevision({ accountId, versionId }),
    );
  }

  async restoreBaselineProfile(accountId: string): Promise<DeviceProfile> {
    return CloudIdentityProfileSchema.parse(
      await this.accountMutationRpc.accountProfileRestoreBaseline({ accountId }),
    );
  }

  async deleteIdentityProfileRevision(accountId: string, versionId: string): Promise<void> {
    CloudIdentityProfileMutationResultSchema.parse(
      await this.accountMutationRpc.accountProfileDeleteRevision({ accountId, versionId }),
    );
  }

  async setAccountProxy(accountId: string, proxyUrl: string | null): Promise<void> {
    CloudAccountMutationResultSchema.parse(await this.rpc.accountSetProxy({ accountId, proxyUrl }));
  }

  async getAccountProjectId(input: GetAccountProjectIdInput) {
    return AccountProjectIdResultSchema.parse(await this.rpc.getAccountProjectId(input));
  }

  async setAccountProjectId(input: SetAccountProjectIdInput) {
    return AccountProjectIdResultSchema.parse(
      await this.accountMutationRpc.setAccountProjectId(input),
    );
  }

  async fetchAccountProjectId(input: FetchAccountProjectIdInput) {
    return AccountProjectIdResultSchema.parse(
      await this.accountMutationRpc.fetchAccountProjectId(input),
    );
  }

  async setAccountRouting(input: SetCloudAccountRoutingInput): Promise<void> {
    CloudAccountRoutingResultSchema.parse(await this.rpc.accountSetRouting(input));
  }

  async deleteCloudAccount(accountId: string): Promise<void> {
    CloudAccountMutationResultSchema.parse(await this.rpc.accountDelete({ accountId }));
  }

  async listOAuthClients(): Promise<OAuthClientDescriptor[]> {
    return z.array(OAuthClientDescriptorSchema).parse(await this.rpc.oauthClientList());
  }

  async getActiveOAuthClient(): Promise<string> {
    return ActiveOAuthClientSchema.parse(await this.rpc.oauthClientActive()).client_key;
  }

  async setActiveOAuthClient(clientKey: string): Promise<void> {
    SetActiveOAuthClientResultSchema.parse(await this.rpc.oauthClientSet({ clientKey }));
  }
}
