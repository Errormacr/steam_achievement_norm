import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@mui/material';
import { toast } from 'react-toastify';
import AppDialog from '../components/AppDialog';
import GameButton from '../components/GameButton';
import { ApiService } from '../services/api.services';
import { Percent } from '../types';
import { useGameSearch } from '../hooks/useGameSearch';
import { GameCapsuleImage } from '../components/GameCapsuleImage';

export default function AddGame (): React.JSX.Element {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [appid, setAppid] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const gameId = appid.trim();
  const isValidAppId = /^\d+$/.test(gameId) && Number(gameId) > 0;
  const { gamename, loading, notFound } = useGameSearch(isOpen && isValidAppId ? gameId : '');
  const steamId = localStorage.getItem('steamId');
  const canAdd = Boolean(steamId && gamename && !isSaving);

  const closeModal = () => {
    setIsOpen(false);
    setAppid('');
    setSaveError(false);
  };

  const addGame = async () => {
    if (!canAdd) return;

    setIsSaving(true);
    setSaveError(false);
    try {
      const res = await ApiService.put<Percent>(
        `user/${steamId}/game/${gameId}/add-not-shown?lang=${i18n.language}`,
        {}
      );
      toast.success(`+${res.change.toFixed(2)}% ${t('averageUp')}`);
      closeModal();
    } catch {
      setSaveError(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <GameButton
        additionalClass="add-game-button"
        onClick={() => setIsOpen(true)}
        id="add-game-button"
        text={t('AddGame')}
      />
      <AppDialog
        open={isOpen}
        onClose={closeModal}
        title={t('addGameHeading')}
        busy={isSaving}
        actions={
          <Button variant="contained" disabled={!canAdd} onClick={() => void addGame()}>
            {t('AddGame')}
          </Button>
        }
      >
        <label className="app-dialog__field">
          Steam App ID
          <input
            autoFocus
            value={appid}
            inputMode="numeric"
            readOnly={isSaving}
            aria-invalid={Boolean(gameId && (!isValidAppId || notFound))}
            onChange={(event) => {
              setAppid(event.target.value);
              setSaveError(false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void addGame();
            }}
          />
        </label>
        {!steamId && <p className="app-dialog__feedback" role="alert">{t('GamesAccountRequired')}</p>}
        {gameId && !isValidAppId && <p className="app-dialog__feedback" role="alert">{t('AppIdInvalid')}</p>}
        {notFound && <p className="app-dialog__feedback" role="alert">{t('appIdNoMatch')}</p>}
        {saveError && <p className="app-dialog__feedback" role="alert">{t('LoadFail')}</p>}
        {(loading || isSaving) && <p className="app-dialog__feedback" role="status">{t('loading')}</p>}
        {gamename && (
          <div className="app-dialog__preview">
            <GameCapsuleImage appid={gameId} alt="" size={44} />
            <span>{gamename}</span>
          </div>
        )}
      </AppDialog>
    </>
  );
};
