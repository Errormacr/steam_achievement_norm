import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@mui/material';
import AppDialog from '../components/AppDialog';
import { SanImport } from './SanImport';
type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

const SettingsWin: React.FC<ModalProps> = ({ isOpen, onClose }) => {
  const { i18n, t } = useTranslation();
  const [showImport, setShowImport] = useState(false);
  const steamId = localStorage.getItem('steamId');
  const changeLanguage = (language: string) => {
    i18n.changeLanguage(language);
  };
  if (isOpen && showImport && steamId) {
    return <SanImport key={steamId} steamId={steamId} onClose={() => setShowImport(false)} />;
  }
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
      {steamId && <Button onClick={() => setShowImport(true)}>{t('sanImportTitle')}</Button>}
    </AppDialog>
  );
};

export default SettingsWin;
