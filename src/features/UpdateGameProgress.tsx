import React from 'react';
import { Button, LinearProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AppDialog from '../components/AppDialog';
import type { InitialImportPhase } from '../types';

interface UpdateProgressProps {
  open: boolean;
  onClose: () => void;
  initialImportPhase?: InitialImportPhase;
  onRetry: () => void;
  progress: {
    gameCount: number | null;
    finishedGameCount: number;
    updatedGames: string[];
    updateErrors: string[];
    isError: boolean;
    isConnected: boolean;
    progressPercent: number;
  };
}

const UpdateProgress: React.FC<UpdateProgressProps> = ({ open, onClose, progress, initialImportPhase, onRetry }) => {
  const { t } = useTranslation();
  const { gameCount, finishedGameCount, updatedGames, updateErrors, isError, isConnected, progressPercent } = progress;

  let message = t('loading');
  if (!isConnected) {
    message = t(isError ? 'connectionError' : 'connecting');
  } else if (gameCount === 0) {
    message = t('noGames');
  } else if (gameCount !== null) {
    message = [t('finishedUpdate'), finishedGameCount, t('ofUpdated'), gameCount].join(' ');
  }
  const completed = initialImportPhase === 'completed';
  const failed = initialImportPhase === 'failed';
  if (completed) message = t('initialImportCompleted', { count: gameCount ?? 0 });
  if (failed) message = t('initialImportFailed');
  const title = t(initialImportPhase ? 'initialImportTitle' : 'updateProgressTitle');

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={title}
      actions={(
        <>
          <Button onClick={onClose}>{t('Close')}</Button>
          {failed && <Button variant="contained" onClick={onRetry}>{t('GamesRetry')}</Button>}
        </>
      )}
    >
      <p className="app-dialog__feedback" role={failed ? 'alert' : 'status'}>{message}</p>
      {failed && gameCount !== null && gameCount > 0 && (
        <p className="app-dialog__feedback">{[t('finishedUpdate'), finishedGameCount, t('ofUpdated'), gameCount].join(' ')}</p>
      )}
      {!failed && !completed && gameCount !== 0 && !(!isConnected && isError) && (
        <LinearProgress
          className="app-dialog__progress"
          variant={gameCount === null ? 'indeterminate' : 'determinate'}
          value={Math.min(100, Math.max(0, progressPercent))}
          aria-label={title}
        />
      )}
      {updatedGames.length > 0 && (
        <ul className="app-dialog__progress-list">
          {updatedGames.map((game, index) => <li key={game + index}>{game}</li>)}
        </ul>
      )}
      {updateErrors.length > 0 && (
        <ul className="app-dialog__feedback app-dialog__progress-list" role="alert">
          {updateErrors.map((error, index) => <li key={error + index}>{error}</li>)}
        </ul>
      )}
    </AppDialog>
  );
};

export default UpdateProgress;
