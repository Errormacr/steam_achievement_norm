import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import '../styles/scss/LastAchContainer.scss';
import AchievementImage from '../components/AchievementImage';
import { AchievmentsFromView, Pagination } from '../types';
import { ApiService } from '../services/api.services';

const LastAchContainer: React.FC<{ steamId: string }> = ({ steamId }) => {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const [allAch, setAllAch] = useState<AchievmentsFromView[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setAllAch(null);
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
  }, [language, steamId]);

  if (loadFailed) return <p role="alert">{t('LoadFail')}</p>;
  if (!allAch) return <p role="status">{t('loading')}</p>;
  if (!allAch.length) return <p>{t('noAchievements')}</p>;

  return (
    <div className="last_ach_container">
      {allAch.map((ach) => (
        <AchievementImage
          key={`${ach.appid}-${ach.name}`}
          icon={ach.icon}
          displayName={ach.displayName}
          description={ach.description}
          percent={ach.percent}
          unlockedDate={ach.unlockedDate ? new Date(ach.unlockedDate) : null}
          gameName={ach.game?.gamename}
          keyboardDetails
        />
      ))}
    </div>
  );
};

export default LastAchContainer;
