import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Tooltip, useMediaQuery } from '@mui/material';
import { EmojiEventsOutlined, LockOpenOutlined, LockOutlined } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import AchievementFallbackIcon from '../components/AchievementFallbackIcon';
import GameCapsuleImage from '../components/GameCapsuleImage';
import { useImageFallback } from '../hooks/useImageFallback';
import type { AchievementRewardGame, Percent } from '../types';
import { getAchievementRarity } from '../utils/achievementRarity';
import '../styles/scss/AchievementRewards.scss';

const REVEAL_DURATION = 650;
const PROGRESS_DURATION = 810;
const FIRST_REVEAL_DELAY = 120;
const REVEAL_SPAN = 1450;
const LOCK_OPEN_DURATION = 320;

type RewardPhase = 'locked' | 'opening' | 'revealing' | 'revealed';

interface Props {
  batchId: string;
  rewards: AchievementRewardGame[];
  accountProgress?: Percent;
  restoredScrollTop?: number;
  onNavigate: (scrollTop: number) => void;
  onClose: () => void;
}

type Achievement = AchievementRewardGame['achievements'][number];

function RewardIcon ({ icon, legendary }: Readonly<{ icon: string | null; legendary: boolean }>) {
  const { handleError, canRender } = useImageFallback(icon);

  return (
    <span className="achievement-rewards__icon" aria-hidden="true">
      {canRender && icon
        ? <img src={icon} alt="" width={56} height={56} onError={handleError} />
        : <AchievementFallbackIcon size={56} />}
      {legendary && <span className="achievement-rewards__sparks" />}
    </span>
  );
}

function RewardTile ({ achievement, appid, gameName, batchId, delay, rarityPercent, onFollow }: Readonly<{
  achievement: Achievement;
  appid: number;
  gameName: string;
  batchId: string;
  delay: number;
  rarityPercent: string;
  onFollow: React.MouseEventHandler<HTMLAnchorElement>;
}>) {
  const { t } = useTranslation();
  const rarity = getAchievementRarity(achievement.percent);
  const query = new URLSearchParams({ achievement: achievement.name });
  const style = { '--reward-delay': `${delay}ms` } as React.CSSProperties;
  const details = [gameName, achievement.displayName, achievement.description,
    t('profileAchievementRarity', { rarity: rarityPercent })].filter(Boolean).join('\n');

  return (
    <li className="achievement-rewards__tile" data-rarity={rarity} style={style}>
      <Tooltip title={details} describeChild slotProps={{ tooltip: { sx: { whiteSpace: 'pre-line' } } }}>
        <Link to={`/GamePage/${appid}/main?${query}`} replace={false} state={{ achievementRewardBatchId: batchId }}
          className="achievement-rewards__reward-link" onClick={onFollow}>
          <RewardIcon icon={achievement.icon} legendary={rarity === 'rare1'} />
          <span className="achievement-rewards__reward-copy">
            <strong>{achievement.displayName}</strong>
            {achievement.description && <span>{achievement.description}</span>}
          </span>
          <span className="achievement-rewards__rarity">{rarityPercent}</span>
        </Link>
      </Tooltip>
    </li>
  );
}

function RewardProgress ({ label, previous, current, delay, format }: Readonly<{
  label: string;
  previous: number;
  current: number;
  delay: number;
  format: (value: number) => string;
}>) {
  const style = {
    '--reward-progress-from': `${previous}%`,
    '--reward-progress-to': `${current}%`,
    '--reward-progress-delay': `${delay}ms`
  } as React.CSSProperties;
  const previousLabel = format(previous);
  const currentLabel = format(current);

  return (
    <div className="achievement-rewards__progress" style={style}>
      <div className="achievement-rewards__progress-track" data-direction={Math.sign(current - previous)}
        role="progressbar" aria-label={label} aria-valuenow={current}>
        <span />
      </div>
      <div className="achievement-rewards__progress-value">
        {previousLabel !== currentLabel && <span>{previousLabel} → </span>}
        <strong>{currentLabel}</strong>
      </div>
    </div>
  );
}

