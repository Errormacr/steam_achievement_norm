import React from 'react';
import { Button, LinearProgress } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AppDialog from '../components/AppDialog';

interface UpdateProgressProps {
  open: boolean;
  onClose: () => void;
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

const UpdateProgress: React.FC<UpdateProgressProps> = ({ open, onClose, progress }) => {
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

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title={t('updateProgressTitle')}
      actions={<Button onClick={onClose}>{t('Close')}</Button>}
    >
      <p className="app-dialog__feedback" role="status">{message}</p>
      {gameCount !== 0 && !(!isConnected && isError) && (
        <LinearProgress
          className="app-dialog__progress"
          variant={gameCount === null ? 'indeterminate' : 'determinate'}
          value={Math.min(100, Math.max(0, progressPercent))}
          aria-label={t('updateProgressTitle')}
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
