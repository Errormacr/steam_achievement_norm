import React from 'react';
import { useTranslation } from 'react-i18next';
import { AchievmentsFromView } from '../types';
import { getAchievementDate } from '../utils/achievementDate';
import { getAchievementRarity } from '../utils/achievementRarity';
import AchievementImage from './AchievementImage';
import { GoalButton } from './GoalButton';
import { AchievementDetailsButton } from './AchievementDetailsButton';

interface AchievementRowProps {
  achievement: AchievmentsFromView;
  showGame: boolean;
  isLast: boolean;
  timeZone?: string;
  lastElementRef: (node: HTMLTableRowElement | null) => void;
}

export const AchievementRow: React.FC<AchievementRowProps> = ({ achievement, showGame, isLast, lastElementRef, timeZone }) => {
  const { t, i18n } = useTranslation();
  const date = getAchievementDate(achievement.unlocked, achievement.unlockedDate, i18n.language, timeZone);
  const gameName = showGame ? achievement.game?.gamename : undefined;
  const percent = achievement.percent.toLocaleString(i18n.language === 'russian' ? 'ru' : 'en', { maximumFractionDigits: 2 });

  return (
    <tr ref={isLast ? lastElementRef : undefined} data-achievement-row={`${achievement.appid}-${achievement.name}`}>
      <td>
        <div className="achievement-table__item">
          <AchievementImage
            icon={achievement.unlocked ? achievement.icon : achievement.grayIcon}
            displayName={achievement.displayName}
            description={achievement.description}
            percent={achievement.percent}
            unlockedDate={achievement.unlockedDate}
            unlocked={achievement.unlocked}
            gameName={gameName}
            gray={!achievement.unlocked}
            keyboardDetails
            timeZone={timeZone}
          />
          <div className="achievement-table__copy">
            <strong>{achievement.displayName}</strong>
            <p>{achievement.description || '—'}</p>
            <div className="achievement-table__meta">
              <GoalButton appid={achievement.appid} achievementName={achievement.name} />
              <AchievementDetailsButton achievement={achievement} timeZone={timeZone} />
              {gameName && <span className="achievement-table__game">{gameName}</span>}
            </div>
          </div>
        </div>
      </td>
      <td className="achievement-table__percent achievement-percent" data-rarity={getAchievementRarity(achievement.percent)}>{percent}%</td>
      <td>
        {date ? <time dateTime={date.iso} title={date.detail}>{date.label}</time> : achievement.unlocked ? t('achievementDateUnknown') : '—'}
      </td>
    </tr>
  );
};
