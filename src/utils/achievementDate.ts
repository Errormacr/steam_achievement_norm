export function getAchievementDate (unlocked: boolean, unlockedDate: Date | null, language: string) {
  if (!unlocked || !unlockedDate) return null;

  const value = new Date(unlockedDate);
  if (!Number.isFinite(value.getTime())) return null;

  const locale = language === 'russian' ? 'ru' : 'en';
  const label = value.toLocaleDateString(locale, { dateStyle: 'medium' });
  return { iso: value.toISOString(), label, detail: value.toLocaleString(locale) };
}
