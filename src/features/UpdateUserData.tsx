import React, { useState } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { IconButton } from '@mui/material';
import i18n from 'i18next';
import { GrUpdate } from 'react-icons/gr';
import UpdateProgress from './UpdateGameProgress';
import UpdateModal from './UpdateModal';
import { useUpdateSocket } from '../hooks/useUpdateSocket';

export default function UpdateUserData ({ rerender }: Readonly<{ rerender: () => void }>): React.JSX.Element {
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { isUpdating, startUpdate, progress } = useUpdateSocket(rerender);

  const handleUpdate = (type: string) => {
    startUpdate(type);
    setIsModalOpen(false);
  };

  return (
    <I18nextProvider i18n={i18n}>
      <IconButton
        className="header-icon-button"
        aria-label={t('updateUserDataHeading')}
        disabled={!localStorage.getItem('steamId')}
        onClick={() => setIsModalOpen(true)}
      >
        <GrUpdate aria-hidden="true" />
      </IconButton>
      <UpdateModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onUpdate={handleUpdate}
      />

      {isUpdating && (
        <div className={'modal'}>
          <UpdateProgress progress={progress} />
        </div>
      )}
    </I18nextProvider>
  );
}
