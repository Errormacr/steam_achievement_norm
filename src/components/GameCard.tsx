import { useDataRevision } from '../hooks/useDataRevision';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Typography,
  Box,
  LinearProgress,
  Tooltip,
  Avatar,
  Grid,
  Chip,
} from '@mui/material';
import { GameDataRow, GameDataWithAch, GamePageProps } from '../types';
import { ApiService } from '../services/api.services';
import { logger } from '../utils/logger';
import { getAchievementRarity } from '../utils/achievementRarity';
import { getAchievementDate } from '../utils/achievementDate';
import AchievementFallbackIcon from './AchievementFallbackIcon';
import { buildCapsuleImageUrl, GameCapsuleFallback, getDefaultCapsuleUrl } from './GameCapsuleImage';
import '../styles/scss/GameCard.scss';

export type GameCardSummary = Pick<GameDataRow, 'game' | 'percent' | 'allAchCount' | 'unlockedCount' | 'playtime' | 'achievementPreview'> & {
  appid: number;
  lastLaunchTime: Date | string | null;
};

const GameCard: React.FC<GamePageProps & { onOpen?: () => void; footer?: React.ReactNode; summary?: GameCardSummary; waitForSummary?: boolean }> = ({ appid, backWindow, onOpen, footer, summary, waitForSummary }) => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  const [detailResult, setDetailResult] = useState<{ path: string; game: GameDataWithAch }>();
  const [failedCoverUrl, setFailedCoverUrl] = useState<string>();
  const steamId = localStorage.getItem('steamId');
  const detailPath = steamId && !waitForSummary && !summary?.achievementPreview
    ? `user/${steamId}/game/${appid}/data?language=${language}`
    : undefined;

  const logging = (currentAppid: number, currentBackWindow: string) => {
    onOpen?.();
    navigate(`/GamePage/${currentAppid}/${currentBackWindow}`, {
      state: currentBackWindow === 'main' ? { profileScrollY: window.scrollY } : undefined
    });
  };

  const dataRevision = useDataRevision();
  useEffect(() => {
    if (!detailPath) return;
    let active = true;
    ApiService.get<GameDataWithAch>(detailPath)
      .then(game => { if (active) setDetailResult({ path: detailPath, game }); })
      .catch(error => logger.error(`Failed to load game data for appid ${appid}`, error));
    return () => { active = false; };
  }, [appid, detailPath, dataRevision]);

  const details = detailResult?.path === detailPath ? detailResult?.game : undefined;
  const game = summary?.game ?? details;
  const userData = details?.userData?.[0];
  const percent = summary?.percent ?? userData?.percent ?? 0;
  const all = summary?.allAchCount ?? details?.achievementCount ?? details?.achievementsFromView?.length ?? 0;
  const gained = summary?.unlockedCount ?? userData?.gainedAch ?? 0;
  const playtime = Number((summary?.playtime ?? userData?.playtime ?? 0).toFixed(2));
  const lastLaunchTime = String(summary?.lastLaunchTime ?? userData?.lastLaunchTime ?? '');
  const gameName = game?.gamename ?? '';
  const aches = summary?.achievementPreview ?? (details?.achievementsFromView ?? [])
    .toSorted((a, b) => Number(b.unlocked) - Number(a.unlocked) ||
      (new Date(b.unlockedDate ?? 0).getTime() || 0) - (new Date(a.unlockedDate ?? 0).getTime() || 0))
    .filter(achievement => percent !== 100 || achievement.unlocked)
    .slice(0, 7);
  const fallbackImageUrl = getDefaultCapsuleUrl(appid);
  const capsuleImageUrl = buildCapsuleImageUrl(appid, game?.capsuleUrl);
  const locale = language === 'russian' ? 'ru' : 'en';

  if (waitForSummary && !summary) return null;

  return (
    <Card className={`game-card${percent === 100 ? ' game-card--complete' : ''}${footer ? ' game-card--has-footer' : ''}`}>
      <CardActionArea onClick={() => logging(appid, backWindow)} className="game-card__action">
        <Box className="game-card__top">
          <Box className="game-card__top-row">
            {failedCoverUrl === capsuleImageUrl ? (
              <GameCapsuleFallback className="game-card__fallback" alt={gameName} />
            ) : <CardMedia
              key={capsuleImageUrl}
              component="img"
              className="game-card__image"
              image={capsuleImageUrl}
              alt={gameName}
              onError={(e) => {
                // Fall back to the public CDN exactly once; re-assigning the
                // same broken URL would loop forever.
                const target = e.currentTarget as HTMLImageElement;
                if (target.src !== fallbackImageUrl) {
                  target.src = fallbackImageUrl;
                } else {
                  setFailedCoverUrl(capsuleImageUrl);
                }
              }}
            />}
            <Chip className="game-card__chip" label={`${playtime.toLocaleString(locale)} ${t('Hours')}`} size="small" />
          </Box>
          <Box className="game-card__meta">
            <Typography gutterBottom variant="h6" component="div" className="game-card__title">
              {gameName}
            </Typography>
          </Box>
        </Box>

        <CardContent className="game-card__content">
          <Grid container className="game-card__achievements">
            {aches.map((achievement) => {
              const icon = achievement.unlocked ? achievement.icon : achievement.grayIcon;
              const hasIcon = Boolean(icon);
              const date = getAchievementDate(achievement.unlocked, achievement.unlockedDate, language);
              return (
                <Grid
                  key={achievement.name}
                  className={`achievement-hover game-card__achievement${achievement.unlocked ? '' : ' game-card__achievement--locked'}`}
                  data-rarity={getAchievementRarity(achievement.percent)}
                >
                  <Tooltip title={
                    <React.Fragment>
                      <Typography color="inherit" variant="subtitle2">{achievement.displayName}</Typography>
                      <Typography variant="body2">{achievement.description}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {t('profileAchievementRarity', { rarity: `${achievement.percent.toLocaleString(locale, { maximumFractionDigits: 2 })}%` })}
                      </Typography>
                      {achievement.unlocked && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          {date ? t('profileAchievementDate', { date: date.detail }) : t('achievementDateUnknown')}
                        </Typography>
                      )}
                    </React.Fragment>
                  }>
                    {hasIcon ? (
                      <Avatar
                        className="game-card__avatar"
                        src={icon}
                        alt={achievement.displayName}
                      />
                    ) : (
                      <AchievementFallbackIcon
                        className="game-card__avatar"
                        gray={!achievement.unlocked}
                        size={40}
                      />
                    )}
                  </Tooltip>
                </Grid>
              );
            })}
          </Grid>
          <Box className="game-card__progress-header">
            <Typography variant="body2" className="game-card__muted">
              {t('gameCardUnlockedCount', { gained, total: all })}
            </Typography>
            <Typography variant="body2" className="game-card__percent">
              {percent.toLocaleString(locale, { maximumFractionDigits: 2 })}%
            </Typography>
          </Box>
          <LinearProgress
            className="game-card__progress"
            aria-label={t('PercentAch')}
            variant="determinate"
            value={percent}
          />
          {lastLaunchTime && (
            <Typography component="time" dateTime={lastLaunchTime} className="game-card__last-launch">
              {t('LastLaunchSort')}: {lastLaunchTime.substring(0, 10)}
            </Typography>
          )}
        </CardContent>
      </CardActionArea>
      {footer}
    </Card>
  );
};

export default GameCard;
