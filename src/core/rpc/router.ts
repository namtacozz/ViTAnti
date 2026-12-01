import type { CoreRpcOperations, CoreRpcWorkLifecycle } from './operations';
import { createDiagnosticLogCoreRouter } from '@/modules/app-shell/diagnostic-logs/core-router';
import { readDiagnosticLogs } from '@/modules/app-shell/diagnostic-logs/read-logs';
import {
  errorReportingService,
  createErrorReportingRouter,
} from '@/modules/config/error-reporting.service';
export type { CoreRpcOperations, CoreRpcWorkLifecycle } from './operations';
import { localAccountOwner } from '@/modules/account/services/local-account-owner.service';
import { createLocalAccountRouter } from '@/modules/account/services/local-account.router';
import { getCloudAccountSwitchStatus } from '@/modules/cloud-account/services/cloud-account-switch-status.service';
import { deleteCloudAccount } from '@/modules/cloud-account/services/cloud-account-deletion.service';
import { serviceConfigService } from '@/modules/config/service-config.service';
import {
  errorDiagnosticOwner,
  createErrorDiagnosticRouter,
} from '@/modules/error-diagnostics/public';
import { ConfigManager } from '@/modules/config/ipc/manager';
import {
  createServiceConfigRouter,
  createAccountAlertPolicyRouter,
} from '@/modules/config/service-config.router';
import { cloudAccountAlertPolicy } from '@/modules/cloud-account/services/cloud-account-alert-policy.service';
import { CloudAccountSwitchStatusSchema } from '@/modules/cloud-account/services/cloud-account-switch-status.schema';
import { toCloudAccountSwitchStatusError } from '@/modules/cloud-account/services/cloud-account-switch-status.error';
import { localAccountImportCoordinator } from '@/modules/cloud-account/local-import/local-account-import-coordinator.service';
import { createLocalAccountImportRouter } from '@/modules/cloud-account/local-import/transport.router';
import { createCloudAccountCredentialImportRouter } from '@/modules/cloud-account/services/cloud-account-credential-import.transport';
import { importCloudAccountRefreshToken } from '@/modules/cloud-account/services/cloud-account-credential-import.service';
import { accountOwnerEvents } from '@/modules/cloud-account/services/account-owner-events.service';
import { setCloudAccountRouting } from '@/modules/cloud-account/services/cloud-account-routing.service';
import {
  AccountOwnerEventReadInputSchema,
  AccountOwnerEventBatchSchema,
} from '@/modules/cloud-account/services/account-owner-events.schema';
import { createCloudMonitorCoreRouter } from '@/modules/cloud-account/ipc/cloud-monitor-core-router';
import { cloudAccountMonitorControl } from '@/modules/cloud-account/services/cloud-account-monitor-control.service';
import {
  importCloudAccountFile,
  exportCloudAccountFile,
} from '@/modules/cloud-account/services/cloud-account-file.service';
import { localAccountPostImportService } from '@/modules/cloud-account/local-import/local-account-post-import.service';
import {
  CloudAccountImportFileInputSchema,
  CloudAccountExportFileInputSchema,
  CloudAccountImportSummarySchema,
} from '@/modules/cloud-account/services/cloud-account-file.schema';
import { toCloudAccountFileORPCError } from '@/modules/cloud-account/services/cloud-account-file.error';
import { os } from '@orpc/server';
import { z } from 'zod';
import { CloudAccountSummarySchema } from '@/modules/cloud-account/services/cloud-account-summary.schema';
import { listCloudAccountSummaries } from '@/modules/cloud-account/services/cloud-account-summary.service';
import {
  CloudAccountViewSchema,
  projectCloudAccountView,
} from '@/modules/cloud-account/services/cloud-account-view';
import { cloudAccountListService } from '@/modules/cloud-account/services/cloud-account-list.service';
import { CloudAccountRepo } from '@/modules/cloud-account/persistence/cloudHandler';
import { cloudAccountProjectId } from '@/modules/cloud-account/services/cloud-account-project-id.service';
import { createCloudAccountProjectIdProcedures } from '@/modules/cloud-account/ipc/cloud-account-project-id-router';
import {
  CloudAccountMutationResultSchema,
  CloudAccountIdSchema,
  DeleteCloudAccountInputSchema,
  SetCloudAccountProxyInputSchema,
} from '@/modules/cloud-account/services/cloud-account-mutation.schema';
import {
  CloudAccountRoutingResultSchema,
  SetCloudAccountRoutingInputSchema,
} from '@/modules/cloud-account/services/cloud-account-routing.schema';
import { refreshAccountQuotaCore } from '@/modules/cloud-account/services/cloud-account-quota-refresh.service';
import { clearServiceDisabledManually } from '@/modules/cloud-account/services/CloudAccountHealthService';
import { cloudAccountWeeklyWarmupRunner } from '@/modules/cloud-account/services/cloud-account-weekly-warmup-runner';
import { syncIdeAccountView } from '@/modules/cloud-account/services/ide-account-sync.service';
import { SyncFromIdeInputSchema } from '@/modules/cloud-account/services/ide-account-sync.schema';
import { toSyncLocalAccountORPCError } from '@/modules/cloud-account/services/ide-account-sync-error';
import { CloudAccountSecurityStatusSchema } from '@/modules/cloud-account/services/cloud-account-security-status.schema';
import { resolveTrustedAccountValidationUrl } from '@/modules/cloud-account/services/account-validation-link.service';
import { AccountValidationUrlResultSchema } from '@/modules/cloud-account/services/account-validation-link.schema';
import { toAccountValidationLinkORPCError } from '@/modules/cloud-account/services/account-validation-link.error';
import { switchCloudAccountCore } from '@/modules/cloud-account/services/cloud-account-switch.service';
import {
  CoreCloudAccountSwitchInputSchema,
  CloudAccountSwitchResultSchema,
} from '@/modules/cloud-account/services/cloud-account-switch.schema';
import { toCloudAccountSwitchORPCError } from '@/modules/cloud-account/services/cloud-account-switch.error';
import {
  bindCloudIdentityProfile,
  bindCloudIdentityProfileWithPayload,
  deleteCloudIdentityProfileRevision,
  getCloudIdentityProfiles,
  previewGenerateCloudIdentityProfile,
  restoreCloudBaselineProfile,
  restoreCloudIdentityProfileRevision,
} from '@/modules/cloud-account/services/cloud-account-identity-profile.service';
import {
  CloudIdentityProfileAccountInputSchema,
  CloudIdentityProfileBindInputSchema,
  CloudIdentityProfilePayloadInputSchema,
  CloudIdentityProfileRevisionInputSchema,
  CloudIdentityProfileSchema,
  CloudIdentityProfilesSnapshotSchema,
  CloudIdentityProfileMutationResultSchema,
} from '@/modules/cloud-account/services/cloud-account-identity-profile.schema';
import { toCloudIdentityProfileORPCError } from '@/modules/cloud-account/services/cloud-account-identity-profile.error';

