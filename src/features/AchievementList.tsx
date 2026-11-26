import React from 'react';
import { useTranslation } from 'react-i18next';
import { AchievmentsFromView } from '../types';
import AchievementImage from '../components/AchievementImage';
import { GoalButton } from '../components/GoalButton';
import { getAchievementDate } from '../utils/achievementDate';
import { getAchievementRarity } from '../utils/achievementRarity';

interface AchievementListProps {
  achievements: AchievmentsFromView[];
  showGame: boolean;
  newAchievements: number[];
  lastAchievementRef: (node: HTMLElement | null) => void;
}

export const AchievementList: React.FC<AchievementListProps> = ({ achievements, showGame, newAchievements, lastAchievementRef }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'russian' ? 'ru' : 'en';
  return (
    <div className="AchCont">
      {achievements.map((achievement, index, arr) => {
        const date = getAchievementDate(achievement.unlocked, achievement.unlockedDate, i18n.language);
        const gameName = showGame ? achievement.game?.gamename : undefined;
        return (
          <article
            key={`${achievement.appid}-${achievement.name}`}
            ref={index === arr.length - 1 ? lastAchievementRef : undefined}
            className={`achievement-item ${newAchievements.includes(index) ? 'new-achievement' : ''}`}
          >
            <div className="achievement-item__header">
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
              />
              <div className="achievement-item__name">
                <h2>{achievement.displayName}</h2>
                {gameName && <span>{gameName}</span>}
              </div>
              <span className="achievement-item__percent achievement-percent" data-rarity={getAchievementRarity(achievement.percent)} title={t('PercentPlayer')}>
                {achievement.percent.toLocaleString(locale, { maximumFractionDigits: 2 })}%
              </span>
            </div>
            <p className="achievement-item__description">{achievement.description || '—'}</p>
            <dl className="achievement-item__date">
              <dt>{t('DataGain')}</dt>
              <dd>{date ? <time dateTime={date.iso} title={date.detail}>{date.label}</time> : achievement.unlocked ? t('achievementDateUnknown') : '—'}</dd>
            </dl>
            <GoalButton appid={achievement.appid} achievementName={achievement.name} />
          </article>
        );
      })}
    </div>
  );
};
