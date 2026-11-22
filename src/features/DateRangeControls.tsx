import React from 'react';
import { useTranslation } from 'react-i18next';
import '../styles/scss/DashboardWidgets.scss';

type DateUnit = 'day' | 'month' | 'year';
type DatePreset = 'month' | 'year' | '5years';

interface DateRangeControlsProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
}

function shiftDate(value: string, amount: number, unit: DateUnit): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  if (unit === 'day') {
    date.setUTCDate(date.getUTCDate() + amount);
  } else {
    const day = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + (unit === 'month' ? amount : amount * 12));
    const monthEnd = new Date(date);
    monthEnd.setUTCMonth(date.getUTCMonth() + 1, 0);
    date.setUTCDate(Math.min(day, monthEnd.getUTCDate()));
  }

  return date.toISOString().slice(0, 10);
}

export function getDateRange(preset: DatePreset) {
  const endDate = new Date().toISOString().slice(0, 10);
  const startDate = shiftDate(endDate, preset === '5years' ? -5 : -1, preset === 'month' ? 'month' : 'year');
  return { startDate, endDate };
}

const presets = [
  { id: 'month', label: 'month' },
  { id: 'year', label: 'year' },
  { id: '5years', label: '5 years' }
] as const;

const back = [
  { unit: 'year', label: 'shiftYearBack', icon: '‹‹‹' },
  { unit: 'month', label: 'shiftMonthBack', icon: '‹‹' },
  { unit: 'day', label: 'shiftDayBack', icon: '‹' }
] as const;

const forward = [
  { unit: 'day', label: 'shiftDayForward', icon: '›' },
  { unit: 'month', label: 'shiftMonthForward', icon: '››' },
  { unit: 'year', label: 'shiftYearForward', icon: '›››' }
] as const;

export const DateRangeControls: React.FC<DateRangeControlsProps> = ({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange
}) => {
  const { t } = useTranslation();
  const hasDates = Boolean(startDate && endDate);

  const shiftButtons = (buttons: typeof back | typeof forward, amount: -1 | 1) => (
    <div className="date-range-controls__shifts">
      {buttons.map(({ unit, label, icon }) => (
        <button
          type="button"
          className="stats-control stats-control--icon"
          id={`shift-${unit}-${amount < 0 ? 'back' : 'forward'}`}
          key={unit}
          title={t(label)}
          aria-label={t(label)}
          disabled={!hasDates}
          onClick={() => {
            onStartDateChange(shiftDate(startDate, amount, unit));
            onEndDateChange(shiftDate(endDate, amount, unit));
          }}
        >
          {icon}
        </button>
      ))}
    </div>
  );

  return (
    <div className="date-range-controls">
      <div className="date-range-controls__row">
        {presets.map(({ id, label }) => {
          const range = getDateRange(id);
          return (
            <button
              type="button"
              className="stats-control"
              id={`set-range-${id}`}
              key={id}
              aria-pressed={startDate === range.startDate && endDate === range.endDate}
              onClick={() => {
                onStartDateChange(range.startDate);
                onEndDateChange(range.endDate);
              }}
            >
              {t(label)}
            </button>
          );
        })}
      </div>
      <div className="date-range-controls__row">
        {shiftButtons(back, -1)}
        <div className="date-range-controls__fields">
          <label className="date-range-controls__field">
            <span>{t('from')}</span>
            <input type="date" id="startDate" value={startDate} max={endDate || undefined} onChange={e => onStartDateChange(e.target.value)} />
          </label>
          <label className="date-range-controls__field">
            <span>{t('to')}</span>
            <input type="date" id="endDate" value={endDate} min={startDate || undefined} onChange={e => onEndDateChange(e.target.value)} />
          </label>
        </div>
        {shiftButtons(forward, 1)}
      </div>
    </div>
  );
};