import {
  getActiveOAuthClient,
  listOAuthClients,
  setActiveOAuthClient,
} from '@/modules/cloud-account/services/cloud-account-oauth-settings.service';
import {
  ActiveOAuthClientSchema,
  OAuthClientDescriptorSchema,
  SetActiveOAuthClientInputSchema,
  SetActiveOAuthClientResultSchema,
} from '@/modules/cloud-account/services/oauth-client-preference.schema';
import type { CoreService } from '@/core/core-service';

export function createCoreRpcOperations(
  _core?: Partial<CoreService>,
): CoreRpcOperations & CoreRpcWorkLifecycle {
  const inFlightAccountWork = new Set<Promise<unknown>>();
  let acceptingAccountMutations = true;

  async function runAccountMutation<T>(work: () => Promise<T>): Promise<T> {
    if (!acceptingAccountMutations) {
      throw new Error('Core account mutation is shutting down');
    }
    const task = work();
    inFlightAccountWork.add(task);
    try {
      return await task;
    } finally {
      inFlightAccountWork.delete(task);
    }
  }

  return {
    diagnosticLogs: (until) => readDiagnosticLogs('core', until),
    errorDiagnostics: errorDiagnosticOwner,
    localAccount: localAccountOwner,
    errorReporting: errorReportingService,
    serviceConfig: {
      read: serviceConfigService.read,
      revealSecret: serviceConfigService.revealSecret,
      update: (input) => runAccountMutation(() => serviceConfigService.update(input)),
      writeSecret: (input) => runAccountMutation(() => serviceConfigService.writeSecret(input)),
      generateKey: () => runAccountMutation(serviceConfigService.generateKey),
    },
    closeAccountMutationAdmission: () => {
      acceptingAccountMutations = false;
      errorDiagnosticOwner.closeAdmission();
      localAccountOwner.closeAdmission();
      cloudAccountAlertPolicy.closeAdmission();
      localAccountImportCoordinator.closeAdmission();
    },
    drainAccountMutations: async () => {
      await errorDiagnosticOwner.drain();
      await localAccountOwner.drain();
      await Promise.allSettled(Array.from(inFlightAccountWork));
      await localAccountImportCoordinator.drain();
      await localAccountPostImportService.drain();
      // Admitted account deletion/import and tool writes can still enqueue configuration work.
      serviceConfigService.closeAdmission();
      await serviceConfigService.drain();
    },
    accountAlertPolicy: {
      read: cloudAccountAlertPolicy.read,
      update: (input) => runAccountMutation(() => cloudAccountAlertPolicy.update(input)),
    },
    localImport: {
      preview: () => localAccountImportCoordinator.preview(),
      confirm: (sessionId) =>
        runAccountMutation(() => localAccountImportCoordinator.confirm(sessionId)),
      discard: (sessionId) => localAccountImportCoordinator.discard(sessionId),
      getPostImportStatus: (taskId) => localAccountImportCoordinator.getPostImportStatus(taskId),
    },
    importCloudAccountCredential: (input) =>
      runAccountMutation(() => importCloudAccountRefreshToken(input)),
    accountSwitchStatus: getCloudAccountSwitchStatus,
    accountEvents: (epoch, after) => accountOwnerEvents.read(epoch, after),
    monitor: {
      ...cloudAccountMonitorControl,
      forcePoll: () => runAccountMutation(cloudAccountMonitorControl.forcePoll),
      setAutoSwitchEnabled: (enabled) =>
        runAccountMutation(() => cloudAccountMonitorControl.setAutoSwitchEnabled(enabled)),
      setAutoSwitchModelsConfig: (config) =>
        runAccountMutation(() => cloudAccountMonitorControl.setAutoSwitchModelsConfig(config)),
      setWeeklyWarmupConfig: (config) =>
        runAccountMutation(() => cloudAccountMonitorControl.setWeeklyWarmupConfig(config)),
    },
    accountSummaries: listCloudAccountSummaries,
    accountViews: () => cloudAccountListService.listViews(),
    accountFileImport: (filePath, strategy) =>
      runAccountMutation(() => importCloudAccountFile(filePath, strategy)),
    accountFileExport: exportCloudAccountFile,
    accountSecurityStatus: () => ({ state: 'plaintext' }),
    accountValidationUrl: async (accountId) => {
      try {
        return { url: await resolveTrustedAccountValidationUrl(accountId) };
      } catch (error) {
        throw toAccountValidationLinkORPCError(error);
      }
    },
    accountRefreshQuota: (accountId) =>
      runAccountMutation(async () => {
        const account = await refreshAccountQuotaCore(accountId, {
          onPrimarySuccess: (refreshed) => cloudAccountWeeklyWarmupRunner.schedule([refreshed]),
          onRetrySuccess: (refreshed) => cloudAccountWeeklyWarmupRunner.schedule([refreshed]),
        });
        return projectCloudAccountView(account);
      }),
    accountClearServiceDisabled: (accountId) =>
      runAccountMutation(() => clearServiceDisabledManually(accountId)),
    accountSyncFromIde: (appTarget) =>
      runAccountMutation(async () => {
        try {
          return await syncIdeAccountView(appTarget);
        } catch (error) {
          throw toSyncLocalAccountORPCError(error);
        }
      }),
    accountSwitch: (accountId, appTarget, diagnosticId?: string) =>
      runAccountMutation(async () => {
        await switchCloudAccountCore(accountId, appTarget, { diagnosticId });
        return { success: true };
      }),
    accountProfileGet: getCloudIdentityProfiles,
    accountProfilePreview: previewGenerateCloudIdentityProfile,
    accountProfileBind: (accountId, mode) =>
      runAccountMutation(() => bindCloudIdentityProfile(accountId, mode)),
    accountProfileBindPayload: (accountId, profile) =>
      runAccountMutation(() => bindCloudIdentityProfileWithPayload(accountId, profile)),
    accountProfileRestoreRevision: (accountId, versionId) =>
      runAccountMutation(() => restoreCloudIdentityProfileRevision(accountId, versionId)),
    accountProfileRestoreBaseline: (accountId) =>
      runAccountMutation(() => restoreCloudBaselineProfile(accountId)),
    accountProfileDeleteRevision: (accountId, versionId) =>
      runAccountMutation(async () => {
        await deleteCloudIdentityProfileRevision(accountId, versionId);
        return { success: true };
      }),
    accountSetProxy: async (accountId, proxyUrl) => {
      CloudAccountRepo.setAccountProxy(accountId, proxyUrl);
      return { success: true };
    },
    accountProjectId: {
      getAccountProjectId: cloudAccountProjectId.getAccountProjectId,
      setAccountProjectId: (input) =>
        runAccountMutation(() => cloudAccountProjectId.setAccountProjectId(input)),
      fetchAccountProjectId: (input) =>
        runAccountMutation(() => cloudAccountProjectId.fetchAccountProjectId(input)),
    },
    accountSetRouting: (input) =>
      runAccountMutation(async () => {
        await setCloudAccountRouting(input);
        return { success: true };
      }),
    accountDelete: (accountId) =>
      runAccountMutation(async () => {
        await deleteCloudAccount(accountId);
        return { success: true };
      }),
    oauthClientList: listOAuthClients,
    oauthClientActive: () => ({ client_key: getActiveOAuthClient() }),
    oauthClientSet: (clientKey) => {
      setActiveOAuthClient(clientKey);
      return { success: true };
    },
  };
}

