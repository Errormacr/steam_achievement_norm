export function achievementStatsPath (range: string, gameAppid?: number) {
  const [min, max] = range.replace(/%$/, '').split('-');
  return `/Achievements/${min}/${max}/undefined/Stats/${gameAppid ?? 'undefined'}`;
}
