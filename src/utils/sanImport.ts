import { validateScreenshot } from './screenshotImage';

export interface SanAchievement {
  name: string;
  localizedDisplayName?: string;
  displayNames: string[];
  screenshotHash: string | null;
  unlocked?: boolean;
}

export interface SanGame {
  appid: number;
  gamename: string;
  achievements: SanAchievement[];
}

const normalize = (name: string) =>
  name.normalize('NFKC').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').trim().replace(/\.$/, '').toLowerCase();

export function matchSanScreenshot (catalog: SanGame[], gameName: string, fileName: string) {
  const games = catalog.filter(game => normalize(game.gamename) === normalize(gameName));
  if (games.length !== 1) return { game: null, achievement: null };
  const game = games[0];
  const basename = normalize(fileName.replace(/\.(?:png|jpe?g)$/i, ''));
  const find = (name: string) => game.achievements.filter(achievement =>
    [achievement.name, ...achievement.displayNames].some(label => normalize(label) === name)
  );
  const direct = find(basename);
  const matches = direct.length ? direct : find(basename.replace(/_[1-9]\d*$/, ''));
  return { game, achievement: matches.length === 1 ? matches[0] : null };
}

export async function inspectSanImage (image: string) {
  const blob = await (await fetch(image)).blob();
  const { buffer } = await validateScreenshot(blob);
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return { image, hash };
}
