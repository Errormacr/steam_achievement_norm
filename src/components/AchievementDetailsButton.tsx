import React, { useEffect, useId, useRef, useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AchievementImage from './AchievementImage';
import { ApiService } from '../services/api.services';
import type { AchievmentsFromView } from '../types';
import { getAchievementDate } from '../utils/achievementDate';
import { validateScreenshot } from '../utils/screenshotImage';
import '../styles/scss/AchievementDetails.scss';

interface Screenshot {
  image: string | null;
  canUseAsCover: boolean;
  isCover: boolean;
}

async function readScreenshot(file: File) {
  const { image } = await validateScreenshot(file);
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(image);
  });
}

export function AchievementDetailsButton ({ achievement, timeZone, label, onOpenChange }: {
  achievement: AchievmentsFromView;
  timeZone?: string;
  label?: string;
  onOpenChange?: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const changeOpen = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };
  return (
    <>
      <Button size="small" onClick={() => changeOpen(true)}>{label ?? t('achievementDetails')}</Button>
      {open && <AchievementDetails achievement={achievement} timeZone={timeZone} onClose={() => changeOpen(false)} />}
    </>
  );
}

function AchievementDetails ({ achievement, timeZone, onClose }: {
  achievement: AchievmentsFromView;
  timeZone?: string;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [screenshot, setScreenshot] = useState<Screenshot>();
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const endpoint = `user/${encodeURIComponent(achievement.steamID)}/game/${achievement.appid}/achievement-screenshot?${new URLSearchParams({ name: achievement.name })}`;
  const date = getAchievementDate(achievement.unlocked, achievement.unlockedDate, i18n.language, timeZone);
  const percent = achievement.percent.toLocaleString(i18n.language === 'russian' ? 'ru' : 'en', { maximumFractionDigits: 2 });

  useEffect(() => {
    const controller = new AbortController();
    ApiService.get<Screenshot>(endpoint, controller.signal, false)
      .then(value => { if (!controller.signal.aborted) setScreenshot(value); })
      .catch(() => { if (!controller.signal.aborted) setError('connectionError'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [endpoint, attempt]);

  const changeScreenshot = async (file?: File) => {
    if (!screenshot || working) return;
    setError('');
    setWorking(true);
    try {
      if (file) {
        let image: string;
        try {
          image = await readScreenshot(file);
        } catch {
          setError('screenshotInvalid');
          return;
        }
        setScreenshot(await ApiService.put<Screenshot>(endpoint, { image }));
      } else {
        setScreenshot(await ApiService.delete<Screenshot>(endpoint));
      }
    } catch {
      setError('screenshotSaveError');
    } finally {
      setWorking(false);
    }
  };

  const changeCover = async () => {
    if (!screenshot || working) return;
    setWorking(true);
    setError('');
    try {
      const [path, query] = endpoint.split('?');
      setScreenshot(await ApiService.put<Screenshot>(`${path}/cover?${query}`, { selected: !screenshot.isCover }));
    } catch {
      setError('screenshotCoverError');
    } finally {
      setWorking(false);
    }
  };

  return (
    <Dialog open className="achievement-details" onClose={() => { if (!working) onClose(); }} aria-labelledby={titleId} fullWidth maxWidth="md">
      <DialogTitle id={titleId}>{achievement.displayName}</DialogTitle>
      <DialogContent>
        <div className="achievement-details__summary">
          <AchievementImage
            icon={achievement.unlocked ? achievement.icon : achievement.grayIcon}
            displayName={achievement.displayName}
            description={achievement.description}
            percent={achievement.percent}
            unlockedDate={achievement.unlockedDate}
            unlocked={achievement.unlocked}
            gray={!achievement.unlocked}
            timeZone={timeZone}
          />
          <div>
            {achievement.game?.gamename && <strong>{achievement.game.gamename}</strong>}
            {achievement.description && <p>{achievement.description}</p>}
            <p>{t('PercentPlayer')} · {percent}%</p>
            {date ? <time dateTime={date.iso} title={date.detail}>{date.label}</time>
              : achievement.unlocked && <span>{t('achievementDateUnknown')}</span>}
          </div>
        </div>
        <h3>{t('achievementScreenshot')}</h3>
        {loading && <p role="status">{t('loading')}</p>}
        {error && <Alert severity="error">{t(error)}</Alert>}
        {!loading && !screenshot && (
          <Button onClick={() => { setLoading(true); setError(''); setAttempt(value => value + 1); }}>{t('milestoneRetry')}</Button>
        )}
        {screenshot && (
          <>
            <div className="achievement-details__actions">
              <Button variant="contained" disabled={working} onClick={() => fileInput.current?.click()}>
                {t(screenshot.image ? 'screenshotReplace' : 'screenshotChoose')}
              </Button>
              <input ref={fileInput} type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" hidden disabled={working} onChange={event => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) void changeScreenshot(file);
              }} />
              {screenshot.image && <Button disabled={working} onClick={() => void changeScreenshot()}>{t('screenshotRemove')}</Button>}
              {screenshot.image && (screenshot.canUseAsCover || screenshot.isCover) && (
                <Button disabled={working} aria-pressed={screenshot.isCover} onClick={() => void changeCover()}>
                  {t(screenshot.isCover ? 'screenshotResetCover' : 'screenshotUseAsCover')}
                </Button>
              )}
              {working && <span role="status">{t('loading')}</span>}
            </div>
            {screenshot.image && <img className="achievement-details__screenshot" src={screenshot.image} alt={t('achievementScreenshot')} />}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button disabled={working} onClick={onClose}>{t('Close')}</Button>
      </DialogActions>
    </Dialog>
  );
}
