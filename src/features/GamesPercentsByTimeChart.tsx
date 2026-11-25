import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LineSeries, PointOrSliceMouseHandler, ResponsiveLine, SliceData } from '@nivo/line';
import { FirstPage } from '@mui/icons-material';
import { useMediaQuery } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ChartRangeSlider } from '../components/ChartRangeSlider';
import { UndatedAchievementsLink } from '../components/UndatedAchievementsLink';
import { useDebounce } from '../hooks/useDebounce';
import { useGameProgressHistory, useGamesPercentsByTime } from '../hooks/useGamesPercentsByTime';
import { fromTimelineDay, getProgressTimeline, getProgressWindowEnd, toTimelineDay } from '../utils/gameProgressTimeline';
import { clearLegacyProgressSelection, readLegacyProgressSelection, readProgressSelection, saveProgressSelection } from '../utils/progressChartSelection';
import { GameSelectionModal } from './GameSelectionModal';
import '../styles/scss/DashboardWidgets.scss';

const colors = ['var(--ui-accent)', 'var(--ui-success)', '#bda9f9', '#ffd28a', '#ff9e9e', '#b5e490'];
const TOOLTIP_ROWS = 6;

function positionTooltip(element: HTMLDivElement, x: number, y: number) {
  const left = Math.max(8, Math.min(x + 12, window.innerWidth - element.offsetWidth - 8));
  const below = y + 12;
  const above = y - element.offsetHeight - 12;
  const limit = window.innerHeight - element.offsetHeight - 8;
  const top = Math.max(8, Math.min(below <= limit ? below : above, limit));
  element.style.transition = element.style.transform ? '' : 'none';
  element.style.transform = `translate3d(${left}px, ${top}px, 0)`;
}

const GamesPercentsByTimeChart: React.FC = () => {
  const steamId = localStorage.getItem('steamId');
  return <AccountProgressChart key={steamId ?? ''} steamId={steamId} />;
};

