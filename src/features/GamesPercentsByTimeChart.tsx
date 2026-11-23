import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LineSeries, PointOrSliceMouseHandler, ResponsiveLine, SliceData } from '@nivo/line';
import { FirstPage } from '@mui/icons-material';
import { useMediaQuery } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ChartRangeSlider } from '../components/ChartRangeSlider';
import { useDebounce } from '../hooks/useDebounce';
import { useGameProgressHistory, useGamesPercentsByTime } from '../hooks/useGamesPercentsByTime';
import { fromTimelineDay, getProgressTimeline, getProgressWindowEnd, toTimelineDay } from '../utils/gameProgressTimeline';
import { GameSelectionModal } from './GameSelectionModal';
import '../styles/scss/DashboardWidgets.scss';

const selectionKey = 'selectedGamesForPercentsChart';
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

function readSelection(): string[] | null {
  try {
    const stored = localStorage.getItem(selectionKey);
    if (stored === null) return null;
    const values: unknown = JSON.parse(stored);
    return Array.isArray(values) ? values.filter((name): name is string => typeof name === 'string') : null;
  } catch {
    return null;
  }
}

const GamesPercentsByTimeChart: React.FC = () => {
  const { t, i18n } = useTranslation();
  const compact = useMediaQuery('(max-width: 600px)');
  const [isOpen, setIsOpen] = useState(false);
  const [requestedStart, setRequestedStart] = useState<number>();
  const [hover, setHover] = useState<SliceData<LineSeries>>();
  const tooltipRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [firstUnlock, setFirstUnlock] = useState<{ date: string; name: string; color: string }>();
  const { history, isLoading: historyLoading, failed: historyFailed } = useGameProgressHistory();
  const allGames = useMemo(() => history?.map(game => game.name) ?? [], [history]);
  const [selection, setSelection] = useState(readSelection);
  const selectedGames = useMemo(() => selection ?? allGames.slice(0, 5), [allGames, selection]);
  const timeline = useMemo(() => getProgressTimeline(
    history?.filter(game => selectedGames.includes(game.name)) ?? [], requestedStart
  ), [history, selectedGames, requestedStart]);
  const debouncedStart = useDebounce(timeline?.start, 120);
  const fetchStart = timeline && Math.max(timeline.earliest, Math.min(debouncedStart ?? timeline.start, timeline.maxStart));
  const { data, isLoading, error } = useGamesPercentsByTime(
    fetchStart === undefined ? '' : fromTimelineDay(fetchStart),
    timeline && fetchStart !== undefined ? fromTimelineDay(getProgressWindowEnd(fetchStart, timeline.latest)) : ''
  );
  const windowLoading = Boolean(timeline && (isLoading || fetchStart !== timeline.start));
  const series = useMemo(() => selectedGames.flatMap(name => {
    const index = data.findIndex(item => item.id === name);
    return index < 0 ? [] : [{ ...data[index], color: colors[index % colors.length] }];
  }), [data, selectedGames]);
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

  const applySelection = (names: string[]) => {
    setHover(undefined);
    if (firstUnlock && !names.includes(firstUnlock.name)) setFirstUnlock(undefined);
    setSelection(names);
    localStorage.setItem(selectionKey, JSON.stringify(names));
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

  const jumpToFirstUnlock = (date: string, name: string, color: string) => {
    setHover(undefined);
    setFirstUnlock({ date, name, color });
    setRequestedStart(toTimelineDay(date) - 1);
  };

  const tooltip = hover && timeline && !windowLoading && !error && series.length > 0 && (() => {
    const points = hover.points.toSorted((a, b) =>
      Number(b.data.y) - Number(a.data.y) || String(a.seriesId).localeCompare(String(b.seriesId), locale)
    );
    const date = new Date(String(points[0]?.data.x));
    return createPortal(
      <div className="progress-chart-tooltip" role="tooltip" ref={tooltipRef}>
        <strong>{Number.isNaN(date.getTime()) ? points[0]?.data.xFormatted : fullDateFormatter.format(date)}</strong>
        {points.slice(0, TOOLTIP_ROWS).map(point => (
          <div key={point.id}>
            <span className="progress-chart__swatch" style={{ backgroundColor: point.seriesColor }} aria-hidden="true" />
            <span>{point.seriesId}</span>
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
          {t('statsFirstUnlockMarker', { name: firstUnlock.name, date: fullDateFormatter.format(new Date(firstUnlock.date)) })}
        </p>
      )}
      {tooltip}

      {historyLoading && <div className="chart-state" role="status">{t('loading')}…</div>}
      {(historyFailed || (timeline && !windowLoading && error)) && <div className="chart-state" role="alert">{t('LoadFail')}</div>}
      {!historyLoading && !historyFailed && !timeline && (
        <div className="chart-state" role="status">{t(allGames.length ? 'noGamesSelected' : 'statsNoGameDataForPeriod')}</div>
      )}
      {timeline && (
        <div className="progress-chart">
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
          <ul className="progress-chart__legend">
            {series.map(game => (
              <li key={game.id}>
                <span className="progress-chart__swatch" style={{ backgroundColor: game.color }} aria-hidden="true" />
                <span>{game.id}</span>
                {game.firstUnlockDate && (
                  <button type="button" aria-label={t('statsJumpToFirstUnlock', { name: game.id })}
                    title={t('statsJumpToFirstUnlock', { name: game.id })}
                    onClick={() => game.firstUnlockDate && jumpToFirstUnlock(game.firstUnlockDate, game.id, game.color)}>
                    <FirstPage fontSize="small" />
                  </button>
                )}
                <button type="button" aria-label={t('statsRemoveGame', { name: game.id })}
                  title={t('statsRemoveGame', { name: game.id })}
                  onClick={() => applySelection(selectedGames.filter(name => name !== game.id))}>×</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default GamesPercentsByTimeChart;
