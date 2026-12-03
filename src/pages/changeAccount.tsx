import React, { useEffect, useRef, useState } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import i18n from 'i18next';
import { Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';

import AppDialog from '../components/AppDialog';
import GameButton from '../components/GameButton';
import { useDebounce } from '../hooks/useDebounce';
import { ApiService } from '../services/api.services';
import { User, ApiResponse } from '../types';
import { logger } from '../utils/logger';
import { clearPendingInitialImport, markInitialImportPending } from '../utils/initialAccountImport';
import { clearLatestReward } from '../utils/latestAchievementReward';
import {
  clearActiveSteamAccount,
  getSteamIdValidationErrorKey,
  isSteamIdLookupValue
} from './changeAccount.helpers';
import UserAvatar from '../components/UserAvatar';

type AccountPreview = Pick<User, 'steamID' | 'nickname' | 'avatarMedium'>;

export default function ChangeAccount ({ updatePage, triggerLabel }: Readonly<{
  updatePage: () => void;
  triggerLabel?: string;
}>): React.JSX.Element {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [addingAcc, setAddingAcc] = useState(false);
  const [steamId, setSteamId] = useState('');
  const [writingSteamId, setWritingSteamId] = useState('');
  const [steamIdError, setSteamIdError] = useState('');
  const [accountsError, setAccountsError] = useState('');
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState<string | null>(null);
  const [accFound, setAccFound] = useState(false);
  const [newAccName, setNewAccName] = useState('');
  const [newAccAva, setNewAccAva] = useState('');
  const [accounts, setAccounts] = useState<User[]>([]);
  const debouncedSteamId = useDebounce(steamId, 500);
  const lookupRequestIdRef = useRef(0);

  const resetFoundAccount = () => {
    setAccFound(false);
    setNewAccName('');
    setNewAccAva('');
  };

  const resetAddAccount = () => {
    setAddingAcc(false);
    setSteamId('');
    setWritingSteamId('');
    setSteamIdError('');
    resetFoundAccount();
  };

  const closeModal = () => {
    setIsOpen(false);
    resetAddAccount();
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;
    const getExistingUser = async () => {
      setLoadingAccounts(true);
      setAccountsError('');
      try {
        const users = await ApiService.get<User[]>('user');
        if (!cancelled) setAccounts(users);
      } catch (error) {
        if (!cancelled) setAccountsError('accountLoadError');
        logger.error('Error fetching existing users', error);
      } finally {
        if (!cancelled) setLoadingAccounts(false);
      }
    };

    void getExistingUser();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!addingAcc || !isSteamIdLookupValue(debouncedSteamId) || debouncedSteamId !== steamId) {
      setLoadingLookup(false);
      return;
    }

    let isCancelled = false;
    const requestId = lookupRequestIdRef.current + 1;
    lookupRequestIdRef.current = requestId;

    const lookupAccount = async () => {
      setLoadingLookup(true);
      try {
        const user = await ApiService.get<AccountPreview>(`user/${debouncedSteamId}/preview`);

        if (isCancelled || requestId !== lookupRequestIdRef.current) {
          return;
        }

        setNewAccName(user.nickname);
        setNewAccAva(user.avatarMedium);
        setAccFound(true);
        setSteamIdError('');
      } catch (error) {
        if (isCancelled || requestId !== lookupRequestIdRef.current) {
          return;
        }

        resetFoundAccount();
        setSteamIdError(t('AccNotFound'));
        logger.error('Error fetching user data', error);
      } finally {
        if (!isCancelled && requestId === lookupRequestIdRef.current) setLoadingLookup(false);
      }
    };

    void lookupAccount();

    return () => {
      isCancelled = true;
    };
  }, [addingAcc, debouncedSteamId, steamId, t]);

  const deleteUser = async (userId: string) => {
    setDeletingAccount(userId);
    setAccountsError('');
    try {
      await ApiService.delete<ApiResponse>(`user/${userId}`);
      clearLatestReward(userId);
      clearPendingInitialImport(userId);
      ApiService.invalidateAccount(userId);
      setAccounts((prev) => prev.filter((acc) => acc.steamID !== userId));
      if (clearActiveSteamAccount(userId)) {
        closeModal();
        navigate('/', { replace: true });
        updatePage();
      }
    } catch (error) {
      setAccountsError('accountDeleteError');
      logger.error('Error deleting user', error);
    } finally {
      setDeletingAccount(null);
    }
  };

  const handleSteamIdChange = (event: { target: { value: string } }) => {
    const value = event.target.value;
    const validationErrorKey = getSteamIdValidationErrorKey(value);

    setWritingSteamId(value);
    resetFoundAccount();

    if (validationErrorKey) {
      setSteamId('');
      setSteamIdError(t(validationErrorKey));
      return;
    }

    setSteamId(value);
    setSteamIdError('');
  };

  const activeAccount = localStorage.getItem('steamId');
  const canAddAccount = accFound && !loadingLookup && debouncedSteamId === steamId;

  const selectAccount = (id: string) => {
    localStorage.setItem('steamId', id);
    closeModal();
    updatePage();
  };

  const addAccount = async () => {
    if (!canAddAccount || savingAccount) return;

    setSavingAccount(true);
    setSteamIdError('');
    try {
      const account = await ApiService.post<User>('user', { steamId });
      if (!accounts.some(existing => existing.steamID === account.steamID)) {
        markInitialImportPending(account.steamID);
      }
      selectAccount(account.steamID);
    } catch (error) {
      setSteamIdError(t('accountAddError'));
      logger.error('Error adding user', error);
    } finally {
      setSavingAccount(false);
    }
  };

  return (
    <I18nextProvider i18n={i18n}>
      <GameButton id="" onClick={() => setIsOpen(true)} text={triggerLabel ?? t('changeAcc')} />
      <AppDialog
        open={isOpen}
        onClose={closeModal}
        busy={savingAccount}
        title={t(addingAcc ? 'addAcc' : 'chAccHeading')}
        actions={addingAcc && (
          <>
            <Button disabled={savingAccount} onClick={resetAddAccount}>{t('Back')}</Button>
            <Button
              variant="contained"
              disabled={!canAddAccount || savingAccount}
              onClick={() => void addAccount()}
            >
              {t('addAcc')}
            </Button>
          </>
        )}
      >
        {addingAcc ? (
          <>
            <label className="app-dialog__field">
              SteamID
              <input
                autoFocus
                type="text"
                value={writingSteamId}
                disabled={savingAccount}
                onChange={handleSteamIdChange}
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={Boolean(steamIdError)}
              />
            </label>
            {steamIdError && <p className="app-dialog__feedback" role="alert">{steamIdError}</p>}
            {(loadingLookup || savingAccount) && <p className="app-dialog__feedback" role="status">{t('loading')}</p>}
            {canAddAccount && (
              <div className="app-dialog__preview">
                <UserAvatar alt="" src={newAccAva} />
                <span>{newAccName}</span>
              </div>
            )}
          </>
        ) : (
          <>
            {loadingAccounts && <p className="app-dialog__feedback" role="status">{t('loading')}</p>}
            {accountsError && <p className="app-dialog__feedback" role="alert">{t(accountsError)}</p>}
            {accounts.length > 0 && (
              <ul className="app-dialog__accounts">
              {[...accounts]
                .sort((a, b) => +a.steamID - +b.steamID)
                .map((account) => (
                  <li key={account.steamID} className="app-dialog__account">
                    <button type="button" className="app-dialog__account-select" disabled={deletingAccount !== null} onClick={() => selectAccount(account.steamID)}>
                      <UserAvatar alt="" src={account.avatarMedium} />
                      <span>
                        {account.nickname}
                        {activeAccount === account.steamID && (
                          <span className="app-dialog__active-account">{t('accountActive')}</span>
                        )}
                      </span>
                    </button>
                    <Button
                      aria-label={`${t('accountDelete')}: ${account.nickname}`}
                      disabled={deletingAccount !== null}
                      onClick={() => void deleteUser(account.steamID)}
                    >
                      {t('accountDelete')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <Button variant="contained" fullWidth disabled={deletingAccount !== null} onClick={() => setAddingAcc(true)}>
              {t('addAcc')}
            </Button>
          </>
        )}
      </AppDialog>
    </I18nextProvider>
  );
}
