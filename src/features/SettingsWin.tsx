import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@mui/material';
import AppDialog from '../components/AppDialog';
type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

const SettingsWin: React.FC<ModalProps> = ({ isOpen, onClose }) => {
  const { i18n, t } = useTranslation();
  const changeLanguage = (language: string) => {
    i18n.changeLanguage(language);
  };
  return (
    <AppDialog
      open={isOpen}
      onClose={onClose}
      title={t('Settings')}
      actions={<Button variant="contained" onClick={onClose}>{t('Done')}</Button>}
    >
      <label className="app-dialog__field">
        {t('Language')}
        <select
          autoFocus
          value={i18n.language}
          onChange={(event) => changeLanguage(event.target.value)}
        >
          <option value="english">{t('English')}</option>
          <option value="russian">{t('Russian')}</option>
        </select>
      </label>
    </AppDialog>
  );
};

export default SettingsWin;