const AccountProgressChart: React.FC<{ steamId: string | null }> = ({ steamId }) => {
  const { t, i18n } = useTranslation();
  const compact = useMediaQuery('(max-width: 600px)');
  const [isOpen, setIsOpen] = useState(false);
  const [requestedStart, setRequestedStart] = useState<number>();
  const [hover, setHover] = useState<SliceData<LineSeries>>();
  const tooltipRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [firstUnlock, setFirstUnlock] = useState<{ date: string; appid: number; color: string }>();
  const { history, isLoading: historyLoading, failed: historyFailed } = useGameProgressHistory(steamId);
  const allGames = useMemo(() => {
    const nameCounts = new Map<string, number>();
    for (const game of history ?? []) nameCounts.set(game.name, (nameCounts.get(game.name) ?? 0) + 1);
    return (history ?? []).map(({ appid, name }) => ({
      appid,
      name: (nameCounts.get(name) ?? 0) > 1 ? `${name} · AppID: ${appid}` : name
    }));
  }, [history]);
  const [selection, setSelection] = useState(() => steamId ? readProgressSelection(steamId) : null);
  const migratedSelection = useMemo(() => steamId && selection === null && history
    ? readLegacyProgressSelection(history) : null, [history, selection, steamId]);
  useEffect(() => {
    if (!steamId || migratedSelection === null) return;
    saveProgressSelection(steamId, migratedSelection);
    clearLegacyProgressSelection();
    setSelection(migratedSelection);
  }, [steamId, migratedSelection]);

  const selectedGames = useMemo(() => selection ?? migratedSelection ?? allGames.slice(0, 5).map(game => game.appid),
    [allGames, migratedSelection, selection]);
  const selectedHistory = useMemo(() => {
    const games = new Map((history ?? []).map((game, index) => [game.appid, {
      ...game, color: colors[index % colors.length]
    }]));
    return selectedGames.flatMap(appid => {
      const game = games.get(appid);
      return game ? [game] : [];
    });
  }, [history, selectedGames]);
  const timeline = useMemo(() => getProgressTimeline(selectedHistory, requestedStart),
    [selectedHistory, requestedStart]);
  const debouncedStart = useDebounce(timeline?.start, 120);
  const fetchStart = timeline && Math.max(timeline.earliest, Math.min(debouncedStart ?? timeline.start, timeline.maxStart));
  const { data, isLoading, error } = useGamesPercentsByTime(
    steamId,
    fetchStart === undefined ? '' : fromTimelineDay(fetchStart),
    timeline && fetchStart !== undefined ? fromTimelineDay(getProgressWindowEnd(fetchStart, timeline.latest)) : ''
  );
  const windowLoading = Boolean(timeline && (isLoading || fetchStart !== timeline.start));
  const series = useMemo(() => {
    const seriesByAppid = new Map(data.map(line => [line.id, line]));
    return selectedHistory.flatMap(game => {
      const line = seriesByAppid.get(game.appid);
      return game.firstDate && line ? [{ ...line, color: game.color }] : [];
    });
  }, [data, selectedHistory]);
  const gameLabels = useMemo(() => {
    const labels = new Map(data.map(game => [game.id, game.name]));
    for (const game of allGames) labels.set(game.appid, game.name);
    return labels;
  }, [allGames, data]);
  const gameLabel = (appid: number | string) => gameLabels.get(Number(appid)) ?? `AppID: ${appid}`;
  const datesInSeries = series[0]?.data ?? [];
  const stride = Math.max(1, Math.ceil(datesInSeries.length / (compact ? 4 : 7)));
  const ticks = datesInSeries.filter((_, index) => index % stride === 0).map(point => point.x);
  const locale = i18n.language === 'russian' ? 'ru' : 'en';
  const fullDateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const percentFormatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const dateFormatter = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  });
  const formatDate = (value: string | number | Date) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : dateFormatter.format(date);
  };
  const formatTimelineDay = (day: number) => fullDateFormatter.format(new Date(fromTimelineDay(day)));

  const applySelection = (appids: number[]) => {
    setHover(undefined);
    if (firstUnlock && !appids.includes(firstUnlock.appid)) setFirstUnlock(undefined);
    setSelection(appids);
    if (steamId) saveProgressSelection(steamId, appids);
  };

  const handleHover: PointOrSliceMouseHandler<LineSeries> = useCallback((datum, event) => {
    if (!('points' in datum) || !datum.points.length) return;
    const { clientX: x, clientY: y } = event;
    pointer.current = { x, y };
    if (tooltipRef.current) positionTooltip(tooltipRef.current, x, y);
    setHover(current => current?.id === datum.id ? current : datum);
  }, []);

  useLayoutEffect(() => {
    if (tooltipRef.current) {
      const { x, y } = pointer.current;
      positionTooltip(tooltipRef.current, x, y);
    }
  }, [hover, locale]);

  const jumpToFirstUnlock = (date: string, appid: number, color: string) => {
    setHover(undefined);
    setFirstUnlock({ date, appid, color });
    setRequestedStart(toTimelineDay(date) - 1);
  };

  const tooltip = hover && timeline && !windowLoading && !error && series.length > 0 && (() => {
    const points = hover.points.toSorted((a, b) =>
      Number(b.data.y) - Number(a.data.y) || gameLabel(a.seriesId).localeCompare(gameLabel(b.seriesId), locale)
    );
    const date = new Date(String(points[0]?.data.x));
    return createPortal(
      <div className="progress-chart-tooltip" role="tooltip" ref={tooltipRef}>
        <strong>{Number.isNaN(date.getTime()) ? points[0]?.data.xFormatted : fullDateFormatter.format(date)}</strong>
        {points.slice(0, TOOLTIP_ROWS).map(point => (
          <div key={point.id}>
            <span className="progress-chart__swatch" style={{ backgroundColor: point.seriesColor }} aria-hidden="true" />
            <span>{gameLabel(point.seriesId)}</span>
            <strong>{point.data.yFormatted}</strong>
          </div>
        ))}
        {points.length > TOOLTIP_ROWS && <small>{t('statsMoreTooltipGames', { count: points.length - TOOLTIP_ROWS })}</small>}
      </div>, document.body
    );
  })();

  return (
    <div className="chart-shell">
      <div className="progress-chart-toolbar">
        {timeline && (
          <div className="progress-chart-toolbar__dates">
            {t('statsProgressHistory', { start: formatTimelineDay(timeline.earliest), end: formatTimelineDay(timeline.latest) })}
          </div>
        )}
        <div className="progress-chart-toolbar__selection">
          <button
            type="button"
            disabled={!steamId || historyLoading}
            className="stats-control stats-control--accent"
            onClick={() => setIsOpen(true)}
            id="select-games"
            aria-haspopup="dialog"
          >
            {t('selectGames')} <span className="progress-chart-toolbar__count">{selectedGames.length}</span>
          </button>
        </div>
      </div>
      {isOpen && <GameSelectionModal
        onClose={() => setIsOpen(false)}
        allGames={allGames}
        selectedGames={selectedGames}
        onApply={applySelection}
      />}
      {firstUnlock && (
        <p className="progress-chart__first-unlock" role="status">
          {t('statsFirstUnlockMarker', { name: gameLabel(firstUnlock.appid), date: fullDateFormatter.format(new Date(firstUnlock.date)) })}
        </p>
      )}
      {tooltip}

      {historyLoading && <div className="chart-state" role="status">{t('loading')}…</div>}
      {(historyFailed || (timeline && !windowLoading && error)) && <div className="chart-state" role="alert">{t('LoadFail')}</div>}
      {!historyLoading && !historyFailed && !timeline && (
        <div className="chart-state" role="status">
          {t(selectedHistory.length ? 'statsOnlyUndatedAchievements' : allGames.length ? 'noGamesSelected' : 'statsNoGameDataForPeriod')}
        </div>
      )}
      {selectedHistory.length > 0 && (
        <div className="progress-chart">
          {timeline && (
            <>
              <ChartRangeSlider start={timeline.start - timeline.earliest} max={timeline.maxStart - timeline.earliest}
                firstLabel={formatTimelineDay(timeline.start)} lastLabel={formatTimelineDay(getProgressWindowEnd(timeline.start, timeline.latest))}
                onChange={index => { setHover(undefined); setRequestedStart(timeline.earliest + index); }} />
              {series.length === 0 && (windowLoading || !error) && (
                <div className="chart-state" role="status">{t(windowLoading ? 'loading' : 'statsNoGameDataForPeriod')}</div>
              )}
              {series.length > 0 && <div className="progress-chart__plot" aria-busy={windowLoading} onMouseLeave={() => setHover(undefined)}>
                {windowLoading && <span className="progress-chart__loading" role="status">{t('loading')}…</span>}
                <ResponsiveLine
                  data={series}
                  colors={series.map(game => game.color)}
                  curve="monotoneX"
                  margin={{ top: 12, right: 26, bottom: 52, left: 56 }}
                  xScale={{ type: 'point' }}
                  yScale={{ type: 'linear', min: 0, max: 100 }}
                  xFormat={formatDate}
                  yFormat={value => `${percentFormatter.format(Number(value))}%`}
                  axisBottom={{ tickValues: ticks, tickSize: 0, tickPadding: 9, format: formatDate, legend: t('date'), legendOffset: 38, legendPosition: 'middle' }}
                  axisLeft={{ tickValues: [0, 25, 50, 75, 100], tickSize: 0, tickPadding: 8, format: value => `${value}%`, legend: t('percent'), legendOffset: -44, legendPosition: 'middle' }}
                  enableGridX={false}
                  gridYValues={[0, 25, 50, 75, 100]}
                  lineWidth={2.5}
                  enablePoints={datesInSeries.length <= 7}
                  pointSize={5}
                  pointColor="var(--ui-fg)"
                  animate={false}
                  enableSlices="x"
                  sliceTooltip={() => null}
                  onMouseEnter={handleHover}
                  onMouseMove={handleHover}
                  markers={firstUnlock && datesInSeries.some(point => point.x === firstUnlock.date) ? [{
                    axis: 'x', value: firstUnlock.date,
                    lineStyle: { stroke: firstUnlock.color, strokeWidth: 2, strokeDasharray: '5 4' }
                  }] : []}
                  theme={{
                    text: { fill: 'var(--ui-muted)', fontSize: 12 },
                    axis: { legend: { text: { fill: 'var(--ui-muted)' } } },
                    grid: { line: { stroke: 'var(--ui-line)' } }
                  }}
                />
              </div>}
            </>
          )}
          <ul className="progress-chart__legend">
            {selectedHistory.map(({ appid, firstDate, color, undatedCount, currentPercent }) => (
              <li key={appid}>
                {firstDate && <span className="progress-chart__swatch" style={{ backgroundColor: color }} aria-hidden="true" />}
                <div>
                  <span>{gameLabel(appid)}</span>
                  {undatedCount > 0 && (
                    <div>
                      <small>{t('statsCurrentGameProgress', { percent: percentFormatter.format(currentPercent) })}</small>
                      {' · '}
                      <UndatedAchievementsLink count={undatedCount} gameAppid={appid} />
                    </div>
                  )}
                </div>
                {firstDate && (
                  <button type="button" aria-label={t('statsJumpToFirstUnlock', { name: gameLabel(appid) })}
                    title={t('statsJumpToFirstUnlock', { name: gameLabel(appid) })}
                    onClick={() => jumpToFirstUnlock(firstDate, appid, color)}>
                    <FirstPage fontSize="small" />
                  </button>
                )}
                <button type="button" aria-label={t('statsRemoveGame', { name: gameLabel(appid) })}
                  title={t('statsRemoveGame', { name: gameLabel(appid) })}
                  onClick={() => applySelection(selectedGames.filter(id => id !== appid))}>×</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default GamesPercentsByTimeChart;
