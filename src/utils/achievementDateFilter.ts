import { isStatsMonth } from './statsMonth';

export function achievementDateFilter(date?: string, day?: string): Record<string, string> {
  if (date === 'undated') return { withoutUnlockDate: '1' };
  if (isStatsMonth(date)) return day ? { unlockedMonth: date, unlockedDate: day } : { unlockedMonth: date };
  return date && date !== 'undefined' ? { unlockedDate: date } : {};
}
