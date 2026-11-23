export const getAchievementRarity = (percent: number): string => {
  if (percent <= 5) return 'rare1';
  if (percent <= 20) return 'rare2';
  if (percent <= 45) return 'rare3';
  if (percent <= 60) return 'rare4';
  return 'rare5';
};