export default function AchievementRewards ({ batchId, rewards, accountProgress, restoredScrollTop, onNavigate, onClose }: Readonly<Props>) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const descriptionId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [phase, setPhase] = useState<RewardPhase>(restoredScrollTop === undefined ? 'locked' : 'revealed');
  const total = rewards.reduce((count, game) => count + game.achievements.length, 0);
  const stagger = Math.min(140, REVEAL_SPAN / Math.max(1, total - 1));
  const finalRevealEnd = FIRST_REVEAL_DELAY + (total - 1) * stagger + REVEAL_DURATION;
  const showLock = phase === 'locked' || phase === 'opening';
  const animate = phase === 'revealing' && !reducedMotion;
  const locale = i18n.language === 'russian' ? 'ru' : 'en';
  const percentage = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const formatPercent = (value: number) => `${percentage.format(value)}%`;
  const accountPercentage = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const delta = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
  const formatAccountChange = (change: number) => {
    if (change !== 0 && Math.abs(change) < 0.01) {
      return t(change > 0 ? 'achievementRewardsSmallGain' : 'achievementRewardsSmallLoss', {
        limit: accountPercentage.format(0.01)
      });
    }
    return t('achievementRewardsAccountChange', { change: delta.format(change) });
  };
  const attachContent = useCallback((element: HTMLDivElement | null) => {
    content.current = element;
    if (element && restoredScrollTop !== undefined) element.scrollTop = restoredScrollTop;
  }, [restoredScrollTop]);

  const followRewardLink: React.MouseEventHandler<HTMLAnchorElement> = event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    onNavigate(content.current?.scrollTop ?? 0);
  };

  useEffect(() => {
    if (phase !== 'opening' && phase !== 'revealing') return;
    if (reducedMotion) {
      closeButton.current?.focus();
      setPhase('revealed');
      return;
    }

    const timer = window.setTimeout(() => {
      if (phase === 'opening') {
        closeButton.current?.focus();
        setPhase('revealing');
      } else {
        setPhase('revealed');
      }
    }, phase === 'opening' ? LOCK_OPEN_DURATION : finalRevealEnd + PROGRESS_DURATION);
    return () => window.clearTimeout(timer);
  }, [phase, reducedMotion, finalRevealEnd]);

  if (total === 0) return null;

  const dialogStyle = {
    '--reward-reveal-duration': `${REVEAL_DURATION}ms`,
    '--reward-lock-duration': `${LOCK_OPEN_DURATION}ms`,
    '--reward-progress-duration': `${PROGRESS_DURATION}ms`
  } as React.CSSProperties;
  let firstRewardIndex = 0;
  const skipAnimation = () => {
    closeButton.current?.focus();
    setPhase('revealed');
  };
  const unlock = () => {
    if (phase !== 'locked') return;
    if (reducedMotion) skipAnimation();
    else setPhase('opening');
  };

  return (
    <Dialog
      open
      fullWidth
      maxWidth="md"
      scroll="paper"
      onClose={onClose}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className={`achievement-rewards${animate ? ' achievement-rewards--animated' : ''}${phase === 'opening' ? ' achievement-rewards--opening' : ''}`}
      slotProps={{ paper: { style: dialogStyle } }}
      transitionDuration={reducedMotion ? 0 : 180}
    >
      <div className="achievement-rewards__heading">
        <span className="achievement-rewards__trophy" aria-hidden="true"><EmojiEventsOutlined /></span>
        <div className="achievement-rewards__heading-copy">
          <DialogTitle id={titleId}>{t('achievementRewardsTitle')}</DialogTitle>
          <p id={descriptionId}>{t('achievementRewardsCount', { count: total })}</p>
        </div>
      </div>
      {!showLock && accountProgress && (
        <section className="achievement-rewards__account" aria-label={t('achievementRewardsAccountProgress')}>
          <div className="achievement-rewards__account-heading">
            <span>{t('achievementRewardsAccountProgress')}</span>
            <strong data-direction={Math.sign(accountProgress.change)}>
              {formatAccountChange(accountProgress.change)}
            </strong>
          </div>
          <RewardProgress label={t('achievementRewardsAccountProgress')} previous={accountProgress.oldPercent}
            current={accountProgress.newPercent} delay={finalRevealEnd} format={value => `${accountPercentage.format(value)}%`} />
        </section>
      )}
      <DialogContent className="achievement-rewards__content" ref={attachContent}>
        {showLock ? (
          <div className="achievement-rewards__lock-stage">
            <button className="achievement-rewards__unlock" type="button" autoFocus
              aria-disabled={phase === 'opening'} onClick={unlock}>
              <span className="achievement-rewards__lock-medallion" aria-hidden="true">
                {phase === 'opening' ? <LockOpenOutlined /> : <LockOutlined />}
              </span>
              <span className="achievement-rewards__unlock-label">
                {t(phase === 'opening' ? 'achievementRewardsOpening' : 'achievementRewardsUnlock')}
              </span>
            </button>
          </div>
        ) : rewards.map(game => {
          const startIndex = firstRewardIndex;
          firstRewardIndex += game.achievements.length;
          const progressDelay = FIRST_REVEAL_DELAY + Math.max(startIndex, firstRewardIndex - 1) * stagger + REVEAL_DURATION;

          return (
            <section key={game.appid} className="achievement-rewards__game" aria-labelledby={`${titleId}-${game.appid}`}>
              <header className="achievement-rewards__game-heading">
                <GameCapsuleImage appid={String(game.appid)} alt="" capsuleUrl={game.capsuleUrl} size={144} className="achievement-rewards__cover" />
                <div className="achievement-rewards__game-copy">
                  <h3 id={`${titleId}-${game.appid}`}>
                    <Link to={`/GamePage/${game.appid}/main`} replace={false} state={{ achievementRewardBatchId: batchId }}
                      className="achievement-rewards__game-link" onClick={followRewardLink}>{game.gameName}</Link>
                  </h3>
                  <RewardProgress label={t('achievementRewardsProgress')} previous={game.previousPercent}
                    current={game.percent} delay={progressDelay} format={formatPercent} />
                </div>
              </header>
              <ul className="achievement-rewards__tiles">
                {game.achievements.map((achievement, index) => (
                  <RewardTile key={achievement.name} achievement={achievement} appid={game.appid} gameName={game.gameName} batchId={batchId}
                    delay={FIRST_REVEAL_DELAY + (startIndex + index) * stagger}
                    rarityPercent={formatPercent(achievement.percent)} onFollow={followRewardLink} />
                ))}
              </ul>
            </section>
          );
        })}
      </DialogContent>
      <DialogActions className="achievement-rewards__actions">
        {(animate || phase === 'opening') && <Button onClick={skipAnimation}>{t('achievementRewardsSkip')}</Button>}
        <Button variant="contained" autoFocus={!showLock} ref={closeButton} onClick={onClose}>{t('Close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
