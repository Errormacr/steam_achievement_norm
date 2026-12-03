import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { FaArrowLeft } from 'react-icons/fa';
import i18n from 'i18next';
import { Box, Button, Container, IconButton, Typography } from '@mui/material';

import AddGame from '../features/AddGame';
import { CompletedShelf } from '../features/CompletedShelf';
import { useGamesData } from '../hooks/useGamesData';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { GameFilterBar } from '../features/GameFilterBar';
import { GameList } from '../components/GameList';
import { formatCompletionBucket, parseCompletionBucket } from '../constants/gameFilters';

import '../styles/scss/Games.scss';
import '../styles/scss/FilterSort.scss';
import '../styles/scss/PageShell.scss';
import { Filters } from '../types';

const GAMES_PAGE_STATE_KEY = 'gamesPageState';

const DEFAULT_FILTERS: Filters = {
  searchQuery: '',
  selectedValue: 'lastLaunchTime',
  selectedTimeFilterValue: null,
  selectedCompletionFilterValue: null,
  desc: true
};

interface GamesPageState {
  filters: Filters;
  page: number;
  scrollY: number;
}

function readSavedState (storageKey: string): GamesPageState | null {
  const savedState = sessionStorage.getItem(storageKey);

  if (!savedState) {
    return null;
  }

  try {
    return JSON.parse(savedState) as GamesPageState;
  } catch {
    sessionStorage.removeItem(storageKey);
    return null;
  }
}

function saveState (storageKey: string, state: GamesPageState) {
  sessionStorage.setItem(storageKey, JSON.stringify(state));
}

export default function Games () {
  const location = useLocation();
  const [params] = useSearchParams();
  const completionBucket = parseCompletionBucket(params.get('completion'));
  const chartContext = Boolean(completionBucket || params.get('from') === 'stats');
  const storageKey = chartContext
    ? `${GAMES_PAGE_STATE_KEY}:${localStorage.getItem('steamId')}:${location.key}:${completionBucket ?? 'all'}`
    : GAMES_PAGE_STATE_KEY;
  return <GamesPage key={storageKey} storageKey={storageKey} completionBucket={completionBucket} chartContext={chartContext} />;
}

function GamesPage ({ storageKey, completionBucket, chartContext }: Readonly<{
  storageKey: string;
  completionBucket?: string;
  chartContext: boolean;
}>) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const showShelf = !chartContext && searchParams.get('view') === 'completed';
  const steamId = localStorage.getItem('steamId');
  const { t } = useTranslation();
  function handleGoBack () {
    if (chartContext && state?.fromStats) navigate(-1);
    else navigate(chartContext ? '/Stats/undefined' : '/');
  }

  return (
    <I18nextProvider i18n={i18n}>
      <Container maxWidth={false} className="page-shell games-page">
        <Box className="page-shell__header games-page__header">
          <div className="games-page__intro">
            <Typography variant="h4" component="h1" className="page-shell__title games-page__title">
              {t('Games')}
            </Typography>
            <p>{t('GamesLibrarySubtitle')}</p>
          </div>
          <Box className="page-shell__actions games-page__actions">
            <IconButton className="games-page__back" onClick={handleGoBack} id="return" aria-label={t('Back')}>
              <FaArrowLeft />
            </IconButton>
            <AddGame />
          </Box>
        </Box>

        {!chartContext && (
          <div className="games-page__views" role="group" aria-label={t('Games')}>
            <Button variant={showShelf ? 'outlined' : 'contained'} aria-pressed={!showShelf}
              onClick={() => setSearchParams(previous => {
                const next = new URLSearchParams(previous);
                next.delete('view');
                return next;
              })}>{t('completedShelfAllGames')}</Button>
            <Button variant={showShelf ? 'contained' : 'outlined'} aria-pressed={showShelf}
              onClick={() => setSearchParams(previous => {
                const next = new URLSearchParams(previous);
                next.set('view', 'completed');
                return next;
              })}>{t('completedShelfTitle')}</Button>
          </div>
        )}
        {showShelf ? (
          <CompletedShelf key={steamId} steamId={steamId} />
        ) : (
          <LibraryGames storageKey={storageKey} completionBucket={completionBucket}
            onBack={handleGoBack} />
        )}
      </Container>
    </I18nextProvider>
  );
}

