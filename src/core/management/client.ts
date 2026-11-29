import axios, { isAxiosError } from 'axios';
import type { CoreStatus } from '@/core/core-service';
import type { CoreHandshake } from './handshake';
import { CORE_OWNER_EPOCH_HEADER } from './handshake';
import type { HeadlessOAuthStatus } from '@/modules/cloud-account/services/headless-oauth-session.service';
import type { GoogleLoginDiagnostic } from '@/modules/cloud-account/services/operation-diagnostic.schema';
import { isErrorWithCode } from '@/shared/errors/error-guards';

export class ServiceNotRunningError extends Error {
  constructor(message = 'Core service is not running') {
    super(message);
    this.name = 'ServiceNotRunningError';
  }
}

export class OAuthManagementError extends Error {
  constructor(
    message: string,
    readonly code: string = 'OAUTH_MANAGEMENT_ERROR',
    readonly diagnostic?: GoogleLoginDiagnostic,
  ) {
    super(message);
    this.name = 'OAuthManagementError';
  }
}

export class ManagementClient {
  constructor(
    private readonly endpoint: string,
    private readonly timeoutMs = 5000,
    private readonly ownerEpoch?: string,
  ) {}

  private async request<T>(method: 'GET' | 'POST', url: string, data?: unknown): Promise<T> {
    try {
      const response = await axios.request<T>({
        method,
        url: `http://localhost${url}`,
        socketPath: this.endpoint,
        timeout: this.timeoutMs,
        data,
        headers: this.ownerEpoch ? { [CORE_OWNER_EPOCH_HEADER]: this.ownerEpoch } : undefined,
      });
      return response.data;
    } catch (error) {
      const code = isAxiosError(error)
        ? error.code
        : isErrorWithCode(error)
          ? error.code
          : undefined;
      if (code === 'ENOENT' || code === 'ECONNREFUSED') {
        throw new ServiceNotRunningError();
      }
      throw error;
    }
  }

  status(): Promise<CoreStatus> {
    return this.request<CoreStatus>('GET', '/management/status');
  }

  handshake(): Promise<CoreHandshake> {
    return this.request<CoreHandshake>('GET', '/management/handshake');
  }

  shutdown(): Promise<void> {
    return this.request<void>('POST', '/management/shutdown');
  }

  startOAuth(
    oauthClientKey?: string,
    diagnosticId?: string,
  ): Promise<{ sessionId: string; authorizationUrl: string; diagnosticId: string }> {
    return this.request('POST', '/management/oauth/start', { oauthClientKey, diagnosticId });
  }

  oauthStatus(sessionId: string): Promise<HeadlessOAuthStatus> {
    return this.request('GET', `/management/oauth/status/${encodeURIComponent(sessionId)}`);
  }

  cancelOAuth(sessionId: string): Promise<void> {
    return this.request('POST', `/management/oauth/cancel/${encodeURIComponent(sessionId)}`);
  }

  completeOAuth(sessionId: string, code: string): Promise<void> {
    return this.request('POST', `/management/oauth/complete/${encodeURIComponent(sessionId)}`, {
      code,
    });
  }
}
