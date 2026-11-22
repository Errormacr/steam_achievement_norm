import React, { useMemo, useState } from 'react';
import { ResponsiveLine } from '@nivo/line';
import { useTranslation } from 'react-i18next';
import { useModal } from '../hooks/useModal';
import { useGamesPercentsByTime } from '../hooks/useGamesPercentsByTime';
import { DateRangeControls, getDateRange } from './DateRangeControls';
import { GameSelectionModal } from './GameSelectionModal';
import '../styles/scss/DashboardWidgets.scss';

const selectionKey = 'selectedGamesForPercentsChart';
const colors = ['var(--ui-accent)', 'var(--ui-success)', '#bda9f9', '#ffd28a', '#ff9e9e', '#b5e490'];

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
  const { isOpen, openModal, closeModal } = useModal();
  const [dates, setDates] = useState(() => getDateRange('month'));
  const { startDate, endDate } = dates;
  const { data, allGames, isLoading, error } = useGamesPercentsByTime(startDate, endDate);
  const [selection, setSelection] = useState(readSelection);
  const selectedGames = useMemo(() => selection ?? allGames.slice(0, 5), [allGames, selection]);
  const series = selectedGames.flatMap((name, index) => {
    const game = data.find(item => item.id === name);
    return game ? [{ ...game, color: colors[index % colors.length] }] : [];
  });
  const datesInSeries = series[0]?.data ?? [];
  const stride = Math.max(1, Math.ceil(datesInSeries.length / 7));
  const ticks = datesInSeries.filter((_, index) => index % stride === 0).map(point => point.x);
  const dateFormatter = new Intl.DateTimeFormat(i18n.language === 'russian' ? 'ru' : 'en', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  });
  const formatDate = (value: string | number | Date) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : dateFormatter.format(date);
  };

  const applySelection = (names: string[]) => {
    setSelection(names);
    localStorage.setItem(selectionKey, JSON.stringify(names));
  };

  return (
    <div className="chart-shell">
      <div className="chart-shell__actions">
        <button
          type="button"
          className="stats-control stats-control--accent"
          onClick={openModal}
          id="select-games"
          aria-haspopup="dialog"
        >
          {t('selectGames')}
        </button>
      </div>
      <DateRangeControls
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={value => setDates(previous => ({ ...previous, startDate: value }))}
        onEndDateChange={value => setDates(previous => ({ ...previous, endDate: value }))}
      />
      <GameSelectionModal
        isOpen={isOpen}
        onClose={closeModal}
        allGames={allGames}
        selectedGames={selectedGames}
        onApply={applySelection}
      />

      {isLoading && <div className="chart-state" role="status">{t('loading')}…</div>}
      {!isLoading && error && <div className="chart-state" role="alert">{t('LoadFail')}</div>}
      {!isLoading && !error && !series.length && (
        <div className="chart-state" role="status">{t('noGamesSelected')}</div>
      )}
      {!isLoading && !error && series.length > 0 && (
        <div className="progress-chart">
          <div className="progress-chart__plot">
            <ResponsiveLine
              data={series}
              colors={series.map(game => game.color)}
              curve="monotoneX"
              margin={{ top: 12, right: 26, bottom: 52, left: 56 }}
              xScale={{ type: 'point' }}
              yScale={{ type: 'linear', min: 0, max: 100 }}
              xFormat={formatDate}
              yFormat={value => `${Number(value).toFixed(2)}%`}
              axisBottom={{ tickValues: ticks, tickSize: 0, tickPadding: 9, format: formatDate, legend: t('date'), legendOffset: 38, legendPosition: 'middle' }}
              axisLeft={{ tickValues: [0, 25, 50, 75, 100], tickSize: 0, tickPadding: 8, format: value => `${value}%`, legend: t('percent'), legendOffset: -44, legendPosition: 'middle' }}
              enableGridX={false}
              gridYValues={[0, 25, 50, 75, 100]}
              lineWidth={2.5}
              pointSize={5}
              pointColor={{ from: 'serieColor' }}
              enableSlices="x"
              theme={{
                text: { fill: 'var(--ui-muted)', fontSize: 12 },
                axis: { legend: { text: { fill: 'var(--ui-muted)' } } },
                grid: { line: { stroke: 'var(--ui-line)' } },
                tooltip: { container: { background: 'var(--ui-raised)', color: 'var(--ui-fg)' } }
              }}
            />
          </div>
          <ul className="progress-chart__legend">
            {series.map(game => (
              <li key={game.id}>
                <span className="progress-chart__swatch" style={{ backgroundColor: game.color }} />
                {game.id}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default GamesPercentsByTimeChart;
