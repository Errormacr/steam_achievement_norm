import { useDataRevision } from '../hooks/useDataRevision';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { GameCardSummary } from '../components/GameCard';
import GameCard from '../components/GameCard';
import { ApiService } from '../services/api.services';
import { logger } from '../utils/logger';

interface NearlyCompletedGame {
  appid: number;
  remaining: number;
}

export function NearlyCompletedGames ({ steamId, summaries, onGames }: Readonly<{ steamId: string; summaries: ReadonlyMap<number, GameCardSummary>; onGames: (ids: number[]) => void }>) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const resource = `user/${steamId}/games/nearly-completed`;
  const requestPath = `${resource}?${new URLSearchParams({ language: i18n.language })}`;
  const [result, setResult] = useState<{ path: string; games: NearlyCompletedGame[] | null }>();
  const [revision, setRevision] = useState(0);
  const [savingVisibility, setSavingVisibility] = useState(false);
  const [lastHidden, setLastHidden] = useState<{ steamId: string; appid: number }>();

  const dataRevision = useDataRevision();
  useEffect(() => {
    let active = true;
    ApiService.get<NearlyCompletedGame[]>(requestPath)
      .then(games => {
        if (active) setResult({ path: requestPath, games });
      })
      .catch(error => {
        logger.error('Failed to load nearly completed games', error);
        if (active) setResult({ path: requestPath, games: null });
      });

    return () => { active = false; };
  }, [requestPath, revision, dataRevision]);

  const setHidden = async (appid: number, hidden: boolean) => {
    if (savingVisibility) return;
    setSavingVisibility(true);
    try {
      await ApiService.put(`${resource}/${appid}?hidden=${hidden}`);
      if (hidden) {
        setResult(current => current?.path === requestPath && current.games
          ? { ...current, games: current.games.filter(game => game.appid !== appid) }
          : current);
      }
      setLastHidden(hidden ? { steamId, appid } : undefined);
      setRevision(value => value + 1);
    } catch (error) {
      logger.error('Failed to save nearly completed game visibility', error);
    } finally {
      setSavingVisibility(false);
    }
  };

  const games = result?.path === requestPath ? result.games : undefined;
  useEffect(() => {
    if (games !== undefined) onGames((games ?? []).map(game => game.appid));
  }, [games, onGames]);
  const undoAppid = lastHidden?.steamId === steamId ? lastHidden.appid : undefined;
  if (games?.length === 0 && undoAppid === undefined) return null;

  return (
    <section className="profile-nearly-completed" aria-labelledby="nearly-completed-heading">
      <div className="profile-section-heading">
        <h2 id="nearly-completed-heading">{t('profileNearlyCompleted')}</h2>
      </div>
      {undoAppid !== undefined && (
        <div className="profile-nearly-completed__notice">
          <span role="status">{t('profileNearlyCompletedGameHidden')}</span>
          <button className="profile-link" type="button" disabled={savingVisibility} onClick={() => void setHidden(undoAppid, false)}>
            {t('profileNearlyCompletedUndoHide')}
          </button>
        </div>
      )}
      {games ? (
        <div className="game-cards">
          {games.map(({ appid, remaining }) => (
            <div key={appid} className="profile-nearly-completed__game">
              <GameCard appid={appid} backWindow="main" summary={summaries.get(appid)} waitForSummary />
              <div className="profile-nearly-completed__actions">
                <button
                  className="profile-link"
                  type="button"
                  onClick={() => navigate(`/GamePage/${appid}/main?status=locked`, {
                    state: { profileScrollY: window.scrollY }
                  })}
                >
                  {t('profileAchievementsRemaining', { count: remaining })}
                </button>
                <button className="profile-link" type="button" disabled={savingVisibility}
                  title={t('profileNearlyCompletedHideTitle')} onClick={() => void setHidden(appid, true)}>
                  {t('profileNearlyCompletedHide')}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="achievement-feedback" role={games === null ? 'alert' : 'status'}>
          {t(games === null ? 'LoadFail' : 'loading')}
        </p>
      )}
    </section>
  );
}
