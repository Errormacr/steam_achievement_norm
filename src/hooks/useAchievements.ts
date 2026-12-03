import { useEffect, useReducer, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiService } from '../services/api.services';
import { Pagination, AchievmentsFromView } from '../types';
import { AchievementFiltersState } from './useAchievementFilters';
import { useDebounce } from './useDebounce';
import { logger } from '../utils/logger';
import { useDataRevision } from './useDataRevision';
import { achievementDateFilter } from '../utils/achievementDateFilter';

interface BuildParams {
  filters: AchievementFiltersState;
  page: number;
  pageSize: number;
  language: string;
  appid?: number;
  achievementName?: string;
  all?: boolean;
  unlocked?: -1 | 0 | 1;
  minPercent?: number;
  maxPercent?: number;
  date?: string;
  day?: string;
}

type Applier = (q: Record<string, string>, p: BuildParams) => void;

const applyUnlockedParam: Applier = (q, p) => {
  if (p.unlocked === 0 || p.unlocked === 1) {
    q.unlocked = String(p.unlocked);
    return;
  }
  if (p.all) q.unlocked = '1';
};

const applyAppIdParam: Applier = (q, p) => {
  if (!p.all && p.appid) q.appid = String(p.appid);
  if (!p.all && p.appid && p.achievementName) q.achievementName = p.achievementName;
};

const applyDateParam: Applier = (q, p) => {
  Object.assign(q, achievementDateFilter(p.date, p.day));
};

const applySearchQueries: Applier = (q, p) => {
  if (p.filters.searchQueryAch) q.displayName = p.filters.searchQueryAch;
  if (p.filters.searchQueryGameName) q.gameName = p.filters.searchQueryGameName;
};

const applyPercentageParams: Applier = (q, p) => {
  let finalMin = p.minPercent;
  let finalMax = p.maxPercent;
  if (p.filters.selectedCompletionFilterValue) {
    const [min, max] = p.filters.selectedCompletionFilterValue.slice(7).split('-');
    finalMin = Number(min);
    finalMax = Number(max);
  }
  if (finalMin !== undefined) q.percentMin = String(finalMin);
  if (finalMax) q.percentMax = String(finalMax);
};

const paramAppliers: Applier[] = [
  applyUnlockedParam,
  applyAppIdParam,
  applyDateParam,
  applySearchQueries,
  applyPercentageParams
];

const buildAchievementParams = (params: BuildParams) => {
  const queryObj: Record<string, string> = {
    orderBy: params.filters.selectedValue || 'unlockedDate',
    desc: Number(params.filters.desc).toString(),
    language: params.language,
    page: params.page.toString(),
    pageSize: params.pageSize.toString()
  };

  paramAppliers.forEach(apply => apply(queryObj, params));

  return new URLSearchParams(queryObj);
};

interface AchievementsState {
  routeTotal?: { key: string; revision: number; count: number };
  requestKey: string;
  ach: AchievmentsFromView[];
  page: number;
  isLoading: boolean;
  hasMore: boolean;
  failed: boolean;
  newAchievements: number[];
}

type AchievementsAction =
  | { type: 'SET_PAGE'; update: (page: number) => number }
  | { type: 'FETCH_START'; requestKey: string }
  | { type: 'FETCH_SUCCESS'; rows: AchievmentsFromView[]; reset: boolean; hasMore: boolean; refreshing: boolean; routeTotal?: AchievementsState['routeTotal'] }
  | { type: 'FETCH_ERROR' };

const initialState: AchievementsState = {
  requestKey: '',
  ach: [],
  page: 1,
  isLoading: false,
  hasMore: false,
  failed: false,
  newAchievements: []
};

const achievementsReducer = (state: AchievementsState, action: AchievementsAction): AchievementsState => {
  switch (action.type) {
    case 'SET_PAGE':
      return { ...state, page: action.update(state.page) };
    case 'FETCH_START':
      return state.requestKey === action.requestKey
        ? { ...state, isLoading: true, failed: false }
        : { ...initialState, routeTotal: state.routeTotal, requestKey: action.requestKey, isLoading: true };
    case 'FETCH_SUCCESS': {
      const { rows, reset, hasMore, refreshing } = action;
      const offset = reset ? 0 : state.ach.length;
      return {
        ...state,
        routeTotal: action.routeTotal ?? state.routeTotal,
        isLoading: false,
        ach: reset ? rows : [...state.ach, ...rows],
        newAchievements: refreshing ? [] : rows.map((_, index) => offset + index),
        hasMore
      };
    }
    case 'FETCH_ERROR':
      return { ...state, isLoading: false, hasMore: false, failed: true };
  }
};

