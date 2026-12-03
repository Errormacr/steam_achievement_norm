import React, { useEffect, useState } from 'react';
import { Alert, Autocomplete, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, TextField, Tooltip, createFilterOptions } from '@mui/material';
import HelpOutline from '@mui/icons-material/HelpOutline';
import { useTranslation } from 'react-i18next';
import { ApiService } from '../services/api.services';
import { inspectSanImage, matchSanScreenshot } from '../utils/sanImport';
import type { SanAchievement, SanGame } from '../utils/sanImport';
import { getSanAutoImport, setSanAutoImport } from './SanAutoImport';
import '../styles/scss/SanImport.scss';

type Scanner = NonNullable<Window['sanScreenshots']>;
type Candidate = Awaited<ReturnType<Scanner['scan']>>['candidates'][number];
const filterAchievements = createFilterOptions<SanAchievement>({
  stringify: achievement => [achievement.name, ...achievement.displayNames].join(' ')
});

type Preview = Awaited<ReturnType<typeof inspectSanImage>>;

export function SanImport ({ steamId, onClose }: { steamId: string; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const scanner = window.sanScreenshots;
  const [folder, setFolder] = useState<string | null>(null);
  const [autoFolder, setAutoFolder] = useState(() => getSanAutoImport(steamId)?.folder);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [catalog, setCatalog] = useState<SanGame[]>([]);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [preview, setPreview] = useState<{ id: string; value: Preview }>();
  const [game, setGame] = useState<SanGame | null>(null);
  const [achievement, setAchievement] = useState<SanAchievement | null>(null);
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [scanned, setScanned] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let current = true;
    void scanner?.getFolder().then(value => { if (current) setFolder(value); })
      .catch(() => { if (current) setError('sanImportScanError'); });
    return () => { current = false; };
  }, [scanner]);

  useEffect(() => {
    if (!scanner || !selected) return;
    let current = true;
    void scanner.read(selected.id).then(inspectSanImage).then(value => {
      if (current) setPreview({ id: selected.id, value });
    }).catch(() => { if (current) setPreviewError(true); });
    return () => { current = false; };
  }, [scanner, selected]);

  const reset = () => {
    setSelected(null);
    setPreview(undefined);
    setPreviewError(false);
    setScanned(false);
    setTruncated(false);
    setCandidates([]);
    setError('');
    setStatus('');
  };

  const chooseFolder = async () => {
    if (!scanner) return;
    setBusy(true);
    setError('');
    try {
      const path = await scanner.chooseFolder();
      if (path) {
        reset();
        setFolder(path);
        if (path !== folder) {
          setSanAutoImport(steamId, null);
          setAutoFolder(undefined);
        }
      }
    } catch {
      setError('sanImportScanError');
    } finally {
      setBusy(false);
    }
  };

  const scan = async () => {
    if (!scanner) return;
    reset();
    setBusy(true);
    try {
      const query = new URLSearchParams({ language: i18n.language });
      const [files, games] = await Promise.all([
        scanner.scan(),
        ApiService.get<SanGame[]>(`user/${encodeURIComponent(steamId)}/san-import-catalog?${query}`, undefined, false)
      ]);
      setCandidates(files.candidates);
      setTruncated(files.truncated);
      setCatalog(games);
      setHashes({});
      setScanned(true);
    } catch {
      setError('sanImportScanError');
    } finally {
      setBusy(false);
    }
  };

  const choose = (candidate: Candidate | null) => {
    setPreview(undefined);
    setPreviewError(false);
    setStatus('');
    setError('');
    setSelected(candidate);
    const match = candidate && matchSanScreenshot(catalog, candidate.gameName, candidate.fileName);
    setGame(match?.game ?? null);
    setAchievement(match?.achievement ?? null);
  };

  const ready = selected && preview?.id === selected.id ? preview.value : null;
  const achievementKey = game && achievement ? `${game.appid}/${achievement.name}` : '';
  const attachmentHash = hashes[achievementKey] ?? achievement?.screenshotHash;
  const alreadyImported = ready && attachmentHash === ready.hash;

  const submit = async () => {
    if (!ready || !game || !achievement || alreadyImported) return;
    setBusy(true);
    setError('');
    try {
      const query = new URLSearchParams({ name: achievement.name });
      await ApiService.put(`user/${encodeURIComponent(steamId)}/game/${game.appid}/achievement-screenshot?${query}`, {
        image: ready.image,
        expectedHash: attachmentHash ?? null
      });
      setHashes(previous => ({ ...previous, [achievementKey]: ready.hash }));
      setStatus(attachmentHash ? 'sanImportReplaced' : 'sanImportSaved');
    } catch {
      setError('screenshotSaveError');
    } finally {
      setBusy(false);
    }
  };

  const achievementLabel = (value: SanAchievement) => value.localizedDisplayName || value.displayNames[0] || value.name;

  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm" className="san-import" aria-labelledby="san-import-title">
      <DialogTitle id="san-import-title">{t('sanImportTitle')}</DialogTitle>
      <DialogContent>
        <p>{folder || t('sanImportChooseHint')}</p>
        <div className="san-import__actions">
          <Button onClick={() => void chooseFolder()} disabled={!scanner || busy}>{t('sanImportChooseFolder')}</Button>
          <Tooltip title={t('sanImportFolderHelp')} describeChild arrow>
            <IconButton size="small" aria-label={t('sanImportFolderHelpLabel')}>
              <HelpOutline fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button variant="outlined" onClick={() => void scan()} disabled={!folder || busy}>{t('sanImportScan')}</Button>
        </div>
        {!scanner && <Alert severity="info">{t('sanImportDesktopOnly')}</Alert>}
        {scanner && (
          <>
            <FormControlLabel
              control={<Checkbox checked={!!folder && autoFolder === folder} disabled={!folder || busy}
                onChange={(_, enabled) => {
                  setSanAutoImport(steamId, enabled ? folder : null);
                  setAutoFolder(enabled ? folder ?? undefined : undefined);
                }} />}
              label={t('sanAutoImport')}
            />
            <p>{t('sanAutoImportHelp')}</p>
          </>
        )}
        {busy && <p role="status">{t('loading')}</p>}
        {error && <Alert severity="error">{t(error)}</Alert>}
        {truncated && <Alert severity="info">{t('sanImportTruncated')}</Alert>}
        {scanned && candidates.length === 0 && <p role="status">{t('sanImportEmpty')}</p>}
        {candidates.length > 0 && (
          <Autocomplete
            size="small" options={candidates} value={selected} disabled={busy}
            getOptionKey={candidate => candidate.id}
            getOptionLabel={candidate => `${candidate.gameName} / ${candidate.fileName}`}
            onChange={(_, candidate) => choose(candidate)}
            renderInput={params => <TextField {...params} label={t('sanImportCandidate')} />}
          />
        )}
        {selected && (
          <>
            {ready && <img className="san-import__preview" src={ready.image} alt={selected.fileName} />}
            {!ready && (previewError ? <Alert severity="error">{t('screenshotInvalid')}</Alert> : <p role="status">{t('loading')}</p>)}
            <Autocomplete
              size="small" options={catalog} value={game} disabled={busy} getOptionKey={value => value.appid}
              getOptionLabel={value => value.gamename}
              onChange={(_, value) => { setGame(value); setAchievement(null); setStatus(''); }}
              renderInput={params => <TextField {...params} label={t('Games')} />}
            />
            <Autocomplete
              size="small" options={game?.achievements ?? []} value={achievement} disabled={!game || busy}
              getOptionKey={value => value.name} getOptionLabel={achievementLabel} filterOptions={filterAchievements}
              onChange={(_, value) => { setAchievement(value); setStatus(''); }}
              renderInput={params => <TextField {...params} label={t('Ach')} />}
            />
            {status ? <Alert severity="success">{t(status)}</Alert>
              : alreadyImported ? <Alert severity="info">{t('sanImportDuplicate')}</Alert>
                : attachmentHash && <Alert severity="warning">{t('sanImportHasAttachment')}</Alert>}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={onClose}>{t('Close')}</Button>
        <Button variant="contained" disabled={!ready || !achievement || !game || !!alreadyImported || busy} onClick={() => void submit()}>
          {t(attachmentHash && !alreadyImported ? 'sanImportReplace' : 'sanImportConfirm')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
