import React, { useEffect, useState } from 'react';
import { Autocomplete, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, createFilterOptions } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AchievementImage from '../components/AchievementImage';
import { ApiError, ApiService } from '../services/api.services';

interface AchievementMilestone {
  name: string;
  displayName: string;
  unlocked: boolean;
  date: string | null;
}

interface Milestones {
  choices: StoryChoice[];
  first: AchievementMilestone | null;
  firstDateIncomplete: boolean;
  story: AchievementMilestone | null;
  completion: { date: string | null; observedAt: string; achievementCount: number } | null;
}

interface StoryChoice extends AchievementMilestone {
  description: string;
  icon: string | null;
  percent: number;
}

const filterStoryChoices = createFilterOptions<StoryChoice>({
  stringify: choice => `${choice.displayName} ${choice.description ?? ''}`
});

export function GameMilestones ({ steamId, appid, language, revision }: {
  steamId: string;
  appid: number;
  language: string;
  revision: number;
}) {
  const { t } = useTranslation();
  const [result, setResult] = useState<Milestones | null>(null);
  const [requestError, setRequestError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [open, setOpen] = useState(false);
  const choices = result?.choices;
  const [choiceError, setChoiceError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const endpoint = `game/${steamId}/${appid}/milestones`;
  const query = new URLSearchParams({ lang: language }).toString();

  useEffect(() => {
    const controller = new AbortController();
    setRequestError(false);
    ApiService.get<Milestones>(`${endpoint}?${query}`, controller.signal, false)
      .then(data => { if (!controller.signal.aborted) setResult(data); })
      .catch(() => {
        if (controller.signal.aborted) return;
        setResult(null);
        setRequestError(true);
      });
    return () => controller.abort();
  }, [endpoint, query, refresh, revision]);

  const showChooser = () => {
    setChoiceError(null);
    setSelectedName(result?.story?.name ?? null);
    setOpen(true);
  };

  const save = async () => {
    setSaving(true);
    setChoiceError(null);
    try {
      await ApiService.put(`${endpoint}/story`, { achievementName: selectedName }, { quiet: true });
      setOpen(false);
      setRefresh(value => value + 1);
    } catch (error) {
      setChoiceError(error instanceof ApiError ? error.message : t('connectionError'));
    } finally {
      setSaving(false);
    }
  };

  const formatter = new Intl.DateTimeFormat(language === 'russian' ? 'ru' : 'en', { dateStyle: 'medium', timeZone: 'UTC' });
  const dateLabel = (date: string | null) => date ? formatter.format(new Date(date)) : t('milestoneUnknownDate');
  const entries = result && [
    {
      title: t(result.firstDateIncomplete ? 'milestoneFirstKnown' : 'milestoneFirst'),
      name: result.first?.displayName,
      detail: result.first ? dateLabel(result.first.date) : t(result.firstDateIncomplete ? 'milestoneUnknownDate' : 'milestonePending'),
    },
    {
      title: t('milestoneStory'),
      name: result.story?.displayName,
      detail: result.story ? result.story.unlocked ? dateLabel(result.story.date) : t('milestonePending') : t('milestoneNotSelected'),
    },
    {
      title: t('milestoneCompletion'),
      detail: result.completion ? dateLabel(result.completion.date) : t('milestonePending'),
    },
  ];
  const firstDate = result?.first?.date;
  const completedDate = result?.completion?.date;
  const days = firstDate && completedDate && !result.firstDateIncomplete
    ? (Date.parse(completedDate.slice(0, 10)) - Date.parse(firstDate.slice(0, 10))) / 86400000
    : null;

  return (
    <section className="game-milestones" aria-label={t('gameMilestones')}>
      <div className="game-milestones__header">
        <h2>{t('gameMilestones')}</h2>
        {result && <Button onClick={showChooser}>{t('milestoneChooseStory')}</Button>}
      </div>
      {requestError && <p role="alert">{t('connectionError')} <Button onClick={() => setRefresh(value => value + 1)}>{t('milestoneRetry')}</Button></p>}
      {!requestError && !entries && <p role="status">{t('loading')}</p>}
      {entries && (
        <ol className="game-milestones__timeline">
          {entries.map(entry => (
            <li key={entry.title}>
              <h3>{entry.title}</h3>
              {entry.name && <strong>{entry.name}</strong>}
              <div>{entry.detail}</div>
            </li>
          ))}
        </ol>
      )}
      {days !== null && days >= 0 && <p>{t('milestoneElapsed', { count: days })}</p>}
      <Dialog open={open} onClose={() => { if (!saving) setOpen(false); }} fullWidth maxWidth="sm">
        <DialogTitle>{t('milestoneChooseStory')}</DialogTitle>
        <DialogContent>
          {choiceError && <p role="alert">{choiceError}</p>}
          {choices && (
            <Autocomplete
              fullWidth openOnFocus disabled={saving} options={choices}
              value={choices.find(choice => choice.name === selectedName) ?? null}
              onChange={(_, choice) => setSelectedName(choice?.name ?? null)}
              getOptionKey={choice => choice.name}
              getOptionLabel={choice => choice.displayName || choice.name}
              isOptionEqualToValue={(choice, value) => choice.name === value.name}
              filterOptions={filterStoryChoices}
              renderInput={params => <TextField {...params} margin="dense" label={t('milestoneStory')}
                placeholder={t('milestoneNotSelected')} />}
              renderOption={({ key, ...props }, choice) => (
                <li key={key} {...props} className={`${props.className} game-milestones__choice`}>
                  <AchievementImage icon={choice.icon ?? null} displayName={choice.displayName}
                    description={choice.description ?? ''} percent={choice.percent ?? 0}
                    unlockedDate={choice.date ?? null} unlocked={choice.unlocked} gray={!choice.unlocked} />
                  <span><strong>{choice.displayName || choice.name}</strong>
                    {choice.description && <small>{choice.description}</small>}
                  </span>
                </li>
              )}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button disabled={saving} onClick={() => setOpen(false)}>{t('cancel')}</Button>
          <Button disabled={saving || !choices} onClick={save}>{t('goalSave')}</Button>
        </DialogActions>
      </Dialog>
    </section>
  );
}
