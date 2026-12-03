import { useDataRevision } from '../hooks/useDataRevision';
import React, { useEffect, useState } from 'react';
import { Button, IconButton, Tooltip } from '@mui/material';
import { NavigateBefore, NavigateNext } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AchievementImage from '../components/AchievementImage';
import GameCapsuleImage from '../components/GameCapsuleImage';
import { ApiService } from '../services/api.services';
import { useScrollRestore } from '../hooks/useScrollRestore';
import { currentStatsMonth, formatStatsMonth, shiftStatsMonth } from '../utils/statsMonth';

interface MonthGame {
  appid: number;
  gamename: string;
  capsuleUrl: string | null;
  totalAchievements: number;
}

type CountedGame = MonthGame & { count: number };
type CompletedGame = MonthGame & { completedAt: string };
type MonthAchievement = {
  appid: number;
  gamename: string;
  icon: string | null;
  displayName: string;
  description: string;
  unlockedDate: string;
  percent: number;
};

interface MonthlySummaryData {
  comparison: { previousTotal: number; comparableTotal: number; partial: boolean; yearRank: number | null } | null;
  completedGames: CompletedGame[];
  dailyActivity: { date: string; count: number }[];
  topGames: CountedGame[];
  featuredGames: CountedGame[];
  gameProgress?: Record<number, { before: number; after: number }>;
  total: number;
  singleUnlock: MonthAchievement | null;
  rarest: MonthAchievement | null;
  streak: { days: number; start: string; end: string } | null;
}

type Result = { key: string; data: MonthlySummaryData | null };

