import React from 'react';
import AchievementFallbackIcon from './AchievementFallbackIcon';
import { useImageFallback } from '../hooks/useImageFallback';
import { getAchievementRarity } from '../utils/achievementRarity';
import { getAchievementDate } from '../utils/achievementDate';
import Tooltip from '@mui/material/Tooltip';
import { useTranslation } from 'react-i18next';

interface AchievementImageProps {
  icon: string | null;
  displayName: string;
  description: string;
  percent: number;
  unlockedDate: Date | string | null;
  unlocked?: boolean;
  gameName?: string;
  gray?: boolean;
  keyboardDetails?: boolean;
  suppressDetails?: boolean;
  timeZone?: string;
}
const AchievementImage: React.FC<AchievementImageProps> = ({
  icon,
  displayName,
  description,
  percent,
  unlockedDate,
  unlocked = Boolean(unlockedDate),
  gameName,
  gray = false,
  keyboardDetails = false,
  suppressDetails = false,
  timeZone,
}) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'russian' ? 'ru' : 'en';
  const rarity = `${percent.toLocaleString(locale, { maximumFractionDigits: 2 })}%`;
  const date = getAchievementDate(unlocked, unlockedDate, i18n.language, timeZone);
  const dateDetail = date && keyboardDetails ? t('profileAchievementDate', { date: date.detail }) : date?.detail;
  const title = [
    gameName,
    displayName,
    description,
    keyboardDetails ? t('profileAchievementRarity', { rarity }) : `${percent.toFixed(2)}%`,
    dateDetail ?? (unlocked ? t('achievementDateUnknown') : undefined)
  ]
    .filter(Boolean)
    .join('\n');

  const { handleError, canRender } = useImageFallback(icon);
  const imageTitle = keyboardDetails || suppressDetails ? undefined : title;
  const className = getAchievementRarity(percent);
  const image = canRender && icon ? (
    <img
      className={className}
      src={icon}
      alt={keyboardDetails || suppressDetails ? '' : displayName}
      title={imageTitle}
      onError={handleError}
    />
  ) : (
    <AchievementFallbackIcon className={className} gray={gray} title={imageTitle} />
  );

  if (suppressDetails) return <span aria-hidden="true">{image}</span>;

  return keyboardDetails ? (
    <Tooltip title={title} slotProps={{ tooltip: { sx: { whiteSpace: 'pre-line' } } }}>
      <div className="Cont achievement-hover" data-rarity={className} tabIndex={0} role="img">
        {image}
      </div>
    </Tooltip>
  ) : (
    <div className="Cont achievement-hover" data-rarity={className}>{image}</div>
  );
};

export default AchievementImage;