function LibraryGames ({ storageKey, completionBucket, onBack }: Readonly<{
  storageKey: string;
  completionBucket?: string;
  onBack: () => void;
}>) {
  const { state } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, i18n: translations } = useTranslation();
  const savedState = useMemo(() => readSavedState(storageKey), [storageKey]);
  const restoreScrollRef = useRef(savedState?.scrollY ?? 0);
  const [shouldRestoreScroll, setShouldRestoreScroll] = useState(
    Boolean(savedState && savedState.scrollY > 0)
  );

  const [filters, setFilters] = useState<Filters>(() => {
    const initial: Filters = savedState?.filters ?? state?.initialFilters ?? DEFAULT_FILTERS;
    return initial.selectedCompletionFilterValue === 'percent90-100'
      ? { ...initial, selectedCompletionFilterValue: 'percent90-99' }
      : initial;
  });

  const { games, count, isLoading, hasError, hasMore, loadMore, page, retry } = useGamesData({
    orderBy: filters.selectedValue,
    desc: filters.desc,
    gameName: filters.searchQuery,
    playtime: filters.selectedTimeFilterValue,
    selectedCompletionFilterValue: filters.selectedCompletionFilterValue,
    completionBucket
  }, { initialPage: savedState?.page });

  const handleFilterChange = (newFilters: Filters, clearBucket = false) => {
    if (completionBucket && (clearBucket || newFilters.selectedCompletionFilterValue !== filters.selectedCompletionFilterValue)) {
      const params = new URLSearchParams(searchParams);
      params.delete('completion');
      params.set('from', 'stats');
      setSearchParams(params, { replace: true, state: { fromStats: state?.fromStats, initialFilters: newFilters } });
      return;
    }
    setShouldRestoreScroll(false);
    setFilters(newFilters);
  };

  const hasAccount = Boolean(localStorage.getItem('steamId'));
  const hasFilters = Boolean(completionBucket || filters.searchQuery || filters.selectedTimeFilterValue || filters.selectedCompletionFilterValue);
  const emptyMessage = hasFilters ? 'GamesNoMatches' : 'GamesLibraryEmpty';
  const infiniteScrollRef = useInfiniteScroll(loadMore, hasMore, isLoading);

  useEffect(() => {
    if (!savedState?.scrollY) window.scrollTo(0, 0);
  }, [savedState]);

  useEffect(() => {
    if (shouldRestoreScroll) return;
    saveState(storageKey, {
      filters,
      page,
      scrollY: window.scrollY
    });
  }, [filters, page, storageKey, shouldRestoreScroll]);

  useEffect(() => {
    if (shouldRestoreScroll) return;
    const handleScroll = () => {
      saveState(storageKey, {
        filters,
        page,
        scrollY: window.scrollY
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [filters, page, storageKey, shouldRestoreScroll]);

  useEffect(() => {
    if (!shouldRestoreScroll || isLoading || games.length === 0) {
      return;
    }

    const savedScrollY = restoreScrollRef.current;

    let timerId: ReturnType<typeof globalThis.setTimeout> | undefined;
    const restoreScroll = () => {
      globalThis.scrollTo(0, savedScrollY);

      timerId = globalThis.setTimeout(() => {
        globalThis.scrollTo(0, savedScrollY);
        setShouldRestoreScroll(false);
      }, 150);
    };

    const animationFrameId = globalThis.requestAnimationFrame(restoreScroll);

    return () => {
      globalThis.cancelAnimationFrame(animationFrameId);
      globalThis.clearTimeout(timerId);
    };
  }, [games.length, isLoading, shouldRestoreScroll]);

  return (
    <>
      <div className="games-page__filters">
        <GameFilterBar filters={filters} onFilterChange={handleFilterChange} />
        {completionBucket && (
          <Button variant="outlined" aria-label={t('GamesResetCompletionRange', { range: formatCompletionBucket(completionBucket) })}
            onClick={() => handleFilterChange(filters, true)}>
            {t('statsCompletionFilter', { range: formatCompletionBucket(completionBucket) })} ×
          </Button>
        )}
      </div>

      {games.length > 0 && (
        <p className="games-page__count">
          {t('GamesResultCount', { count, formattedCount: count.toLocaleString(translations.language === 'russian' ? 'ru' : 'en') })}
        </p>
      )}
      <GameList
        games={games}
        lastElementRef={infiniteScrollRef}
        onGameOpen={() => saveState(storageKey, { filters, page, scrollY: window.scrollY })}
      />

      {isLoading && (
        <Box className="games-page__feedback" role="status">{t('GamesLoading')}</Box>
      )}
      {hasError && (
        <Box className="games-page__feedback">
          <Typography role="alert">{t('GamesLoadError')}</Typography>
          <Button variant="outlined" onClick={retry}>{t('GamesRetry')}</Button>
        </Box>
      )}
      {!isLoading && !hasError && games.length === 0 && (
        <Box className="games-page__feedback">
          <Typography role="status">{t(hasAccount ? emptyMessage : 'GamesAccountRequired')}</Typography>
          {!hasAccount && <Button variant="outlined" onClick={onBack}>{t('Profile')}</Button>}
          {hasAccount && hasFilters && (
            <Button variant="outlined" onClick={() => handleFilterChange(DEFAULT_FILTERS, true)}>
              {t('GamesResetFilters')}
            </Button>
          )}
        </Box>
      )}
    </>
  );
}
