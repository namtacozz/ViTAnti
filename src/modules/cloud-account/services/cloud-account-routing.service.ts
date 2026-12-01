import { CloudAccountRepo } from '../persistence/cloudHandler';
import type { SetCloudAccountRoutingInput } from './cloud-account-routing.schema';

export async function setCloudAccountRouting(input: SetCloudAccountRoutingInput): Promise<void> {
  CloudAccountRepo.setAccountRouting(input);
}
