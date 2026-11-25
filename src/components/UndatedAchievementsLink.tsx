import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

interface Props {
  count: number;
  gameAppid?: number;
  backWindow?: 'main' | 'Stats';
  className?: string;
}

export function UndatedAchievementsLink({ count, gameAppid, backWindow = 'Stats', className = 'profile-link' }: Readonly<Props>) {
  const { t, i18n } = useTranslation();
  if (count <= 0) return null;

  const formattedCount = count.toLocaleString(i18n.language === 'russian' ? 'ru' : 'en');
  return (
    <Link className={className} to={`/Achievements/0/100/undated/${backWindow}/${gameAppid ?? 'undefined'}`}
      state={backWindow === 'Stats' ? { fromStats: true } : undefined}>
      {t('statsUndatedAchievements', { count, formattedCount })}
    </Link>
  );
}
