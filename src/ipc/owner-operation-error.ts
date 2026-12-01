import { ORPCError } from '@orpc/server';
import { z } from 'zod';
import { ServiceConfigErrorCodeSchema } from '@/modules/config/service-config.schema';
import { LocalAccountFailureDataSchema } from '@/modules/account/services/local-account.schema';

type OwnerScope = 'configuration' | 'local-account' | 'credential-import';
const pathSchema = z.array(z.string());
const configError = z.strictObject({ configCode: ServiceConfigErrorCodeSchema });
const localError = LocalAccountFailureDataSchema;
type OwnerCategory =
  | z.infer<typeof configError>
  | z.infer<typeof localError>
  | { credentialImportCode: 'invalid-input' | 'operation-failed' };
export type OwnerOperationErrorData = OwnerCategory & {
  backendCode: 'BAD_REQUEST' | 'SERVICE_UNAVAILABLE';
  backendStatus: 400 | 503;
  backendName: string;
  backendMessage: string;
  requestPath: string;
};

function getOwnerErrorMessage(scope: OwnerScope, invalid: boolean): string {
  if (invalid) {
    return 'Unable to complete that action. Check the details and try again.';
  }

  switch (scope) {
    case 'configuration':
      return 'Settings are unavailable right now. Please try again.';
    case 'local-account':
      return 'Unable to complete this account action right now. Please try again.';
    case 'credential-import':
      return 'Unable to import this account right now. Please try again.';
  }
}

function resolveScope(requestPath: string): OwnerScope | null {
  let path: string[];
  try {
    path = pathSchema.parse(JSON.parse(requestPath));
  } catch {
    return null;
  }
  if (path[0] === 'config' && ['service', 'accountAlertPolicy'].includes(path[1])) {
    return 'configuration';
  }
  if (path[0] === 'cloud' && path[1] === 'credentialImport' && path[2] === 'importToken') {
    return 'credential-import';
  }
  if (
    (path[0] === 'account' && path[1] !== 'openIdentityStorageFolder') ||
    (path[0] === 'database' && path[1] === 'getCurrentAccountInfo')
  ) {
    return 'local-account';
  }
  return null;
}

/** Input validation errors can contain caller data; sanitize before IPC logging and projection. */
export function projectOwnerOperationError(
  error: unknown,
  requestPath: string,
): ORPCError<string, OwnerOperationErrorData> | null {
  const scope = resolveScope(requestPath);
  if (!scope) {
    return null;
  }
  const invalid = error instanceof ORPCError && error.code === 'BAD_REQUEST';
  const code = invalid ? 'BAD_REQUEST' : 'SERVICE_UNAVAILABLE';
  const status = invalid ? 400 : 503;
  const message = getOwnerErrorMessage(scope, invalid);
  const data = error instanceof ORPCError ? error.data : undefined;
  let category: OwnerCategory;
  if (scope === 'configuration') {
    const parsed = configError.safeParse(data);
    category = {
      configCode: invalid
        ? 'invalid-input'
        : parsed.success
          ? parsed.data.configCode
          : 'unavailable',
    };
  } else if (scope === 'local-account') {
    const parsed = localError.safeParse(data);
    category = {
      accountCode: invalid
        ? 'invalid-input'
        : parsed.success
          ? parsed.data.accountCode
          : 'account-operation-failed',
      ...(!invalid && parsed.success && parsed.data.diagnostic
        ? { diagnostic: parsed.data.diagnostic }
        : {}),
    };
  } else {
    category = { credentialImportCode: invalid ? 'invalid-input' : 'operation-failed' };
  }
  return new ORPCError(code, {
    message,
    data: {
      ...category,
      backendCode: code,
      backendStatus: status,
      backendName: 'ORPCError',
      backendMessage: message,
      requestPath,
    },
  });
}
