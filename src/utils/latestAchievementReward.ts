import type { AchievementRewardGame, Percent } from '../types';
import { logger } from './logger';

export interface LatestAchievementReward {
  id: string;
  games: AchievementRewardGame[];
  accountProgress?: Percent;
}

const storageKey = (steamId: string) => `latestAchievementReward:v1:${steamId}`;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isNullableString = (value: unknown) => value === null || typeof value === 'string';

function isRewardGame(value: unknown): value is AchievementRewardGame {
  return isRecord(value) && Number.isSafeInteger(value.appid) &&
    typeof value.gameName === 'string' && isNullableString(value.capsuleUrl) &&
    Number.isFinite(value.previousPercent) && Number.isFinite(value.percent) &&
    Array.isArray(value.achievements) && value.achievements.every(achievement =>
      isRecord(achievement) && typeof achievement.name === 'string' &&
      typeof achievement.displayName === 'string' && typeof achievement.description === 'string' &&
      isNullableString(achievement.icon) && Number.isFinite(achievement.percent)
    );
}

export function readLatestReward(steamId: string): LatestAchievementReward | null {
  try {
    const stored = localStorage.getItem(storageKey(steamId));
    if (stored === null) return null;
    const value: unknown = JSON.parse(stored);
    if (!isRecord(value) || typeof value.id !== 'string' || !value.id ||
      !Array.isArray(value.games) || !value.games.every(isRewardGame) ||
      !value.games.some(game => game.achievements.length > 0)) return null;

    const { id, games, accountProgress } = value;
    if (accountProgress === undefined) return { id, games };
    if (!isRecord(accountProgress)) return null;
    const { oldPercent, newPercent, change } = accountProgress;
    if (typeof oldPercent !== 'number' || typeof newPercent !== 'number' || typeof change !== 'number' ||
      !Number.isFinite(oldPercent) || !Number.isFinite(newPercent) || !Number.isFinite(change)) return null;
    return { id, games, accountProgress: { oldPercent, newPercent, change } };
  } catch (error) {
    logger.error('Error reading latest achievement reward', error);
    return null;
  }
}

export function saveLatestReward(steamId: string, reward: LatestAchievementReward) {
  try {
    localStorage.setItem(storageKey(steamId), JSON.stringify(reward));
  } catch (error) {
    logger.error('Error saving latest achievement reward', error);
  }
}

export function clearLatestReward(steamId: string) {
  try {
    localStorage.removeItem(storageKey(steamId));
  } catch (error) {
    logger.error('Error clearing latest achievement reward', error);
  }
}
