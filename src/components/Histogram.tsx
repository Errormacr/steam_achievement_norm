import React, { useMemo, useState } from 'react';
import { LineSeries, ResponsiveLine, SliceTooltipProps } from '@nivo/line';
import { useTranslation } from 'react-i18next';
import { HistogramTooltip } from './HistogramTooltip';
import '../styles/scss/Histogram.scss';

const WINDOW_SIZE = 30;

interface HistogramProps {
  data: Array<{ name: string | number; count: number }>;
  onClick?: (event: { activeLabel: string }) => void;
  yLabel?: string;
  xLabel?: string;
  percent?: boolean;
}

const Histogram: React.FC<HistogramProps> = ({ data, onClick, yLabel, xLabel, percent = false }) => {
  const { t, i18n } = useTranslation();
  const [startIndex, setStartIndex] = useState(0);
  const maxStartIndex = Math.max(0, data.length - WINDOW_SIZE);
  const firstIndex = Math.min(startIndex, maxStartIndex);
  const effectiveXLabel = xLabel ?? t('date');
  const effectiveYLabel = yLabel ?? t('count');
  const language = i18n.resolvedLanguage === 'russian' || i18n.language === 'russian' ? 'ru' : 'en';
  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', timeZone: 'UTC' }),
    [language]
  );

  const visibleData = useMemo(() => data.slice(firstIndex, firstIndex + WINDOW_SIZE), [data, firstIndex]);
  const series = useMemo<LineSeries[]>(() => [{
    id: 'histogram',
    data: visibleData.map(({ name, count }) => ({ x: name, y: count }))
  }], [visibleData]);

  const label = (value?: Date | string | number) => {
    if (value instanceof Date) return dateFormatter.format(value);
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value)) return value ?? '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
  };
  const leftValue = label(visibleData[0]?.name);
  const rightValue = label(visibleData[visibleData.length - 1]?.name);
  const stride = Math.max(1, Math.ceil(visibleData.length / 8));
  const ticks = visibleData.filter((_, index) => index % stride === 0).map(({ name }) => name);
  const sliderStyle = { '--histogram-position': `${maxStartIndex > 0 ? firstIndex * 100 / maxStartIndex : 0}%` } as React.CSSProperties;

  const slicing = ({ slice }: SliceTooltipProps<LineSeries>) => (
    <HistogramTooltip slice={slice} xLabel={effectiveXLabel} yLabel={effectiveYLabel} />
  );

  if (!data.length) return <div className="chart-state" role="status">{t('noAchievements')}</div>;

  return (
    <div className="histogram">
      {maxStartIndex > 0 && (
        <div className="histogram-slider">
          <span>{leftValue}</span>
          <input
            className="histogram-slider-range"
            type="range"
            min={0}
            max={maxStartIndex}
            value={firstIndex}
            onChange={event => setStartIndex(event.currentTarget.valueAsNumber)}
            aria-label={t('statsRangeSlider')}
            aria-valuetext={`${leftValue} – ${rightValue}`}
            style={sliderStyle}
          />
          <span>{rightValue}</span>
        </div>
      )}
      <div className="histogram-plot">
        <ResponsiveLine
          data={series}
          onClick={onClick && (datum => {
            const point = 'points' in datum ? datum.points[0] : datum;
            if (point?.data.x != null) onClick({ activeLabel: String(point.data.x) });
          })}
          curve="monotoneX"
          margin={{ top: 12, right: 26, bottom: 52, left: 56 }}
          xScale={{ type: 'point' }}
          yScale={{ type: 'linear', min: percent ? 'auto' : 0, max: 'auto' }}
          xFormat={value => String(label(value))}
          yFormat={value => `${Number(value).toLocaleString(language, { maximumFractionDigits: 2 })}${percent ? '%' : ''}`}
          axisBottom={{ tickValues: ticks, tickSize: 0, tickPadding: 9, format: label, legend: effectiveXLabel, legendOffset: 38, legendPosition: 'middle' }}
          axisLeft={{ tickValues: 4, tickSize: 0, tickPadding: 8, format: value => percent ? `${value}%` : value, legend: effectiveYLabel, legendOffset: -44, legendPosition: 'middle' }}
          enableGridX={false}
          gridYValues={4}
          colors={[percent ? 'var(--ui-success)' : 'var(--ui-accent)']}
          lineWidth={2.5}
          pointSize={5}
          pointColor={percent ? 'var(--ui-success)' : 'var(--ui-accent)'}
          animate={false}
          enableSlices="x"
          sliceTooltip={slicing}
          theme={{
            text: { fill: 'var(--ui-muted)', fontSize: 12 },
            axis: { legend: { text: { fill: 'var(--ui-muted)' } } },
            grid: { line: { stroke: 'var(--ui-line)' } }
          }}
        />
      </div>
    </div>
  );
};

export default Histogram;
