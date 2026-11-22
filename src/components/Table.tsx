import React from 'react';
import { useTranslation } from 'react-i18next';
import '../styles/scss/Table.scss';
import { AchievmentsFromView } from '../types';
import { AchievementRow } from './AchievementRow';

interface TableProps {
  achievements: AchievmentsFromView[];
  all: boolean;
  selectedSort: string | null;
  descending: boolean;
  onSort: (value: string) => void;
  lastElementRef: (node: HTMLTableRowElement | null) => void;
}

const Table: React.FC<TableProps> = ({ achievements, all, selectedSort, descending, onSort, lastElementRef }) => {
  const { t } = useTranslation();
  const sortOptions = [
    { value: 'displayName', label: t('Name') },
    { value: 'description', label: t('Description') },
    { value: 'percent', label: t('PercentPlayer') },
    { value: 'unlockedDate', label: t('DataGain') }
  ];

  if (!all) sortOptions.unshift({ value: 'unlocked', label: t('Gained') });

  return (
    <div className="table-container achievement-table">
      <table aria-label={t('Ach')}>
        <thead>
          <tr>
            {all && <th scope="col" />}
            {sortOptions.map(({ value, label }) => {
              const active = selectedSort === value;
              return (
                <th
                  key={value}
                  scope="col"
                  aria-sort={active ? (descending ? 'descending' : 'ascending') : undefined}
                >
                  <button type="button" onClick={() => onSort(value)}>
                    {label}
                    {active && <span aria-hidden="true">{descending ? ' ↓' : ' ↑'}</span>}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {achievements.map((achievement, index) => (
            <AchievementRow
              key={`${achievement.appid}-${achievement.name}`}
              achievement={achievement}
              isLast={index === achievements.length - 1}
              lastElementRef={lastElementRef}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
