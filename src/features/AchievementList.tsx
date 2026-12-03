import React, { useEffect, useId, useRef, useState } from 'react';
import { Popper } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { AchievmentsFromView } from '../types';
import AchievementImage from '../components/AchievementImage';
import { GoalButton } from '../components/GoalButton';
import { AchievementDetailsButton } from '../components/AchievementDetailsButton';
import { getAchievementDate } from '../utils/achievementDate';
import { getAchievementRarity } from '../utils/achievementRarity';

interface AchievementListProps {
  achievements: AchievmentsFromView[];
  showGame: boolean;
  newAchievements: number[];
  timeZone?: string;
  lastAchievementRef: (node: HTMLElement | null) => void;
}

interface Selection {
  key: string;
  anchor: HTMLButtonElement;
}

function achievementKey(achievement: AchievmentsFromView) {
  return JSON.stringify([achievement.appid, achievement.name]);
}

export const AchievementList: React.FC<AchievementListProps> = ({ achievements, showGame, newAchievements, lastAchievementRef, timeZone }) => {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [hover, setHover] = useState<Selection | null>(null);
  const [focus, setFocus] = useState<Selection | null>(null);
  const [pinned, setPinned] = useState<Selection | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const dialogOpen = useRef(false);
  const selection = pinned ?? focus ?? hover;
  const achievement = selection && achievements.find(item => achievementKey(item) === selection.key);
  const date = achievement && getAchievementDate(achievement.unlocked, achievement.unlockedDate, i18n.language, timeZone);
  const locale = i18n.language === 'russian' ? 'ru' : 'en';

  useEffect(() => {
    if (selection && !achievement) {
      setPinned(null);
      setFocus(null);
      setHover(null);
      dialogOpen.current = false;
    }
  }, [selection, achievement]);

  useEffect(() => {
    if (!selection || !achievement) return;

    const close = (restoreFocus: boolean) => {
      if (restoreFocus) selection.anchor.focus();
      setPinned(null);
      setFocus(null);
      setHover(null);
    };
    const handleOutside = (event: PointerEvent) => {
      if (!pinned || dialogOpen.current || !(event.target instanceof Element)) return;
      const tile = event.target.closest('.achievement-mosaic__tile');
      if (card.current?.contains(event.target) || (tile && grid.current?.contains(tile))) return;
      close(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || dialogOpen.current) return;
      close(Boolean(pinned));
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [selection, achievement, pinned]);

  const handleDialogOpen = (open: boolean) => { dialogOpen.current = open; };

  return (
    <div className="AchCont" ref={grid}>
      {achievements.map((item, index) => {
        const key = achievementKey(item);
        const selected = pinned?.key === key;
        return (
          <button
            key={key}
            type="button"
            ref={index === achievements.length - 1 ? lastAchievementRef : undefined}
            className={newAchievements.includes(index) ? 'achievement-mosaic__tile achievement-hover new-achievement' : 'achievement-mosaic__tile achievement-hover'}
            data-achievement-row={key}
            data-rarity={getAchievementRarity(item.percent)}
            aria-label={showGame && item.game?.gamename ? item.game.gamename + ' · ' + item.displayName : item.displayName}
            aria-expanded={selected}
            aria-controls={selected && achievement ? id : undefined}
            aria-describedby={!pinned && selection?.key === key && achievement ? id : undefined}
            onPointerEnter={event => {
              if (event.pointerType !== 'touch') setHover({ key, anchor: event.currentTarget });
            }}
            onPointerLeave={() => setHover(current => current?.key === key ? null : current)}
            onFocus={event => {
              if (event.currentTarget.matches(':focus-visible')) setFocus({ key, anchor: event.currentTarget });
            }}
            onBlur={() => setFocus(current => current?.key === key ? null : current)}
            onClick={event => {
              setPinned(selected ? null : { key, anchor: event.currentTarget });
              setHover(null);
              setFocus(null);
            }}
            onKeyDown={event => {
              if (!selected || event.key !== 'Tab' || event.shiftKey) return;
              const action = card.current?.querySelector('button');
              if (!action) return;
              event.preventDefault();
              action.focus();
            }}
          >
            <AchievementImage
              icon={item.unlocked ? item.icon : item.grayIcon}
              displayName={item.displayName}
              description={item.description}
              percent={item.percent}
              unlockedDate={item.unlockedDate}
              unlocked={item.unlocked}
              gray={!item.unlocked}
              suppressDetails
            />
          </button>
        );
      })}
      {selection && achievement && (
        <Popper
          open
          anchorEl={selection.anchor}
          placement="bottom-start"
          modifiers={[
            { name: 'offset', options: { offset: [0, 8] } },
            { name: 'flip', options: { padding: 8 } },
            { name: 'preventOverflow', options: { padding: 8, altAxis: true } }
          ]}
          className="achievement-mosaic__popper"
          style={{ pointerEvents: pinned ? undefined : 'none' }}
        >
          <div
            key={selection.key}
            id={id}
            ref={card}
            className="achievement-mosaic__card"
            role={pinned ? 'region' : 'tooltip'}
            aria-labelledby={id + '-name'}
            onKeyDown={event => {
              if (event.key === 'Tab' && event.shiftKey && event.target === card.current?.querySelector('button')) {
                event.preventDefault();
                selection.anchor.focus();
              }
            }}
          >
            <strong id={id + '-name'}>{achievement.displayName}</strong>
            {showGame && achievement.game?.gamename && <small>{achievement.game.gamename}</small>}
            {achievement.description && <p>{achievement.description}</p>}
            <div className="achievement-mosaic__meta">
              <span className="achievement-percent" data-rarity={getAchievementRarity(achievement.percent)}>
                {t('profileAchievementRarity', { rarity: achievement.percent.toLocaleString(locale, { maximumFractionDigits: 2 }) + '%' })}
              </span>
              <span>{t(achievement.unlocked ? 'mosaicUnlocked' : 'mosaicLocked')}</span>
              {date ? <time dateTime={date.iso}>{date.label}</time> : achievement.unlocked && <span>{t('achievementDateUnknown')}</span>}
            </div>
            {pinned && (
              <div className="achievement-details__list-actions">
                <AchievementDetailsButton achievement={achievement} timeZone={timeZone} label={t('mosaicScreenshot')} onOpenChange={handleDialogOpen} />
                <GoalButton appid={achievement.appid} achievementName={achievement.name} pinLabel={t('mosaicPinGoal')} onOpenChange={handleDialogOpen} />
              </div>
            )}
          </div>
        </Popper>
      )}
    </div>
  );
};
