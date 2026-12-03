import React, { useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Popover from '@mui/material/Popover';
import Search from '@mui/icons-material/Search';
import SwapVert from '@mui/icons-material/SwapVert';
import IdKeyInput from '../components/IdKeyInput';
import { AchievementFiltersState } from '../hooks/useAchievementFilters';
import { RARE_FILTER_OPTIONS, SORTING_OPTIONS } from '../constants/achFilters';
import { Dropdown } from '../components/Dropdown';
import { ResetButton } from '../components/ResetButton';

interface AchievementFilterBarProps {
  all?: boolean;
  filters: AchievementFiltersState;
  onFilterChange: (filters: AchievementFiltersState) => void;
  minPercent?: number;
  maxPercent?: number;
}

const handleFilterChange = (
  filters: AchievementFiltersState,
  onFilterChange: (filters: AchievementFiltersState) => void,
  updatedFilters: Partial<AchievementFiltersState>
) => {
  onFilterChange({ ...filters, ...updatedFilters });
};

const handleCompletionFilterChange = (
  filters: AchievementFiltersState,
  onFilterChange: (filters: AchievementFiltersState) => void,
  value: string
) => {
  handleFilterChange(filters, onFilterChange, {
    selectedCompletionFilterValue:
      filters.selectedCompletionFilterValue === value ? null : value
  });
};

const getSortingOptions = (all?: boolean) => {
  const options = [...SORTING_OPTIONS];
  if (!all && !options.some((option) => option.value === 'unlocked')) {
    options.push({ value: 'unlocked', label: 'Gained' });
  }
  return options;
};

const getRareFilterOptions = (minPercent: number, maxPercent: number) =>
  RARE_FILTER_OPTIONS.filter((filterValue) => {
    const [min, max] = filterValue.slice(7).split('-').map(Number);
    return minPercent <= min && maxPercent >= max;
  }).map((value) => ({ value, label: value }));

export const AchievementFilterBar: React.FC<AchievementFilterBarProps> = ({
  all,
  filters,
  onFilterChange,
  minPercent = 0,
  maxPercent = 100
}) => {
  const { t } = useTranslation();
  const [gameSearchAnchor, setGameSearchAnchor] = useState<HTMLButtonElement | null>(null);
  const gameSearchId = useId();
  const {
    searchQueryGameName,
    searchQueryAch,
    selectedValue,
    selectedCompletionFilterValue,
    desc
  } = filters;

  const sortingOptions = useMemo(() => getSortingOptions(all), [all]);
  const rareFilterOptions = useMemo(
    () => getRareFilterOptions(minPercent, maxPercent),
    [minPercent, maxPercent]
  );

  return (
    <div className="inputSortFilterContainerAch">
      <div className="achievement-filters__search">
        <Search aria-hidden="true" />
        <IdKeyInput
          placeholder={t('SearchAch')}
          value={searchQueryAch}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            handleFilterChange(filters, onFilterChange, { searchQueryAch: e.target.value })
          }
        />
      </div>
      {all && (
        <div className="achievement-filters__game">
          <button
            type="button"
            className="dropdown-button"
            aria-haspopup="dialog"
            aria-expanded={Boolean(gameSearchAnchor)}
            aria-controls={gameSearchAnchor ? gameSearchId : undefined}
            onClick={(event) => setGameSearchAnchor(event.currentTarget)}
          >
            <span>{searchQueryGameName || t('AllAChInGameSort')}</span>
          </button>
          <Popover
            open={Boolean(gameSearchAnchor)}
            anchorEl={gameSearchAnchor}
            onClose={() => setGameSearchAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            slotProps={{ paper: { className: 'achievement-filters__game-popover' } }}
          >
            <div id={gameSearchId} role="dialog" aria-label={t('SearchGames')} className="achievement-filters__game-search dropdown-container">
              <IdKeyInput
                placeholder={t('SearchGames')}
                value={searchQueryGameName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  handleFilterChange(filters, onFilterChange, { searchQueryGameName: e.target.value })
                }
              />
              {searchQueryGameName && <ResetButton onReset={() => handleFilterChange(filters, onFilterChange, { searchQueryGameName: '' })} />}
            </div>
          </Popover>
        </div>
      )}
      <div className="achievement-filters__rarity">
        <Dropdown
          options={rareFilterOptions}
          selectedValue={selectedCompletionFilterValue}
          onSelect={(value) => handleCompletionFilterChange(filters, onFilterChange, value)}
          buttonText="achievementRarityFilter"
          onReset={() =>
            handleFilterChange(filters, onFilterChange, { selectedCompletionFilterValue: null })
          }
        />
      </div>
      <div className="achievement-filters__sort">
        <Dropdown
          options={sortingOptions}
          selectedValue={selectedValue}
          onSelect={(value) => handleFilterChange(filters, onFilterChange, { selectedValue: value })}
          buttonText="SortBy"
        />
        <button
          className="arrows-container"
          type="button"
          aria-label={t('SortDirection')}
          aria-pressed={desc}
          title={t(desc ? 'GamesSortAscending' : 'GamesSortDescending')}
          onClick={() => handleFilterChange(filters, onFilterChange, { desc: !desc })}
        >
          <SwapVert aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