export default function MonthlySummary ({ month, onMonthChange, scrollKey }: {
  month: string;
  onMonthChange: (month: string) => void;
  scrollKey: string;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'russian' ? 'ru' : 'en';
  const steamId = localStorage.getItem('steamId');
  const key = `${steamId}/${month}/${i18n.language}`;
  const [result, setResult] = useState<Result>();
  const [attempt, setAttempt] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const language = i18n.language;

  const dataRevision = useDataRevision();
  useEffect(() => {
    if (!steamId) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ month, language });
    ApiService.get<MonthlySummaryData>(`user/${steamId}/monthly-summary?${params}`, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult({ key, data }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ key, data: null }); })
      .finally(() => { if (!controller.signal.aborted) setRefreshing(false); });
    return () => controller.abort();
  }, [steamId, month, language, key, attempt, dataRevision]);

  const data = result?.key === key ? result.data : undefined;
  useScrollRestore(scrollKey, data != null && !refreshing);
  const current = month === currentStatsMonth();
  const dayFormat = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const formatDay = (day: string) => dayFormat.format(new Date(`${day}T00:00:00Z`));
  const renderContent = () => {
    if (!steamId) return <p role="status">{t('noSteamId')}</p>;
    if (data === undefined || refreshing) return <p role="status">{t('loading')}</p>;
    if (data === null) {
      return <div role="alert">
        <p>{t('connectionError')}</p>
        <Button onClick={() => { setRefreshing(true); setAttempt(value => value + 1); }}>{t('monthlyRetry')}</Button>
      </div>;
    }
    const { rarest, singleUnlock, streak, comparison, completedGames } = data;
    const completions = new Map(completedGames.map(game => [game.appid, game.completedAt]));
    const featuredGames = new Map((data.featuredGames ?? []).map(game => [game.appid, game]));
    const games = new Map<number, CountedGame>();
    if (data.total > 1) {
      for (const game of data.topGames) games.set(game.appid, game);
      const rareGame = rarest && featuredGames.get(rarest.appid);
      if (rareGame && !games.has(rareGame.appid)) games.set(rareGame.appid, rareGame);
    }
    for (const game of completedGames) {
      if (!games.has(game.appid)) games.set(game.appid, { ...game, count: featuredGames.get(game.appid)?.count ?? 0 });
    }
    const peak = data.dailyActivity.reduce<MonthlySummaryData['dailyActivity'][number] | undefined>(
      (best, day) => !best || day.count > best.count || (day.count === best.count && day.date < best.date) ? day : best,
      undefined
    );
    const counts = new Map(data.dailyActivity.map(day => [day.date, day.count]));
    const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
    const first = new Date(`${month}-01T00:00:00Z`);
    const monthEnd = new Date(first);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
    const weekStart = locale === 'ru' ? 1 : 0;
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
    const achievementPath = `/Achievements/undefined/undefined/${month}/Stats/undefined`;
    const fromStats = { fromStats: true };
    const gameStatsPath = (appid: number) => `/GamePage/${appid}/Stats`;
    const completionLink = (appid: number, completedAt: string) => (
      <Link to={`${gameStatsPath(appid)}?view=milestones`} state={fromStats}>
        {t('monthlyCompletionDate', { date: formatDay(completedAt.slice(0, 10)) })}
      </Link>
    );
    const singleCompletion = singleUnlock && completions.get(singleUnlock.appid);
    if (singleUnlock) games.delete(singleUnlock.appid);

    return <>
      <div className="monthly-summary__hero">
        <div>
          <p className="monthly-summary__total">
            <strong>{data.total.toLocaleString(locale)}</strong>
            <span>{t('monthlyAchievementCount', { count: data.total })}</span>
          </p>
          {comparison && <p>
            {t(comparison.partial ? 'monthlyDeltaPartial' : 'monthlyDelta', {
              delta: new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' }).format(comparison.comparableTotal - comparison.previousTotal),
            })}
            {comparison.yearRank !== null && <> · {t('monthlyRank', { rank: comparison.yearRank })}</>}
          </p>}
        </div>
        {data.total > 1 && <Button component={Link} to={achievementPath} state={fromStats}>
          {t('monthlyAllAchievements')}
        </Button>}
      </div>
      {!data.total && <p role="status">{t('monthlyEmpty')}</p>}
      {singleUnlock && <article className="monthly-summary__card monthly-summary__single">
        <AchievementImage {...singleUnlock} gameName={singleUnlock.gamename} keyboardDetails timeZone="UTC" />
        <div>
          <h3>{singleUnlock.displayName}</h3>
          <p>
            <Link to={gameStatsPath(singleUnlock.appid)} state={fromStats}>{singleUnlock.gamename}</Link>
            {' · '}<time dateTime={singleUnlock.unlockedDate}>{formatDay(singleUnlock.unlockedDate.slice(0, 10))}</time>
          </p>
          {singleCompletion && <p>{completionLink(singleUnlock.appid, singleCompletion)}</p>}
        </div>
      </article>}
      <div className={data.total > 1 ? 'monthly-summary__grid' : undefined}>
        {data.total > 1 && <article className="monthly-summary__card">
          <div className="monthly-summary__section-heading">
            <h3>{t('monthlyActivity')}</h3>
            <small>UTC</small>
          </div>
          <div className="monthly-summary__calendar">
            {Array.from({ length: 7 }, (_, i) => <small key={i}>{weekday.format(Date.UTC(2024, 0, 7 + weekStart + i))}</small>)}
            {Array.from({ length: monthEnd.getUTCDate() }, (_, i) => {
              const date = `${month}-${String(i + 1).padStart(2, '0')}`;
              const count = counts.get(date);
              const isPeak = date === peak?.date;
              const style = i === 0 ? { gridColumnStart: (first.getUTCDay() - weekStart + 7) % 7 + 1 } : undefined;
              if (!count) return <time key={date} dateTime={date} style={style}>{i + 1}</time>;
              const peakLabel = isPeak ? ` · ${t('monthlyPeakLabel')}` : '';
              const label = `${formatDay(date)} · ${t('monthlyDayUnlocks', { total: count })}${peakLabel}`;
              return <Link key={date} to={`${achievementPath}?day=${date}`} state={fromStats}
                title={label} aria-label={label} className={isPeak ? 'peak' : undefined} style={style}>
                <time dateTime={date}>{i + 1}</time>
                {isPeak && <small>{t('monthlyPeakLabel')}</small>}
              </Link>;
            })}
          </div>
          <p>{t('monthlyActiveDays', { days: counts.size })}
            {streak && <> · {t('monthlyStreakSummary', { days: t('monthlyDayCount', { count: streak.days }) })}</>}
          </p>
        </article>}
        {games.size > 0 && <article className="monthly-summary__card">
          <div className="monthly-summary__section-heading">
            <h3>{t(data.total > 1 ? 'monthlyGames' : 'monthlyCompleted')}</h3>
            {data.total > 1 && <small>{t('monthlyGameUnlocks')}</small>}
          </div>
          <ul className="monthly-summary__games">
            {[...games.values()].map(game => {
              const completedAt = completions.get(game.appid);
              const rareAchievement = rarest?.appid === game.appid ? rarest : null;
              const progress = data.gameProgress?.[game.appid];
              const progressLabel = progress && game.totalAchievements > 0
                ? `${percent.format(progress.before / game.totalAchievements)} → ${percent.format(progress.after / game.totalAchievements)}`
                : '—';
              return <li key={game.appid}>
                <div className="monthly-summary__game-row">
                  <Link className="monthly-summary__game-link" to={gameStatsPath(game.appid)} state={fromStats}>
                    <GameCapsuleImage appid={String(game.appid)} capsuleUrl={game.capsuleUrl} alt="" size={74} />
                    <strong>{game.gamename}</strong>
                  </Link>
                  {rareAchievement && <div className="monthly-summary__rare-icon">
                    <AchievementImage {...rareAchievement} gameName={game.gamename} keyboardDetails timeZone="UTC" />
                  </div>}
                  {data.total > 1 && <Tooltip describeChild title={t('monthlyGameAchievementProgress', {
                    unlocked: game.count.toLocaleString(locale),
                  })}>
                    <span tabIndex={0}>{progressLabel}</span>
                  </Tooltip>}
                </div>
                {rareAchievement && <p className="monthly-summary__game-note">
                  {t('monthlyRarest')} · {rareAchievement.displayName} · {t('monthlyRarity', {
                    percent: rareAchievement.percent.toLocaleString(locale, { maximumFractionDigits: 2 }),
                  })}
                </p>}
                {completedAt && <p className="monthly-summary__game-note">{completionLink(game.appid, completedAt)}</p>}
              </li>;
            })}
          </ul>
        </article>}
      </div>
    </>;
  };

  return (
    <section className="monthly-summary" aria-labelledby="monthly-summary-title">
      <div className="monthly-summary__header">
        <h2 id="monthly-summary-title" aria-live="polite">{formatStatsMonth(month, locale)}</h2>
        <div className="monthly-summary__picker">
          <IconButton aria-label={t('monthlyPrevious')} disabled={month === '1000-01'} onClick={() => onMonthChange(shiftStatsMonth(month, -1))}>
            <NavigateBefore />
          </IconButton>
          <IconButton aria-label={t('monthlyNext')} disabled={current} onClick={() => onMonthChange(shiftStatsMonth(month, 1))}>
            <NavigateNext />
          </IconButton>
        </div>
      </div>
      {renderContent()}
    </section>
  );
}
