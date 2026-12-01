import type { ManagementClient } from '@/core/management/client';
import type { CoreRpcClient } from '@/core/rpc/client';
import { selectDiagnosticLogOwner } from '../diagnostic-logs/desktop-service';
import { selectCloudAccountAdapter } from '@/modules/cloud-account/ipc/cloud-account-adapter';
import { selectConfigAdapter } from '@/modules/config/ipc/config-adapter';
import { selectLocalAccountAdapter } from '@/modules/account/ipc/local-account-adapter';
import { selectErrorDiagnosticOwner } from '@/modules/error-diagnostics/public';

type Selection =
  | { mode: 'desktop-embedded' }
  | { mode: 'standalone-core'; client: CoreRpcClient; management: ManagementClient };

/** Synchronous composition, before renderer admission; no observer can see a partial selection. */
export function selectDesktopOwners(selection: Selection): void {
  selectDiagnosticLogOwner(selection);
  selectErrorDiagnosticOwner(selection);
  selectConfigAdapter(selection);
  selectLocalAccountAdapter(selection);
  selectCloudAccountAdapter(selection);
}
