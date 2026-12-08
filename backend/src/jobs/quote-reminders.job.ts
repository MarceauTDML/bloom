import cron, { ScheduledTask } from 'node-cron';
import { logger } from '../config/logger.config';
import {
  QuoteRemindersJobResult,
  runQuoteRemindersEngine,
} from '../services/automation.service';

let scheduledTask: ScheduledTask | null = null;

export async function runQuoteRemindersJob(): Promise<QuoteRemindersJobResult> {
  const result = await runQuoteRemindersEngine();
  logger.info(result, 'Job quote-reminders exécuté');
  return result;
}

export function startQuoteRemindersJob(): void {
  if (scheduledTask) {
    return;
  }
  scheduledTask = cron.schedule('0 8 * * *', () => {
    void runQuoteRemindersJob().catch((error: unknown) => {
      logger.error({ err: error }, 'Erreur exécution cron quote-reminders');
    });
  });
  logger.info('Cron quote-reminders planifié (0 8 * * *)');
}

export function stopQuoteRemindersJob(): void {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}
