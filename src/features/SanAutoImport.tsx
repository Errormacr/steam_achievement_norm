import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiService } from '../services/api.services';
import type { AchievementRewardGame, Percent, ShowAchievementRewards } from '../types';
import { inspectSanImage, matchSanScreenshot } from '../utils/sanImport';
import type { SanGame } from '../utils/sanImport';

const intervalMs = 15_000;
const refreshIntervalMs = 5 * 60_000;
const preferenceKey = (steamId: string) => `san-auto-import:${steamId}`;

interface AutoImportPreference {
  folder: string;
  since: number;
}

export function getSanAutoImport (steamId: string): AutoImportPreference | null {
  try {
    return JSON.parse(localStorage.getItem(preferenceKey(steamId)) ?? 'null');
  } catch {
    return null;
  }
}

export function setSanAutoImport (steamId: string, folder: string | null) {
  if (folder) {
    localStorage.setItem(preferenceKey(steamId), JSON.stringify({ folder, since: Date.now() }));
  } else {
    localStorage.removeItem(preferenceKey(steamId));
  }
}

export function SanAutoImport ({ showRewards, onDataUpdated }: Readonly<{
  showRewards: ShowAchievementRewards;
  onDataUpdated: () => void;
}>): null {
  const { i18n } = useTranslation();
  useEffect(() => {
    const scanner = window.sanScreenshots;
    if (!scanner) return;
    const lifetime = new AbortController();
    const { signal } = lifetime;
    let timer: ReturnType<typeof setTimeout>;
    let lastSession = '';
    const handled = new Set<string>();
    const refreshedAt = new Map<number, number>();

    const poll = async () => {
      const steamId = localStorage.getItem('steamId');
      const preference = steamId && getSanAutoImport(steamId);
      if (!steamId || !preference || await scanner.getFolder() !== preference.folder) return;
      const current = () => !signal.aborted
        && localStorage.getItem('steamId') === steamId
        && getSanAutoImport(steamId)?.since === preference.since;
      const session = JSON.stringify([steamId, preference]);
      if (session !== lastSession) {
        handled.clear();
        refreshedAt.clear();
        lastSession = session;
      }
      const { candidates } = await scanner.scan(preference.since);
      if (!current()) return;
      const key = ({ gameName, fileName, modifiedAt }: typeof candidates[number]) =>
        JSON.stringify([gameName, fileName, modifiedAt]);
      const available = new Set(candidates.map(key));
      for (const entry of handled) {
        if (!available.has(entry)) handled.delete(entry);
      }
      const pending = candidates.filter(candidate =>
        !handled.has(key(candidate)) && candidate.modifiedAt <= Date.now() - 2_000);
      if (!pending.length) return;
      const user = `user/${encodeURIComponent(steamId)}`;
      const catalog = await ApiService.get<SanGame[]>(`${user}/san-import-catalog`, signal, false, true);
      for (const candidate of pending) {
        if (!current()) return;
        const { game, achievement } = matchSanScreenshot(catalog, candidate.gameName, candidate.fileName);
        if (!game || !achievement) continue;
        if (achievement.screenshotHash !== null) {
          handled.add(key(candidate));
          continue;
        }
        try {
          const { image, hash } = await inspectSanImage(await scanner.read(candidate.id, true));
          const folder = await scanner.getFolder();
          if (!current() || folder !== preference.folder) return;
          if (!achievement.unlocked) {
            const now = Date.now();
            if (now - (refreshedAt.get(game.appid) ?? 0) >= refreshIntervalMs) {
              refreshedAt.set(game.appid, now);
              const query = new URLSearchParams({ lang: i18n.language });
              const response = await ApiService.put<{ reward?: AchievementRewardGame; accountProgress?: Percent } | null>(
                `steam-api/all-user-ach-data/${encodeURIComponent(steamId)}/game/${game.appid}?${query}`,
                {}, { signal, quiet: true });
              ApiService.invalidateAccount(steamId);
              if (!current()) return;
              if (response?.reward?.achievements.length) {
                showRewards([response.reward], response.accountProgress);
              }
              onDataUpdated();
            }
            continue;
          }
          const query = new URLSearchParams({ name: achievement.name });
          await ApiService.put(`${user}/game/${game.appid}/achievement-screenshot?${query}`,
            { image, expectedHash: null }, { signal, quiet: true });
          achievement.screenshotHash = hash;
          handled.add(key(candidate));
          if (current()) {
            ApiService.invalidateAccount(steamId);
            onDataUpdated();
          }
        } catch {
          // Files and achievement data can change between scans. Retry on the next pass.
        }
      }
    };

    const run = async () => {
      try {
        await poll();
      } catch {
        // A missing folder or an unavailable API can recover without user action.
      } finally {
        if (!signal.aborted) timer = setTimeout(() => void run(), intervalMs);
      }
    };
    void run();
    return () => {
      lifetime.abort();
      clearTimeout(timer);
    };
  }, [i18n, onDataUpdated, showRewards]);
  return null;
}
