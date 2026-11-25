export function achievementDateFilter(date?: string): Record<string, string> {
  if (date === 'undated') return { withoutUnlockDate: '1' };
  return date && date !== 'undefined' ? { unlockedDate: date } : {};
}
