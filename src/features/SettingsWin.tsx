import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import '../styles/scss/Settings.scss';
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
    <Dialog open={isOpen} onClose={onClose} aria-labelledby="settings-dialog-title">
      <DialogTitle id="settings-dialog-title">{t('Settings')}</DialogTitle>
      <DialogContent>
        <label htmlFor="settings-language">{t('Language')}</label>
        <select
          id="settings-language"
          className="settings-language"
          value={i18n.language}
          onChange={(event) => changeLanguage(event.target.value)}
        >
          <option value="english">{t('English')}</option>
          <option value="russian">{t('Russian')}</option>
        </select>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} autoFocus>
          OK
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SettingsWin;
