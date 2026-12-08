import cron, { ScheduledTask } from 'node-cron';
import { logger } from '../config/logger.config';
import {
  ContractAlertsJobResult,
  runContractRenewalAlertsEngine,
} from '../services/automation.service';

let scheduledTask: ScheduledTask | null = null;

export async function runContractAlertsJob(): Promise<ContractAlertsJobResult> {
  const result = await runContractRenewalAlertsEngine();
  logger.info(result, 'Job contract-alerts exécuté');
  return result;
}

export function startContractAlertsJob(): void {
  if (scheduledTask) {
    return;
  }
  scheduledTask = cron.schedule('0 8 * * *', () => {
    void runContractAlertsJob().catch((error: unknown) => {
      logger.error({ err: error }, 'Erreur exécution cron contract-alerts');
    });
  });
  logger.info('Cron contract-alerts planifié (0 8 * * *)');
}

export function stopContractAlertsJob(): void {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
