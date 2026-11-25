import React, { useState } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { Button, IconButton } from '@mui/material';
import i18n from 'i18next';
import { GrUpdate } from 'react-icons/gr';
import UpdateProgress from './UpdateGameProgress';
import UpdateModal from './UpdateModal';
import { useUpdateSocket } from '../hooks/useUpdateSocket';
import type { ShowAchievementRewards } from '../types';

export default function UpdateUserData ({ rerender, triggerLabel, showRewards, rewardsVisible }: Readonly<{
  rerender: () => void;
  triggerLabel?: string;
  showRewards: ShowAchievementRewards;
  rewardsVisible: boolean;
}>): React.JSX.Element {
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [progressDismissed, setProgressDismissed] = useState(false);
  const { isUpdating, startUpdate, progress, initialImportPhase, dismissInitialImportResult } = useUpdateSocket(rerender, showRewards);

  const handleUpdate = (type: string) => {
    startUpdate(type);
    setProgressDismissed(false);
    setIsModalOpen(false);
  };
  const openUpdate = () => {
    if (isUpdating || (initialImportPhase && initialImportPhase !== 'completed')) {
      setProgressDismissed(false);
    } else {
      dismissInitialImportResult();
      setIsModalOpen(true);
    }
  };
  const closeProgress = () => {
    setProgressDismissed(true);
    if (initialImportPhase === 'completed') dismissInitialImportResult();
  };
  const disabled = !localStorage.getItem('steamId');
  const label = t('updateUserDataHeading');

  return (
    <I18nextProvider i18n={i18n}>
      {triggerLabel ? (
        <Button
          className="header-update-button"
          variant="outlined"
          startIcon={<GrUpdate aria-hidden="true" />}
          aria-label={label}
          aria-haspopup="dialog"
          disabled={disabled}
          onClick={openUpdate}
        >
          {triggerLabel}
        </Button>
      ) : (
        <IconButton
          className="header-icon-button"
          aria-label={label}
          aria-haspopup="dialog"
          disabled={disabled}
          onClick={openUpdate}
        >
          <GrUpdate aria-hidden="true" />
        </IconButton>
      )}
      <UpdateModal
        isOpen={isModalOpen && !rewardsVisible}
        onClose={() => setIsModalOpen(false)}
        onUpdate={handleUpdate}
      />

      <UpdateProgress
        open={Boolean(isUpdating || initialImportPhase) && !progressDismissed && !rewardsVisible}
        onClose={closeProgress}
        initialImportPhase={initialImportPhase}
        onRetry={() => void startUpdate('all-force')}
        progress={progress}
      />
    </I18nextProvider>
  );
}
