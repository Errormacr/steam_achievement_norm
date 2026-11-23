import React from 'react';
import { useTranslation } from 'react-i18next';
import '../styles/scss/Histogram.scss';

export const CHART_WINDOW_SIZE = 30;

interface ChartRangeSliderProps {
  start: number;
  max: number;
  firstLabel: string | number;
  lastLabel: string | number;
  onChange: (start: number) => void;
}

export function ChartRangeSlider ({ start, max, firstLabel, lastLabel, onChange }: Readonly<ChartRangeSliderProps>) {
  const { t } = useTranslation();
  if (max <= 0) return null;

  const style = { '--histogram-position': `${start * 100 / max}%` } as React.CSSProperties;
  return (
    <div className="histogram-slider">
      <span>{firstLabel}</span>
      <input
        className="histogram-slider-range"
        type="range"
        min={0}
        max={max}
        value={start}
        onChange={event => onChange(event.currentTarget.valueAsNumber)}
        aria-label={t('statsRangeSlider')}
        aria-valuetext={`${firstLabel} – ${lastLabel}`}
        style={style}
      />
      <span>{lastLabel}</span>
    </div>
  );
}
