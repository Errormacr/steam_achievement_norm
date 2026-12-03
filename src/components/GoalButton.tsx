import React, { useEffect, useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { PushPinOutlined } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { ApiService } from '../services/api.services';

interface GoalDraft {
  note: string;
  guideUrl: string;
}

interface GoalButtonProps {
  appid: number;
  achievementName?: string;
  onChange?: () => void;
  edit?: boolean;
  pinLabel?: string;
  onOpenChange?: (open: boolean) => void;
}

const emptyDraft: GoalDraft = { note: '', guideUrl: '' };

export function GoalButton ({ appid, achievementName, onChange, edit, pinLabel, onOpenChange }: Readonly<GoalButtonProps>) {
  const { t } = useTranslation();
  const steamId = localStorage.getItem('steamId');
  const path = `user/${steamId}/goals/${appid}${achievementName ? `?${new URLSearchParams({ achievement: achievementName })}` : ''}`;
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<GoalDraft>();
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const changeOpen = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!open) return;
    let active = true;
    ApiService.get<GoalDraft | null>(path)
      .then(goal => {
        if (!active) return;
        setSaved(Boolean(goal));
        setDraft(goal ?? emptyDraft);
      })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [open, path]);

  const submit = async (remove: boolean) => {
    if (!draft || submitting) return;
    setSubmitting(true);
    setFailed(false);
    try {
      if (remove) await ApiService.delete(path);
      else await ApiService.put(path, draft);
      setSaved(!remove);
      changeOpen(false);
      onChange?.();
    } catch {
      setFailed(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (!steamId) return null;

  const label = edit || saved ? t('goalEdit') : pinLabel ?? t(achievementName ? 'goalPinAchievement' : 'goalPinGame');
  return (
    <>
      <Button className="achievement-goal-button" size="small" startIcon={<PushPinOutlined />} onClick={() => {
        setDraft(undefined);
        setFailed(false);
        changeOpen(true);
      }}>{label}</Button>
      {open && (
        <Dialog open onClose={() => { if (!submitting) changeOpen(false); }} fullWidth maxWidth="xs">
          <form onSubmit={event => { event.preventDefault(); void submit(false); }}>
            <DialogTitle>{label}</DialogTitle>
            <DialogContent>
              {failed && <p role="alert">{t('LoadFail')}</p>}
              {!draft && !failed && <p role="status">{t('loading')}</p>}
              {draft && (
                <>
                  <TextField label={t('goalNote')} multiline fullWidth margin="dense" value={draft.note}
                    slotProps={{ htmlInput: { maxLength: 1000 } }} disabled={submitting}
                    onChange={event => setDraft({ ...draft, note: event.target.value })} />
                  <TextField label={t('goalGuide')} type="url" fullWidth margin="dense" value={draft.guideUrl}
                    slotProps={{ htmlInput: { maxLength: 2048 } }} disabled={submitting}
                    onChange={event => setDraft({ ...draft, guideUrl: event.target.value })} />
                </>
              )}
            </DialogContent>
            <DialogActions>
              {saved && draft && <Button color="error" disabled={submitting} onClick={() => void submit(true)}>{t('goalRemove')}</Button>}
              <Button disabled={submitting} onClick={() => changeOpen(false)}>{t('goalCancel')}</Button>
              <Button type="submit" variant="contained" disabled={!draft || submitting}>{t('goalSave')}</Button>
            </DialogActions>
          </form>
        </Dialog>
      )}
    </>
  );
}
