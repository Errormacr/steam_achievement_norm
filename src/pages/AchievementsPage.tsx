import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { I18nextProvider, useTranslation } from 'react-i18next';
import ArrowBack from '@mui/icons-material/ArrowBack';
import i18n from 'i18next';
import { Box, Button, Container, IconButton, Typography } from '@mui/material';

import { useAchievementsPageData } from '../hooks/useAchievementsPageData';
import AchievementsDisplay from '../features/AchievementsDisplay';
import '../styles/scss/PageShell.scss';

interface AchievementPageScrollState {
  scrollY: number;
}

function getAchievementsStateKey (
  minPercent?: string,
  maxPercent?: string,
  date?: string,
  backWindow?: string,
  gameAppid?: string
) {
  return `achievementsPageState:${minPercent ?? '0'}:${maxPercent ?? '100'}:${date ?? 'undefined'}:${backWindow ?? 'main'}:${gameAppid ?? 'undefined'}`;
}

const AchPage: React.FC = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { t, i18n: translation } = useTranslation();
  const { minPercent, maxPercent, date, backWindow, gameAppid } = useParams<{
    minPercent?: string;
    maxPercent?: string;
    date?: string;
    backWindow?: string;
    gameAppid?: string;
  }>();
  const storageKey = useMemo(
    () => getAchievementsStateKey(minPercent, maxPercent, date, backWindow, gameAppid),
    [minPercent, maxPercent, date, backWindow, gameAppid]
  );
  const savedState = useMemo(() => {
    const value = sessionStorage.getItem(storageKey);

    if (!value) {
      return null;
    }

    try {
      return JSON.parse(value) as AchievementPageScrollState;
    } catch {
      sessionStorage.removeItem(storageKey);
      return null;
    }
  }, [storageKey]);
  const restoreScrollRef = useRef(savedState?.scrollY ?? 0);
  const [shouldRestoreScroll, setShouldRestoreScroll] = useState(
    Boolean(savedState && savedState.scrollY > 0)
  );

  const { tableOrBox, setTableOrBox, loaded, achCount } = useAchievementsPageData({
    minPercent,
    maxPercent,
    date,
    gameAppid,
    unlocked: 1
  });

  const handleToggleView = () => {
    const newTableView = !tableOrBox;
    setTableOrBox(newTableView);
    localStorage.setItem('boxView', String(newTableView));
  };

  const handleGoBack = () => {
    if (backWindow === 'Stats' && !state?.fromStats) {
      navigate(`/Stats/${gameAppid ?? 'undefined'}`);
      return;
    }
    if (globalThis.history.length > 1) {
      navigate(-1);
      return;
    }

    if (backWindow === 'Stats') {
      navigate(`/${backWindow}${gameAppid ? '/' + gameAppid : ''}`);
    } else {
      navigate('/');
    }
  };

  useEffect(() => {
    sessionStorage.setItem(storageKey, JSON.stringify({ scrollY: window.scrollY }));
  }, [storageKey]);

  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem(storageKey, JSON.stringify({ scrollY: window.scrollY }));
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [storageKey]);

  useEffect(() => {
    if (!shouldRestoreScroll || !loaded) {
      return;
    }

    const savedScrollY = restoreScrollRef.current;

    const animationFrameId = globalThis.requestAnimationFrame(() => {
      window.scrollTo(0, savedScrollY);

      globalThis.setTimeout(() => {
        window.scrollTo(0, savedScrollY);
        setShouldRestoreScroll(false);
      }, 150);
    });

    return () => {
      globalThis.cancelAnimationFrame(animationFrameId);
    };
  }, [loaded, shouldRestoreScroll]);

  const numericGameAppid = Number(gameAppid);
  const resolvedGameAppid =
    gameAppid && !Number.isNaN(numericGameAppid) && numericGameAppid > 0
      ? numericGameAppid
      : undefined;
  // Route params are optional; unary '+' on undefined yields NaN, which would
  // be forwarded to the API as a filter value.
  const resolvedMinPercent = Number(minPercent);
  const resolvedMaxPercent = Number(maxPercent);
  const summaryCount = achCount.toLocaleString(translation.language === 'russian' ? 'ru' : 'en');
  const rarityRange = backWindow === 'Stats' && (resolvedMinPercent > 0 || resolvedMaxPercent < 100)
    ? ` · ${resolvedMinPercent}–${resolvedMaxPercent}%`
    : '';

  return (
    <I18nextProvider i18n={i18n}>
      <Container maxWidth={false} disableGutters className="page-shell achievements-page">
        <Box className="page-shell__header">
          <IconButton onClick={handleGoBack} className="page-shell__back" aria-label={t('Back')}>
            <ArrowBack />
          </IconButton>
          <div>
            <Typography component="h1" variant="h4" className="page-shell__title">{t('Ach')}</Typography>
            <p className="page-shell__subtitle">
              {t(date === 'undated' ? 'achievementUndatedSubtitle' : resolvedGameAppid ? 'AchievementGameSubtitle' : 'AchievementLibrarySubtitle')}
            </p>
          </div>
          <Box className="page-shell__actions">
            <Button variant="contained" onClick={handleToggleView} className="page-shell__button">
              {t('SwitchTable')}
            </Button>
          </Box>
        </Box>
        <Box>
          {loaded ? (
            <AchievementsDisplay
              tableOrBox={tableOrBox}
              minPercent={Number.isFinite(resolvedMinPercent) ? resolvedMinPercent : 0}
              maxPercent={Number.isFinite(resolvedMaxPercent) ? resolvedMaxPercent : 100}
              date={date === 'undefined' ? undefined : date}
              appid={resolvedGameAppid}
              unlocked={1}
              all={!resolvedGameAppid}
              summary={`${summaryCount} ${t('Ach').toLocaleLowerCase()}${rarityRange}`}
            />
          ) : <p className="achievement-feedback" role="status">{t('loading')}</p>}
        </Box>
      </Container>
    </I18nextProvider>
  );
};

export default AchPage;
