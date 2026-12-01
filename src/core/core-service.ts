import { ConfigLoadError, ConfigManager } from '@/modules/config/ipc/manager';
import { CloudAccountRepo } from '@/modules/cloud-account/persistence/cloudHandler';
import { initDatabase } from '@/modules/account/public';
import { logger } from '@/shared/logging/logger';
import type { AppConfig } from '@/modules/config/types';
import { errorProcessOwner } from '@/modules/error-diagnostics/public';

export type CoreState = 'stopped' | 'starting' | 'running' | 'stopping';

export interface CoreStatus {
  state: CoreState;
  pid: number;
  gateway: { running: boolean; port: number | null };
}

export interface CoreDependencies {
  enableFileLogging(): void;
  loadConfig(): AppConfig;
  initializeErrorDiagnostics?(config: AppConfig): Promise<void>;
  initializeAccounts(): Promise<void>;
  initializeLocalDatabase(): void;
}

const defaultDependencies: CoreDependencies = {
  enableFileLogging: () => {
    logger.enableFileLogging(undefined, 'core');
    errorProcessOwner.register('core');
  },
  loadConfig: () => ConfigManager.loadConfig(),
  initializeErrorDiagnostics: (config) => errorProcessOwner.start('core', config.error_diagnostics),
  initializeAccounts: () => CloudAccountRepo.init(),
  initializeLocalDatabase: () => initDatabase(),
};

export class CoreService {
  private state: CoreState = 'stopped';
  private startPromise: Promise<void> | null = null;
  private stopPromise: Promise<void> | null = null;

  constructor(private readonly dependencies: CoreDependencies = defaultDependencies) {}

  getStatus(): CoreStatus {
    return {
      state: this.state,
      pid: process.pid,
      gateway: { running: false, port: null },
    };
  }

  async start(): Promise<void> {
    if (this.state !== 'stopped') {
      throw new Error('Core service is already starting or running');
    }

    this.state = 'starting';
    const startup = this.startInternal();
    this.startPromise = startup;
    try {
      await startup;
    } finally {
      this.startPromise = null;
    }
  }

  private async startInternal(): Promise<void> {
    try {
      this.dependencies.enableFileLogging();
      let config: AppConfig | undefined;
      try {
        config = this.dependencies.loadConfig();
      } catch (error) {
        if (!(error instanceof ConfigLoadError)) {
          throw error;
        }
        logger.error('Service settings are unavailable; Core management remains available.', error);
      }
      if (config) {
        try {
          await this.dependencies.initializeErrorDiagnostics?.(config);
        } catch {
          logger.warn(
            'Local error diagnostic storage unavailable; captures remain bounded in memory',
          );
        }
      }
      await this.dependencies.initializeAccounts();
      this.dependencies.initializeLocalDatabase();

      this.state = 'running';
    } catch (error) {
      this.state = 'stopped';
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (this.stopPromise) {
      return this.stopPromise;
    }
    if (this.state === 'stopped') {
      return;
    }

    const startup = this.startPromise;
    const shutdown = (async () => {
      if (startup) {
        try {
          await startup;
        } catch {
          return;
        }
      }
      if (this.state === 'stopped') {
        return;
      }

      this.state = 'stopping';
      this.state = 'stopped';
    })();
    this.stopPromise = shutdown;
    try {
      await shutdown;
    } finally {
      this.stopPromise = null;
    }
  }
}
