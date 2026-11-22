import React from 'react';
import { LineSeries, SliceTooltipProps } from '@nivo/line';

interface HistogramTooltipProps {
  slice: SliceTooltipProps<LineSeries>['slice'];
  xLabel: string;
  yLabel: string;
}

export const HistogramTooltip: React.FC<HistogramTooltipProps> = ({ slice, xLabel, yLabel }) => {
  return (
    <div className="histogram-tooltip">
      {slice.points.map(point => (
        <div key={point.id}>
          <div>{xLabel}: {point.data.xFormatted}</div>
          <div>
            {yLabel}: {point.data.yFormatted}
          </div>
        </div>
      ))}
    </div>
  );
};
