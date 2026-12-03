import { useState, useEffect, useCallback, useRef } from 'react';
import { useDataRevision } from './useDataRevision';
import i18n from 'i18next';
import { ApiService } from '../services/api.services';
import { GameDataRow, Pagination } from '../types';

const PAGE_SIZE = 30;

interface GamesDataFilters {
  orderBy: string | null;
  desc: boolean;
  gameName: string;
  playtime: string | null;
  percentMin?: string;
  percentMax?: string;
  selectedCompletionFilterValue: string | null;
  completionBucket?: string;
}

interface UseGamesDataOptions {
  initialPage?: number;
}

export function useGamesData (filters: GamesDataFilters, options?: UseGamesDataOptions) {
  const { orderBy, desc, gameName, playtime, selectedCompletionFilterValue, completionBucket } = filters;
  const steamId = localStorage.getItem('steamId');
  const language = i18n.language;
  const dataRevision = useDataRevision();

  const fetchGamesPage = useCallback(async (pageToLoad: number) => {
    const queryParams = new URLSearchParams({
      orderBy: orderBy || 'lastLaunchTime',
      desc: desc ? '1' : '0',
      language,
      page: pageToLoad.toString(),
      pageSize: PAGE_SIZE.toString()
    });

    if (completionBucket) {
      queryParams.set('completionBucket', completionBucket);
    } else if (selectedCompletionFilterValue) {
      if (selectedCompletionFilterValue === 'Completed') {
        queryParams.append('percentMin', '99');
      } else {
        const [min, max] = selectedCompletionFilterValue.slice(7).split('-');
        queryParams.append('percentMin', min);
        queryParams.append('percentMax', max);
      }
    }

    if (gameName) {
      queryParams.append('gameName', gameName);
    }

    if (playtime) {
      queryParams.append('playtime', playtime);
    }

    return await ApiService.get<Pagination<GameDataRow>>(
      `user/${steamId}/games?${queryParams.toString()}`
    );
  }, [orderBy, desc, gameName, playtime, selectedCompletionFilterValue, completionBucket, steamId, language]);

  const [request, setRequest] = useState(() => ({
    query: fetchGamesPage,
    page: Math.max(options?.initialPage ?? 1, 1)
  }));
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState<{
    query: typeof fetchGamesPage;
    page: number;
    retryCount: number;
    dataRevision: number;
    error: boolean;
    games: GameDataRow[];
    hasMore: boolean;
    count: number;
  }>();
  const loadedPagesRef = useRef<{
    query: typeof fetchGamesPage;
    page: number;
    games: GameDataRow[];
    count: number;
    dataRevision: number;
  }>();
  const page = request.query === fetchGamesPage ? request.page : 1;
  const currentResult = result?.query === fetchGamesPage ? result : undefined;
  const isSettled = currentResult?.page === page && currentResult.retryCount === retryCount && currentResult.dataRevision === dataRevision;
  const isLoading = Boolean(steamId) && !isSettled;
  const hasError = Boolean(isSettled && currentResult?.error);
  const hasMore = Boolean(isSettled && !hasError && currentResult?.hasMore);

  useEffect(() => {
    if (!steamId) return;

    let ignore = false;
    const previous = loadedPagesRef.current?.query === fetchGamesPage
      ? loadedPagesRef.current
      : undefined;
    const reusable = previous?.dataRevision === dataRevision ? previous : undefined;
    const firstPage = (reusable?.page ?? 0) + 1;
    const pagesToLoad = Array.from({ length: page - firstPage + 1 }, (_, index) => firstPage + index);
    const requestResult = { query: fetchGamesPage, page, retryCount, dataRevision };

    Promise.all(pagesToLoad.map(fetchGamesPage)).then((loadedPages) => {
      if (ignore) return;

      const games = [...(reusable?.games ?? []), ...loadedPages.flatMap(({ rows }) => rows)];
      const lastPage = loadedPages.at(-1);
      const count = lastPage?.count ?? previous?.count ?? games.length;
      loadedPagesRef.current = { query: fetchGamesPage, page, games, count, dataRevision };
      setResult({
        ...requestResult,
        games,
        count,
        hasMore: lastPage?.rows.length === PAGE_SIZE && page < (lastPage.pages ?? Infinity),
        error: false
      });
    }).catch(() => {
      if (ignore) return;

      setResult({
        ...requestResult,
        error: true,
        hasMore: false,
        games: previous?.games ?? [],
        count: previous?.count ?? 0
      });
    });

    return () => { ignore = true; };
  }, [dataRevision, fetchGamesPage, page, retryCount, steamId]);

  const loadMore = useCallback(() => {
    if (hasMore) {
      setRequest({ query: fetchGamesPage, page: page + 1 });
    }
  }, [fetchGamesPage, hasMore, page]);

  return {
    games: currentResult?.games ?? [],
    count: currentResult?.count ?? 0,
    isLoading,
    hasError,
    hasMore,
    loadMore,
    retry: () => setRetryCount((count) => count + 1),
    page
  };
}
