import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@mui/material';
import AppDialog from '../components/AppDialog';
import GameButton from '../components/GameButton';
import { toast } from 'react-toastify';
import { ApiService } from '../services/api.services';
import { logger } from '../utils/logger';

import { ApiResponse } from '../types';

export default function ChangeKey ({ triggerLabel }: Readonly<{ triggerLabel?: string }> = {}): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const { t } = useTranslation();
  const token = apiKey.trim();
  const invalidLength = token.length > 0 && token.length !== 32;

  const closeModal = () => {
    setIsOpen(false);
    setApiKey('');
    setSaveError(false);
  };

  const changeApiKey = async () => {
    if (!token || invalidLength || isSaving) return;

    setIsSaving(true);
    setSaveError(false);
    try {
      await ApiService.post<ApiResponse>('steam-api/api-token', { token });
      toast.success(t('changeKeySuccess'));
      closeModal();
    } catch (error) {
      logger.error('Error changing API key', error);
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <GameButton id="" onClick={() => setIsOpen(true)} text={triggerLabel ?? t('changeKey')} />
      <AppDialog
        open={isOpen}
        onClose={closeModal}
        title={t('chKeyHeading')}
        busy={isSaving}
        actions={
          <Button variant="contained" disabled={!token || invalidLength || isSaving} onClick={() => void changeApiKey()}>
            {t('ChangeKey')}
          </Button>
        }
      >
        <label className="app-dialog__field">
          Steam Web API Key
          <input
            autoFocus
            type="password"
            autoComplete="off"
            value={apiKey}
            readOnly={isSaving}
            aria-invalid={invalidLength || saveError}
            onChange={(event) => {
              setApiKey(event.target.value);
              setSaveError(false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void changeApiKey();
            }}
          />
        </label>
        {invalidLength && <p className="app-dialog__feedback" role="alert">{t('ApiKeylengthMismatch')}</p>}
        {saveError && <p className="app-dialog__feedback" role="alert">{t('changeKeyError')}</p>}
        {isSaving && <p className="app-dialog__feedback" role="status">{t('loading')}</p>}
      </AppDialog>
    </>
  );
}
