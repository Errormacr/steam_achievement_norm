import React, { useEffect, useId, useRef, useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, useMediaQuery } from '@mui/material';
import { EmojiEventsOutlined } from '@mui/icons-material';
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

interface Props {
  rewards: AchievementRewardGame[];
  accountProgress?: Percent;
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

function RewardTile ({ achievement, appid, delay, rarityPercent, onClose }: Readonly<{
  achievement: Achievement;
  appid: number;
  delay: number;
  rarityPercent: string;
  onClose: () => void;
}>) {
  const rarity = getAchievementRarity(achievement.percent);
  const query = new URLSearchParams({ achievement: achievement.name });
  const style = { '--reward-delay': `${delay}ms` } as React.CSSProperties;

  return (
    <li className="achievement-rewards__tile" data-rarity={rarity} style={style}>
      <Link to={`/GamePage/${appid}/main?${query}`} className="achievement-rewards__reward-link" onClick={onClose}>
        <RewardIcon icon={achievement.icon} legendary={rarity === 'rare1'} />
        <span className="achievement-rewards__reward-copy">
          <strong>{achievement.displayName}</strong>
          {achievement.description && <span>{achievement.description}</span>}
        </span>
        <span className="achievement-rewards__rarity">{rarityPercent}</span>
      </Link>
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
    '--reward-progress-from': previous / 100,
    '--reward-progress-to': current / 100,
    '--reward-progress-delay': `${delay}ms`
  } as React.CSSProperties;
  const previousLabel = format(previous);
  const currentLabel = format(current);

  return (
    <div className="achievement-rewards__progress" style={style}>
      <div className="achievement-rewards__progress-track" role="progressbar" aria-label={label} aria-valuenow={current}>
        <span />
      </div>
      <div className="achievement-rewards__progress-value">
        {previousLabel !== currentLabel && <span>{previousLabel} → </span>}
        <strong>{currentLabel}</strong>
      </div>
    </div>
  );
}

export default function AchievementRewards ({ rewards, accountProgress, onClose }: Readonly<Props>) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const descriptionId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [animationFinished, setAnimationFinished] = useState(false);
  const total = rewards.reduce((count, game) => count + game.achievements.length, 0);
  const stagger = Math.min(140, REVEAL_SPAN / Math.max(1, total - 1));
  const finalRevealEnd = FIRST_REVEAL_DELAY + (total - 1) * stagger + REVEAL_DURATION;
  const animate = total > 0 && !animationFinished && !reducedMotion;
  const locale = i18n.language === 'russian' ? 'ru' : 'en';
  const percentage = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const formatPercent = (value: number) => `${percentage.format(value)}%`;
  const accountPercentage = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const delta = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, signDisplay: 'exceptZero' });

  useEffect(() => {
    if (!animate) return;
    const animationTime = finalRevealEnd + PROGRESS_DURATION;
    const timer = window.setTimeout(() => setAnimationFinished(true), animationTime);
    return () => window.clearTimeout(timer);
  }, [animate, finalRevealEnd]);

  if (total === 0) return null;

  const dialogStyle = {
    '--reward-reveal-duration': `${REVEAL_DURATION}ms`,
    '--reward-progress-duration': `${PROGRESS_DURATION}ms`
  } as React.CSSProperties;
  let firstRewardIndex = 0;
  const skipAnimation = () => {
    closeButton.current?.focus();
    setAnimationFinished(true);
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
      className={`achievement-rewards${animate ? ' achievement-rewards--animated' : ''}`}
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
      {accountProgress && (
        <section className="achievement-rewards__account" aria-label={t('achievementRewardsAccountProgress')}>
          <div className="achievement-rewards__account-heading">
            <span>{t('achievementRewardsAccountProgress')}</span>
            <strong data-direction={Math.sign(accountProgress.change)}>
              {t('achievementRewardsAccountChange', { change: delta.format(accountProgress.change) })}
            </strong>
          </div>
          <RewardProgress label={t('achievementRewardsAccountProgress')} previous={accountProgress.oldPercent}
            current={accountProgress.newPercent} delay={finalRevealEnd} format={value => `${accountPercentage.format(value)}%`} />
        </section>
      )}
      <DialogContent className="achievement-rewards__content">
        {rewards.map(game => {
          const startIndex = firstRewardIndex;
          firstRewardIndex += game.achievements.length;
          const progressDelay = FIRST_REVEAL_DELAY + Math.max(startIndex, firstRewardIndex - 1) * stagger + REVEAL_DURATION;

          return (
            <section key={game.appid} className="achievement-rewards__game" aria-labelledby={`${titleId}-${game.appid}`}>
              <header className="achievement-rewards__game-heading">
                <GameCapsuleImage appid={String(game.appid)} alt="" capsuleUrl={game.capsuleUrl} size={144} className="achievement-rewards__cover" />
                <div className="achievement-rewards__game-copy">
                  <h3 id={`${titleId}-${game.appid}`}>{game.gameName}</h3>
                  <RewardProgress label={t('achievementRewardsProgress')} previous={game.previousPercent}
                    current={game.percent} delay={progressDelay} format={formatPercent} />
                </div>
              </header>
              <ul className="achievement-rewards__tiles">
                {game.achievements.map((achievement, index) => (
                  <RewardTile key={achievement.name} achievement={achievement} appid={game.appid}
                    delay={FIRST_REVEAL_DELAY + (startIndex + index) * stagger}
                    rarityPercent={formatPercent(achievement.percent)} onClose={onClose} />
                ))}
              </ul>
            </section>
          );
        })}
      </DialogContent>
      <DialogActions className="achievement-rewards__actions">
        {animate && <Button onClick={skipAnimation}>{t('achievementRewardsSkip')}</Button>}
        <Button variant="contained" autoFocus ref={closeButton} onClick={onClose}>{t('Close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