export const useAchievements = (
  filters: AchievementFiltersState,
  props: {
    appid?: number;
    achievementName?: string;
    all?: boolean;
    unlocked?: -1 | 0 | 1;
    minPercent?: number;
    maxPercent?: number;
    date?: string;
    day?: string;
  },
  pageSize = 100,
  revision = 0,
  beforeRefresh?: () => void,
  includeRouteTotal = false
) => {
  const [state, dispatch] = useReducer(achievementsReducer, initialState);
  const { i18n } = useTranslation();
  const debouncedFilters = useDebounce(filters, 500);
  const steamId = localStorage.getItem('steamId');
  const firstPage = buildAchievementParams({
    filters: debouncedFilters,
    page: 1,
    pageSize,
    language: i18n.language,
    ...props
  }).toString();
  const requestKey = `${steamId}:${firstPage}`;
  const dataRevision = useDataRevision();
  const filtered = Boolean(debouncedFilters.searchQueryAch || debouncedFilters.searchQueryGameName ||
    debouncedFilters.selectedCompletionFilterValue);
  const routeQuery = includeRouteTotal ? buildAchievementParams({
    filters: { selectedValue: 'unlockedDate', desc: true, searchQueryAch: '', searchQueryGameName: '', selectedCompletionFilterValue: null },
    page: 1, pageSize: 0, language: i18n.language, ...props
  }).toString() : '';
  const routeKey = `${steamId}:${routeQuery}`;
  const routeTotal = state.routeTotal?.key === routeKey ? state.routeTotal : undefined;
  const needsRouteTotal = includeRouteTotal && filtered && routeTotal?.revision !== dataRevision;
  const completed = useRef<{ requestKey: string; revision: number; dataRevision: number }>();
  const isCurrentRequest = state.requestKey === requestKey;
  const page = isCurrentRequest ? state.page : 1;

  useEffect(() => {
    if (!steamId) return;
    const controller = new AbortController();
    dispatch({ type: 'FETCH_START', requestKey });
    const previous = completed.current;
    const replacing = previous?.requestKey !== requestKey ||
      previous.revision !== revision || previous.dataRevision !== dataRevision || page === 1;
    const first = replacing ? 1 : page;
    const pages = Array.from({ length: page - first + 1 }, (_, index) => first + index);

    const fetch = async () => {
      try {
        const totalRequest = needsRouteTotal
          ? ApiService.get<Pagination<AchievmentsFromView>>(`user/${steamId}/achievements?${routeQuery}`, controller.signal)
            .then(result => result.count, (): undefined => undefined)
          : Promise.resolve(undefined);
        const results = await Promise.all(pages.map(pageNumber => {
          const query = new URLSearchParams(firstPage);
          query.set('page', String(pageNumber));
          return ApiService.get<Pagination<AchievmentsFromView>>(
            `user/${steamId}/achievements?${query}`, controller.signal
          );
        }));
        const fallbackTotal = await totalRequest;
        if (controller.signal.aborted) return;
        const total = includeRouteTotal && !filtered && first === 1 ? results[0]?.count : fallbackTotal;
        const refreshing = replacing && previous?.requestKey === requestKey;
        if (refreshing) beforeRefresh?.();
        completed.current = { requestKey, revision, dataRevision };
        dispatch({
          type: 'FETCH_SUCCESS',
          rows: results.flatMap(result => result.rows),
          reset: replacing,
          refreshing,
          routeTotal: total === undefined ? undefined : { key: routeKey, revision: dataRevision, count: total },
          hasMore: results.at(-1)?.rows.length === pageSize
        });
      } catch (error) {
        if (!controller.signal.aborted) {
          logger.error('Error fetching achievements', error);
          dispatch({ type: 'FETCH_ERROR' });
        }
      }
    };

    void fetch();
    return () => controller.abort();
  }, [beforeRefresh, dataRevision, filtered, firstPage, includeRouteTotal, page, pageSize, requestKey, revision, routeKey, routeQuery, steamId]);

  const setPage = (update: (prevPage: number) => number) => dispatch({ type: 'SET_PAGE', update });
  const currentState = isCurrentRequest ? state : { ...initialState, isLoading: Boolean(steamId) };
  return { ...currentState, setPage, routeCount: routeTotal?.count };
};
