import React from 'react';
import { useTranslation } from 'react-i18next';
import { Typography, Card, CardMedia } from '@mui/material';
import CircularProgressSVG from './CircularProgressSVG';
import '../styles/scss/GameHeader.scss';

interface GameHeaderProps {
  game: {
    appid: number;
    gameName: string;
    percent: number;
    gained: number;
    all: number;
    headerUrl?: string | null;
  };
}

const DEFAULT_HEADER_URL = 'https://steamcdn-a.akamaihd.net/steam/apps';

/**
 * `headerUrl` is a path relative to the store assets host. String concatenation
 * binds tighter than `||`, so the fallback must be chosen before building the
 * URL — otherwise a missing value yields a truthy ".../undefined" source.
 */
const buildHeaderImageUrl = (appid: number, headerUrl?: string | null): string => {
  const fallback = `${DEFAULT_HEADER_URL}/${appid}/header.jpg`;
  if (!headerUrl) return fallback;
  return headerUrl.startsWith('http')
    ? headerUrl
    : `https://shared.akamai.steamstatic.com/store_item_assets/${headerUrl}`;
};

const GameHeader: React.FC<GameHeaderProps> = ({ game }) => {
  const { t } = useTranslation();
  const headerImageUrl = buildHeaderImageUrl(game.appid, game.headerUrl);
  const fallbackUrl = `${DEFAULT_HEADER_URL}/${game.appid}/header.jpg`;

  return (
    <Card component="section" className="game-header">
      <CardMedia
        className="game-header__image"
        component="img"
        image={headerImageUrl}
        alt=""
        onLoad={event => { event.currentTarget.hidden = false; }}
        onError={event => {
          const image = event.currentTarget;
          if (image.src !== fallbackUrl) {
            image.src = fallbackUrl;
          } else {
            image.hidden = true;
          }
        }}
      />
      <div className="game-header__copy">
        <Typography component="h1" className="game-header__title">{game.gameName}</Typography>
        <p>{t('AchievementGameSubtitle')}</p>
      </div>
      <div className="game-header__stats">
        <CircularProgressSVG percent={game.percent} size={104} strokeWidth={10} />
        <div>
          <span className="game-header__subtitle">{t('GainedFromAll')}</span>
          <strong className="game-header__counter">{game.gained} / {game.all}</strong>
        </div>
      </div>
    </Card>
  );
};

export default GameHeader;
