const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function subtractDays(date: Date, days: number): Date {
  return addDays(date, -days);
}

export function isPast(date: Date, reference: Date = new Date()): boolean {
  return date.getTime() <= reference.getTime();
}

export function daysBetween(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
}

export function calculateAlertTriggerDate(endDate: Date, alertLeadDays = 60): Date {
  return subtractDays(endDate, alertLeadDays);
}
