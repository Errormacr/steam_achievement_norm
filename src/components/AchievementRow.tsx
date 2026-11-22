import React from 'react';
import { useTranslation } from 'react-i18next';
import { AchievmentsFromView } from '../types';
import { getAchievementDate } from '../utils/achievementDate';
import AchievementFallbackIcon from './AchievementFallbackIcon';
import { useImageFallback } from '../hooks/useImageFallback';

interface AchievementRowProps {
    achievement: AchievmentsFromView;
    isLast: boolean;
    lastElementRef: (node: HTMLTableRowElement) => void;
}

const getImgClass = (percent: number): string => {
  if (percent <= 5) return 'rare1 table-ach-img';
  if (percent <= 20) return 'rare2 table-ach-img';
  if (percent <= 45) return 'rare3 table-ach-img';
  if (percent <= 60) return 'rare4 table-ach-img';
  return 'rare5 table-ach-img';
};

export const AchievementRow: React.FC<AchievementRowProps> = ({ achievement, isLast, lastElementRef }) => {
  const { i18n } = useTranslation();
  const imgClass = getImgClass(achievement.percent);
  const date = getAchievementDate(achievement.unlocked, achievement.unlockedDate, i18n.language);
  const percent = achievement.percent.toLocaleString(i18n.language === 'russian' ? 'ru' : 'en', { maximumFractionDigits: 2 });

  const icon = achievement.unlocked ? achievement.icon : achievement.grayIcon;
  // Falls back not only when the URL is missing, but also when Steam's CDN
  // answers 404 for it.
  const { handleError, canRender } = useImageFallback(icon);

  // Mirrors the tooltip built in AchievementImage so both views expose the
  // same details on hover, for real and for placeholder icons alike.
  const title = [
    achievement.displayName,
    achievement.description,
    `${percent}%`,
    date?.detail,
  ]
    .filter(Boolean)
    .join('\n');

  return (
        <tr
            ref={isLast ? lastElementRef : undefined}
        >
            <td>
              {canRender ? (
                <img
                  className={imgClass}
                  src={icon as string}
                  alt={achievement.displayName}
                  title={title}
                  onError={handleError}
                />
              ) : (
                <AchievementFallbackIcon
                  className={imgClass}
                  gray={!achievement.unlocked}
                  size={40}
                  title={title}
                />
              )}
            </td>
            <td>
              <strong>{achievement.displayName}</strong>
              {achievement.game?.gamename && <span className="achievement-table__game">{achievement.game.gamename}</span>}
            </td>
            <td>{achievement.description || '—'}</td>
            <td className="achievement-table__percent">{percent}%</td>
            <td>{date ? <time dateTime={date.iso} title={date.detail}>{date.label}</time> : '—'}</td>
        </tr>
  );
};
