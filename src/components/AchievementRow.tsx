import React from 'react';
import { useTranslation } from 'react-i18next';
import { AchievmentsFromView } from '../types';
import { getAchievementDate } from '../utils/achievementDate';
import { getAchievementRarity } from '../utils/achievementRarity';
import AchievementFallbackIcon from './AchievementFallbackIcon';
import { useImageFallback } from '../hooks/useImageFallback';
import { GoalButton } from './GoalButton';

interface AchievementRowProps {
    achievement: AchievmentsFromView;
    isLast: boolean;
    lastElementRef: (node: HTMLTableRowElement) => void;
}

export const AchievementRow: React.FC<AchievementRowProps> = ({ achievement, isLast, lastElementRef }) => {
  const { t, i18n } = useTranslation();
  const rarity = getAchievementRarity(achievement.percent);
  const imgClass = `${rarity} table-ach-img`;
  const date = getAchievementDate(achievement.unlocked, achievement.unlockedDate, i18n.language);
  const unknownDateLabel = achievement.unlocked ? t('achievementDateUnknown') : undefined;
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
    date?.detail ?? unknownDateLabel,
  ]
    .filter(Boolean)
    .join('\n');

  return (
        <tr
            ref={isLast ? lastElementRef : undefined}
        >
            <td>
              <div className="achievement-hover achievement-table__icon" data-rarity={rarity}>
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
              </div>
            </td>
            <td>
              <strong>{achievement.displayName}</strong>
              {achievement.game?.gamename && <span className="achievement-table__game">{achievement.game.gamename}</span>}
              <div><GoalButton appid={achievement.appid} achievementName={achievement.name} /></div>
            </td>
            <td>{achievement.description || '—'}</td>
            <td className="achievement-table__percent">{percent}%</td>
            <td>{date ? <time dateTime={date.iso} title={date.detail}>{date.label}</time> : unknownDateLabel ?? '—'}</td>
        </tr>
  );
};
