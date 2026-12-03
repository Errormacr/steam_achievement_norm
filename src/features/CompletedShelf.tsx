import { useDataRevision } from '../hooks/useDataRevision';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@mui/material';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import GameCapsuleImage from '../components/GameCapsuleImage';
import AchievementImage from '../components/AchievementImage';
import { ApiService } from '../services/api.services';
import '../styles/scss/CompletedShelf.scss';

interface CompletedGame {
  appid: number;
  gamename: string;
  capsuleUrl: string | null;
  completedAt: string | null;
  achievementCount: number;
  rarest: {
    name: string;
    displayName: string;
    description: string;
    unlockedDate: string | null;
    icon: string | null;
    percent: number;
  } | null;
  coverAchievementName: string | null;
}

export function ShelfCover ({ game, steamId }: {
  game: Pick<CompletedGame, 'appid' | 'gamename' | 'capsuleUrl' | 'coverAchievementName'>;
  steamId: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<string | null>(null);
  const name = game.coverAchievementName;

  useEffect(() => {
    if (!name || !ref.current) return;
    let request: AbortController | undefined;
    const observer = new IntersectionObserver(entries => {
      if (!entries.at(-1)?.isIntersecting) {
        request?.abort();
        request = undefined;
        setImage(null);
        return;
      }
      if (request) return;
      const controller = new AbortController();
      request = controller;
      const query = new URLSearchParams({ name });
      ApiService.get<{ image: string | null }>(
        `user/${encodeURIComponent(steamId)}/game/${game.appid}/achievement-screenshot?${query}`,
        controller.signal,
        false
      ).then(result => {
        if (!controller.signal.aborted) setImage(result.image);
      }).catch(() => { /* Steam capsule is the fallback. */ });
    }, { rootMargin: '200px' });
    observer.observe(ref.current);
    return () => { observer.disconnect(); request?.abort(); };
  }, [game.appid, name, steamId]);

  return (
    <div className="completed-shelf__cover" ref={ref}>
      {image ? <img src={image} alt={game.gamename} onError={() => setImage(null)} />
        : <GameCapsuleImage appid={String(game.appid)} capsuleUrl={game.capsuleUrl} alt={game.gamename} size={616} />}
      <span className="completed-shelf__badge">100%</span>
    </div>
  );
}

export function CompletedShelf ({ steamId }: { steamId: string | null }) {
  const { t, i18n } = useTranslation();
  const [games, setGames] = useState<CompletedGame[]>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const language = i18n.language;
  const locale = language === 'russian' ? 'ru' : 'en';
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const numbers = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const ready = Boolean(games) && !failed;

  useLayoutEffect(() => {
    if (!ready || !steamId) return;
    const key = `gamesPageState:${steamId}:completed:scrollY`;
    const saved = Number(sessionStorage.getItem(key));
    window.scrollTo(0, Number.isFinite(saved) ? saved : 0);
    const saveScroll = () => sessionStorage.setItem(key, String(window.scrollY));
    window.addEventListener('scroll', saveScroll, { passive: true });
    return () => window.removeEventListener('scroll', saveScroll);
  }, [ready, steamId]);

  const dataRevision = useDataRevision();
  useEffect(() => {
    if (!steamId) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ language });
    ApiService.get<CompletedGame[]>(`user/${encodeURIComponent(steamId)}/completed-shelf?${query}`, controller.signal, false)
      .then(result => {
        if (controller.signal.aborted) return;
        setGames(result);
        setFailed(false);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [steamId, language, retry, dataRevision]);

  if (!steamId) return <p role="status">{t('GamesAccountRequired')}</p>;
  if (failed) return (
    <div role="alert">
      <p>{t('GamesLoadError')}</p>
      <Button onClick={() => { setFailed(false); setRetry(value => value + 1); }}>{t('GamesRetry')}</Button>
    </div>
  );
  if (!games) return <p role="status">{t('GamesLoading')}</p>;
  if (!games.length) return <p role="status">{t('completedShelfEmpty')}</p>;

  return (
    <section aria-label={t('completedShelfTitle')}>
      <p>{t('GamesResultCount', { count: games.length, formattedCount: numbers.format(games.length) })}</p>
      <div className="completed-shelf__grid">
        {games.map(game => (
          <article key={game.appid} className="completed-shelf__card">
            <Link to={`/GamePage/${game.appid}/Games?view=milestones`} state={{ fromCompletedShelf: true }} className="completed-shelf__link">
              <ShelfCover key={game.coverAchievementName ?? ''} game={game} steamId={steamId} />
              <h2>{game.gamename}</h2>
            </Link>
            <p>{t('gameCardUnlockedCount', { gained: game.achievementCount, total: game.achievementCount })}
              {' · '}{game.completedAt ? <time dateTime={game.completedAt}>{dates.format(new Date(game.completedAt))}</time> : t('milestoneUnknownDate')}
            </p>
            {game.rarest && (
              <div className="completed-shelf__rarest">
                <AchievementImage icon={game.rarest.icon} displayName={game.rarest.displayName}
                  description={game.rarest.description} percent={game.rarest.percent}
                  unlockedDate={game.rarest.unlockedDate} unlocked keyboardDetails timeZone="UTC" />
                <div>
                  <small>{t('monthlyRarest')}</small>
                  <div>{game.rarest.displayName} · {numbers.format(game.rarest.percent)}%</div>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
