import React from 'react';
import AchievementFallbackIcon from './AchievementFallbackIcon';
import { useImageFallback } from '../hooks/useImageFallback';
import Tooltip from '@mui/material/Tooltip';
import { useTranslation } from 'react-i18next';

interface AchievementImageProps {
  icon: string | null;
  displayName: string;
  description: string;
  percent: number;
  unlockedDate: Date | null;
  gameName?: string;
  gray?: boolean;
  keyboardDetails?: boolean;
}
const getAchievementClass = (percent: number): string => {
  if (percent <= 5) return 'rare1';
  if (percent <= 20) return 'rare2';
  if (percent <= 45) return 'rare3';
  if (percent <= 60) return 'rare4';
  return 'rare5';
};

const formatDate = (date: Date | null): string => {
  if (!date) return '';
  return date.toLocaleString();
};

const AchievementImage: React.FC<AchievementImageProps> = ({
  icon,
  displayName,
  description,
  percent,
  unlockedDate,
  gameName,
  gray = false,
  keyboardDetails = false
}) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'russian' ? 'ru' : 'en';
  const rarity = `${percent.toLocaleString(locale, { maximumFractionDigits: 2 })}%`;
  const localizedDate = unlockedDate?.toLocaleString(locale);
  const title = [
    gameName,
    displayName,
    description,
    keyboardDetails ? t('profileAchievementRarity', { rarity }) : `${percent.toFixed(2)}%`,
    keyboardDetails && localizedDate ? t('profileAchievementDate', { date: localizedDate }) : formatDate(unlockedDate)
  ]
    .filter(Boolean)
    .join('\n');

  const { handleError, canRender } = useImageFallback(icon);
  const imageTitle = keyboardDetails ? undefined : title;
  const className = getAchievementClass(percent);
  const image = canRender && icon ? (
    <img
      className={className}
      src={icon}
      alt={keyboardDetails ? '' : displayName}
      title={imageTitle}
      onError={handleError}
    />
  ) : (
    <AchievementFallbackIcon className={className} gray={gray} title={imageTitle} />
  );

  return keyboardDetails ? (
    <Tooltip title={title} slotProps={{ tooltip: { sx: { whiteSpace: 'pre-line' } } }}>
      <div className="Cont" tabIndex={0} role="img">
        {image}
      </div>
    </Tooltip>
  ) : (
    <div className="Cont">{image}</div>
  );
};

export default AchievementImage;
