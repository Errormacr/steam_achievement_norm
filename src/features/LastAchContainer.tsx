import { useDataRevision } from '../hooks/useDataRevision';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import '../styles/scss/LastAchContainer.scss';
import AchievementImage from '../components/AchievementImage';
import { AchievmentsFromView, Pagination } from '../types';
import { ApiService } from '../services/api.services';
import { getAchievementDate } from '../utils/achievementDate';

const LastAchContainer: React.FC<{ steamId: string }> = ({ steamId }) => {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const locale = language === 'russian' ? 'ru' : 'en';
  const [allAch, setAllAch] = useState<AchievmentsFromView[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const dataRevision = useDataRevision();
  useEffect(() => {
    let active = true;
    setLoadFailed(false);
    const query = new URLSearchParams({
      orderBy: 'unlockedDate',
      desc: '1',
      language,
      unlocked: '1',
      page: '1',
      pageSize: '36'
    });
    ApiService.get<Pagination<AchievmentsFromView>>(`user/${steamId}/achievements?${query}`)
      .then((data) => {
        if (active) setAllAch(data?.rows ?? []);
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, [language, steamId, dataRevision]);

  if (loadFailed && !allAch) return <p role="alert">{t('LoadFail')}</p>;
  if (!allAch) return <p role="status">{t('loading')}</p>;
  if (!allAch.length) return <p>{t('noAchievements')}</p>;

  return (
    <ul className="last_ach_container">
      {allAch.map((ach) => (
        <li className="profile-achievement" key={`${ach.appid}-${ach.name}`}>
          <AchievementImage
            icon={ach.icon}
            displayName={ach.displayName}
            description={ach.description}
            percent={ach.percent}
            unlockedDate={ach.unlockedDate}
            unlocked={ach.unlocked}
            gameName={ach.game?.gamename}
            keyboardDetails
          />
          <div className="profile-achievement__label">
            <span>{ach.displayName}</span>
            {ach.game?.gamename && <small>{ach.game.gamename}</small>}
            {ach.unlocked && !getAchievementDate(ach.unlocked, ach.unlockedDate, language) && (
              <small>{t('achievementDateUnknown')}</small>
            )}
          </div>
          <span className="profile-achievement__rarity">
            {ach.percent.toLocaleString(locale, { maximumFractionDigits: 2 })}%
          </span>
        </li>
      ))}
    </ul>
  );
};

export default LastAchContainer;