export function createCoreRpcRouter(operations: CoreRpcOperations) {
  return os.router({
    ...createCloudAccountProjectIdProcedures(() => operations.accountProjectId),
    diagnosticLogs: createDiagnosticLogCoreRouter(operations.diagnosticLogs),
    errorReporting: createErrorReportingRouter(operations.errorReporting),
    errorDiagnostics: createErrorDiagnosticRouter(operations.errorDiagnostics),
    localAccount: createLocalAccountRouter(operations.localAccount),
    accountAlertPolicy: createAccountAlertPolicyRouter(operations.accountAlertPolicy),
    serviceConfig: createServiceConfigRouter(operations.serviceConfig),
    accountFileImport: os
      .input(CloudAccountImportFileInputSchema)
      .output(CloudAccountImportSummarySchema)
      .handler(async ({ input }) => {
        try {
          return await operations.accountFileImport(input.filePath, input.strategy);
        } catch (error) {
          throw toCloudAccountFileORPCError(error, 'import-failed');
        }
      }),
    accountFileExport: os
      .input(CloudAccountExportFileInputSchema)
      .output(z.strictObject({ status: z.literal('saved') }))
      .handler(async ({ input }) => {
        try {
          return await operations.accountFileExport(input.filePath, input.stripTokens);
        } catch (error) {
          throw toCloudAccountFileORPCError(error, 'write-failed');
        }
      }),
    localImport: createLocalAccountImportRouter(operations.localImport),
    credentialImport: createCloudAccountCredentialImportRouter(
      operations.importCloudAccountCredential,
    ),
    ...createCloudMonitorCoreRouter(operations.monitor),
    accountSwitchStatus: os.output(CloudAccountSwitchStatusSchema).handler(() => {
      try {
        return operations.accountSwitchStatus();
      } catch {
        throw toCloudAccountSwitchStatusError();
      }
    }),
    accountEvents: os
      .input(AccountOwnerEventReadInputSchema)
      .output(AccountOwnerEventBatchSchema)
      .handler(({ input }) => operations.accountEvents(input.epoch, input.after)),
    ping: os.output(z.literal('pong')).handler(() => 'pong' as const),
    accountSummaries: os
      .output(z.array(CloudAccountSummarySchema))
      .handler(() => operations.accountSummaries()),
    accountViews: os
      .output(z.array(CloudAccountViewSchema))
      .handler(() => operations.accountViews()),
    accountSecurityStatus: os
      .output(CloudAccountSecurityStatusSchema)
      .handler(() => operations.accountSecurityStatus()),
    accountValidationUrl: os
      .input(z.strictObject({ accountId: CloudAccountIdSchema }))
      .output(AccountValidationUrlResultSchema)
      .handler(({ input }) => operations.accountValidationUrl(input.accountId)),
    accountRefreshQuota: os
      .input(z.strictObject({ accountId: CloudAccountIdSchema }))
      .output(CloudAccountViewSchema)
      .handler(({ input }) => operations.accountRefreshQuota(input.accountId)),
    accountClearServiceDisabled: os
      .input(z.strictObject({ accountId: CloudAccountIdSchema }))
      .output(z.void())
      .handler(({ input }) => operations.accountClearServiceDisabled(input.accountId)),
    accountSyncFromIde: os
      .input(SyncFromIdeInputSchema)
      .output(CloudAccountViewSchema.nullable())
      .handler(({ input }) => operations.accountSyncFromIde(input.appTarget)),
    accountSwitch: os
      .input(CoreCloudAccountSwitchInputSchema)
      .output(CloudAccountSwitchResultSchema)
      .handler(async ({ input }) => {
        try {
          return await operations.accountSwitch(
            input.accountId,
            input.appTarget,
            input.diagnosticId,
          );
        } catch (error) {
          throw toCloudAccountSwitchORPCError(error);
        }
      }),
    accountProfileGet: os
      .input(CloudIdentityProfileAccountInputSchema)
      .output(CloudIdentityProfilesSnapshotSchema)
      .handler(async ({ input }) => {
        try {
          return await operations.accountProfileGet(input.accountId);
        } catch (error) {
          throw toCloudIdentityProfileORPCError(error);
        }
      }),
    accountProfilePreview: os.output(CloudIdentityProfileSchema).handler(async () => {
      try {
        return await operations.accountProfilePreview();
      } catch (error) {
        throw toCloudIdentityProfileORPCError(error);
      }
    }),
    accountProfileBind: os
      .input(CloudIdentityProfileBindInputSchema)
      .output(CloudIdentityProfileSchema)
      .handler(async ({ input }) => {
        try {
          return await operations.accountProfileBind(input.accountId, input.mode);
        } catch (error) {
          throw toCloudIdentityProfileORPCError(error);
        }
      }),
    accountProfileBindPayload: os
      .input(CloudIdentityProfilePayloadInputSchema)
      .output(CloudIdentityProfileSchema)
      .handler(async ({ input }) => {
        try {
          return await operations.accountProfileBindPayload(input.accountId, input.profile);
        } catch (error) {
          throw toCloudIdentityProfileORPCError(error);
        }
      }),
    accountProfileRestoreRevision: os
      .input(CloudIdentityProfileRevisionInputSchema)
      .output(CloudIdentityProfileSchema)
      .handler(async ({ input }) => {
        try {
          return await operations.accountProfileRestoreRevision(input.accountId, input.versionId);
        } catch (error) {
          throw toCloudIdentityProfileORPCError(error);
        }
      }),
    accountProfileRestoreBaseline: os
      .input(CloudIdentityProfileAccountInputSchema)
      .output(CloudIdentityProfileSchema)
      .handler(async ({ input }) => {
        try {
          return await operations.accountProfileRestoreBaseline(input.accountId);
        } catch (error) {
          throw toCloudIdentityProfileORPCError(error);
        }
      }),
    accountProfileDeleteRevision: os
      .input(CloudIdentityProfileRevisionInputSchema)
      .output(CloudIdentityProfileMutationResultSchema)
      .handler(async ({ input }) => {
        try {
          return await operations.accountProfileDeleteRevision(input.accountId, input.versionId);
        } catch (error) {
          throw toCloudIdentityProfileORPCError(error);
        }
      }),
    accountSetProxy: os
      .input(SetCloudAccountProxyInputSchema)
      .output(CloudAccountMutationResultSchema)
      .handler(({ input }) => operations.accountSetProxy(input.accountId, input.proxyUrl)),
    accountSetRouting: os
      .input(SetCloudAccountRoutingInputSchema)
      .output(CloudAccountRoutingResultSchema)
      .handler(({ input }) => {
        if (!operations.accountSetRouting) {
          throw new Error('Cloud account routing settings are unavailable');
        }
        return operations.accountSetRouting(input);
      }),
    accountDelete: os
      .input(DeleteCloudAccountInputSchema)
      .output(CloudAccountMutationResultSchema)
      .handler(({ input }) => operations.accountDelete(input.accountId)),
    oauthClientList: os
      .output(z.array(OAuthClientDescriptorSchema))
      .handler(() => operations.oauthClientList()),
    oauthClientActive: os
      .output(ActiveOAuthClientSchema)
      .handler(() => operations.oauthClientActive()),
    oauthClientSet: os
      .input(SetActiveOAuthClientInputSchema)
      .output(SetActiveOAuthClientResultSchema)
      .handler(({ input }) => operations.oauthClientSet(input.clientKey)),
  });
}

export type CoreRpcRouter = ReturnType<typeof createCoreRpcRouter>;
