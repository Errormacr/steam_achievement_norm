import React, { useEffect, useState, useCallback } from 'react';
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
import { Achievements, AchievmentsFromView, Game, GameDataWithAch, GamePageProps } from '../types';
import { ApiService } from '../services/api.services';
import { logger } from '../utils/logger';
import { getAchievementRarity } from '../utils/achievementRarity';
import AchievementFallbackIcon from './AchievementFallbackIcon';
import { GameCapsuleFallback } from './GameCapsuleImage';
import '../styles/scss/GameCard.scss';

const DEFAULT_CDN = 'https://steamcdn-a.akamaihd.net/steam/apps';
const STORE_ASSETS_CDN = 'https://shared.akamai.steamstatic.com/store_item_assets/';

/**
 * `capsuleUrl` is a path relative to the store assets host. Concatenation binds
 * tighter than `||`, so a missing value would produce a truthy ".../undefined"
 * source and the fallback would never apply.
 */
const buildCapsuleImageUrl = (appid: number, capsuleUrl?: string | null): string => {
  const fallback = `${DEFAULT_CDN}/${appid}/capsule_sm_120.jpg`;
  if (!capsuleUrl) return fallback;
  return capsuleUrl.startsWith('http')
    ? capsuleUrl
    : `${STORE_ASSETS_CDN}${capsuleUrl}`;
};

const GameCard: React.FC<GamePageProps & { onOpen?: () => void }> = ({ appid, backWindow, onOpen }) => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const language = i18n.language;

  const [percent, setPercent] = useState(0);
  const [lastLaunchTime, setLastLaunchTime] = useState('');
  const [playtime, setPlaytime] = useState(0);
  const [all, setAll] = useState(0);
  const [gained, setGained] = useState(0);
  const [gameName, setGameName] = useState('');
  const [game, setGame] = useState<Game | null>(null);
  const [aches, setAches] = useState<AchievmentsFromView[]>([]);
  const [failedCoverUrl, setFailedCoverUrl] = useState<string>();

  const logging = (currentAppid: number, currentBackWindow: string) => {
    onOpen?.();
    navigate(`/GamePage/${currentAppid}/${currentBackWindow}`, {
      state: currentBackWindow === 'main' ? { profileScrollY: window.scrollY } : undefined
    });
  };

  const updateGame = useCallback(async () => {
    const dataSteamId = localStorage.getItem('steamId');
    if (!dataSteamId) return;

    try {
      const gameData = await ApiService.get<GameDataWithAch>(
        `user/${dataSteamId}/game/${appid}/data?language=${language}`
      );

      // A freshly added game has no userData row yet; treat it as zeroed
      // instead of throwing on userData[0].
      const userData = gameData?.userData?.[0];

      setPercent(userData?.percent ?? 0);
      setAll(gameData.achievementCount ?? gameData.achievementsFromView?.length ?? 0);
      setGained(userData?.gainedAch ?? 0);
      setPlaytime(Number(userData?.playtime?.toFixed(2) ?? 0));
      setGameName(gameData.gamename);
      setGame({
        appid: gameData.appid,
        gamename: gameData.gamename,
        lowerGamename: gameData.lowerGamename,
        capsuleUrl: gameData.capsuleUrl,
        headerUrl: gameData.headerUrl,
        libraryCapsule2xUrl: gameData.libraryCapsule2xUrl,
        imageUrlUpdatedAt: gameData.imageUrlUpdatedAt,
      });
      setLastLaunchTime(`${userData?.lastLaunchTime ?? ''}`);
      setAches(
        (gameData.achievementsFromView ?? [])
          .toSorted((a: Achievements, b: Achievements) =>
            new Date(b.unlockedDate).getTime() - new Date(a.unlockedDate).getTime()
          )
          .filter((achievement) => userData?.percent !== 100 || achievement.unlocked)
          .slice(0, 7)
      );
    } catch (error) {
      logger.error(`Failed to load game data for appid ${appid}`, error);
    }
  }, [appid, language]);

  useEffect(() => {
    void updateGame();
  }, [updateGame]);

  const fallbackImageUrl = `${DEFAULT_CDN}/${appid}/capsule_sm_120.jpg`;
  const capsuleImageUrl = buildCapsuleImageUrl(appid, game?.capsuleUrl);
  const locale = language === 'russian' ? 'ru' : 'en';

  return (
    <Card className={`game-card${percent === 100 ? ' game-card--complete' : ''}`}>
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
                      {achievement.unlocked && achievement.unlockedDate && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          {t('profileAchievementDate', { date: new Date(achievement.unlockedDate).toLocaleString(locale) })}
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
    </Card>
  );
};

export default GameCard;
