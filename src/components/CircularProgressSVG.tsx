import React from 'react';
import { useTranslation } from 'react-i18next';
import '../styles/scss/CircularProgress.scss';

interface CircularProgressSVGProps {
  percent: number;
  size: number;
  strokeWidth: number;
}

const CircularProgressSVG: React.FC<CircularProgressSVGProps> = ({ percent, size, strokeWidth }) => {
  const { i18n } = useTranslation();
  const progress = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
  const locale = i18n.language === 'russian' ? 'ru' : 'en';
  const label = `${progress.toLocaleString(locale, { maximumFractionDigits: 2 })}%`;
  const center = size / 2;
  const circle = { r: (size - strokeWidth) / 2, cx: center, cy: center, strokeWidth, fill: 'none' };

  return (
    <svg className="circular-progress" role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle {...circle} stroke="var(--ui-line)" />
      <circle
        {...circle}
        className="circular-progress__value"
        pathLength={100}
        stroke="var(--ui-accent)"
        strokeDasharray="100"
        strokeDashoffset={100 - progress}
        transform={`rotate(-90 ${center} ${center})`}
      />
      <text x={center} y={center} textAnchor="middle" dominantBaseline="central" fontSize={size * .23} fill="var(--ui-fg)">
        {label}
      </text>
    </svg>
  );
};

export default CircularProgressSVG;
