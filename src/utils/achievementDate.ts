export function getAchievementDate (unlocked: boolean, unlockedDate: Date | string | null, language: string, timeZone?: string) {
  if (!unlocked || !unlockedDate) return null;

  const value = new Date(unlockedDate);
  if (!(value.getTime() > 0)) return null;

  const locale = language === 'russian' ? 'ru' : 'en';
  const label = value.toLocaleDateString(locale, { dateStyle: 'medium', timeZone });
  return { iso: value.toISOString(), label, detail: value.toLocaleString(locale, { timeZone }) };
}
