import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import GameCard from '../components/GameCard';
import { ApiService } from '../services/api.services';
import { logger } from '../utils/logger';

interface NearlyCompletedGame {
  appid: number;
  remaining: number;
}

export function NearlyCompletedGames ({ steamId }: Readonly<{ steamId: string }>) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const requestPath = `user/${steamId}/games/nearly-completed?${new URLSearchParams({ language: i18n.language })}`;
  const [result, setResult] = useState<{ path: string; games: NearlyCompletedGame[] | null }>();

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
  }, [requestPath]);

  const games = result?.path === requestPath ? result.games : undefined;
  if (games?.length === 0) return null;

  return (
    <section className="profile-nearly-completed" aria-labelledby="nearly-completed-heading">
      <div className="profile-section-heading">
        <h2 id="nearly-completed-heading">{t('profileNearlyCompleted')}</h2>
      </div>
      {games ? (
        <div className="game-cards">
          {games.map(({ appid, remaining }) => (
            <div key={appid} className="profile-nearly-completed__game">
              <GameCard appid={appid} backWindow="main" />
              <button
                className="profile-link"
                type="button"
                onClick={() => navigate(`/GamePage/${appid}/main?status=locked`, {
                  state: { profileScrollY: window.scrollY }
                })}
              >
                {t('profileAchievementsRemaining', { count: remaining })}
              </button>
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
