import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@mui/material';
import { FaGear } from 'react-icons/fa6';

import SettingsWin from '../features/SettingsWin';

export default function Settings () {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const openModal = () => {
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
  };

  return (
    <>
      <IconButton className="header-icon-button" aria-label={t('Settings')} aria-haspopup="dialog" onClick={openModal}>
        <FaGear aria-hidden="true" />
      </IconButton>
      <SettingsWin isOpen={isOpen} onClose={closeModal} />
    </>
  );
}
