import { useDataRevision } from '../hooks/useDataRevision';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { GoalButton } from '../components/GoalButton';
import type { GameCardSummary } from '../components/GameCard';
import GameCard from '../components/GameCard';
import AchievementImage from '../components/AchievementImage';
import { ApiService } from '../services/api.services';
import { getAchievementDate } from '../utils/achievementDate';

interface Goal {
  appid: number;
  achievementName: string;
  gameName: string;
  displayName: string;
  icon: string | null;
  unlockedDate?: string | null;
  percent: number;
  note: string;
  guideUrl: string;
  status: 'active' | 'completed' | 'pending';
}

const goalStatusLabels = {
  active: 'goalStatusActive',
  completed: 'goalStatusCompleted',
  pending: 'goalPending'
} as const;

function PinnedAchievements ({ count, children }: Readonly<React.PropsWithChildren<{ count: number }>>) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  return (
    <details className="profile-goals__achievements" onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary>{t('goalPinnedAchievementsCount', { count })}</summary>
      {expanded && <ul className="profile-goals__items">{children}</ul>}
    </details>
  );
}

export function PinnedGoals ({ steamId, summaries, onGames }: Readonly<{ steamId: string; summaries: ReadonlyMap<number, GameCardSummary>; onGames: (ids: number[]) => void }>) {
  const { t, i18n } = useTranslation();
  const [version, setVersion] = useState(0);
  const path = `user/${steamId}/goals?${new URLSearchParams({ language: i18n.language })}`;
  const [result, setResult] = useState<{ path: string; goals: Goal[] | null }>();

  const dataRevision = useDataRevision();
  useEffect(() => {
    let active = true;
    ApiService.get<Goal[]>(path)
      .then(goals => { if (active) setResult({ path, goals }); })
      .catch(() => { if (active) setResult({ path, goals: null }); });
    return () => { active = false; };
  }, [path, version, dataRevision]);

  const goals = result?.path === path ? result.goals : undefined;
  useEffect(() => {
    if (goals !== undefined) onGames((goals ?? []).map(game => game.appid));
  }, [goals, onGames]);
  if (goals?.length === 0) return null;

  const games = new Map<number, Goal[]>();
  for (const goal of goals ?? []) {
    const group = games.get(goal.appid) ?? [];
    group.push(goal);
    games.set(goal.appid, group);
  }

  const renderGoal = (goal: Goal, gamePath: string) => (
    <li key={goal.achievementName} className="profile-goals__item">
      {goal.achievementName ? (
        <Link className="profile-link profile-goals__achievement-link" to={`${gamePath}?${new URLSearchParams({ achievement: goal.achievementName })}`}>
          <div aria-hidden="true">
            <AchievementImage icon={goal.icon ?? null} displayName={goal.displayName} description=""
              percent={goal.percent ?? 0} unlockedDate={goal.unlockedDate ?? null}
              unlocked={goal.status === 'completed'} gray={goal.status !== 'completed'} />
          </div>
          <span>{goal.displayName}</span>
        </Link>
      ) : <strong>{t('goalGameCompletion')}</strong>}
      <small>{t(goalStatusLabels[goal.status])}</small>
      {goal.achievementName && goal.status === 'completed' &&
        !getAchievementDate(true, goal.unlockedDate ?? null, i18n.language) && <small>{t('achievementDateUnknown')}</small>}
      {goal.note && <p className="profile-goals__note">{goal.note}</p>}
      <div>
        {/^https?:\/\//i.test(goal.guideUrl) && (
          <a className="profile-link" href={goal.guideUrl} target="_blank" rel="noopener noreferrer">{t('goalGuide')}</a>
        )}
        <GoalButton appid={goal.appid} achievementName={goal.achievementName} edit onChange={() => setVersion(value => value + 1)} />
      </div>
    </li>
  );

  return (
    <section className="profile-goals" aria-labelledby="profile-goals-heading">
      <div className="profile-section-heading"><h2 id="profile-goals-heading">{t('goalHeading')}</h2></div>
      {goals ? [false, true].map(completed => {
        const groups = Array.from(games.values()).filter(group =>
          group.every(goal => goal.status === 'completed') === completed
        );
        if (groups.length === 0) return null;
        return (
          <div key={String(completed)}>
            <h3>{t(completed ? 'goalCompleted' : 'goalActive')}</h3>
            <ul className="game-cards profile-goals__list">
              {groups.map(group => {
                const [{ appid, gameName }] = group;
                const gamePath = `/GamePage/${appid}/main`;
                const gameGoal = group.find(goal => !goal.achievementName);
                const achievementGoals = group.filter(goal => goal.achievementName);
                return (
                  <li key={appid} aria-label={gameName}>
                    <GameCard appid={appid} backWindow="main" summary={summaries.get(appid)} waitForSummary footer={(
                      <div className="profile-goals__card-footer">
                        {gameGoal && <ul className="profile-goals__items">{renderGoal(gameGoal, gamePath)}</ul>}
                        {achievementGoals.length > 0 && (
                          <PinnedAchievements count={achievementGoals.length}>
                            {achievementGoals.map(goal => renderGoal(goal, gamePath))}
                          </PinnedAchievements>
                        )}
                      </div>
                    )} />
                  </li>
                );
              })}
            </ul>
          </div>
        );
      }) : <p role={goals === null ? 'alert' : 'status'}>{t(goals === null ? 'LoadFail' : 'loading')}</p>}
    </section>
  );
}
