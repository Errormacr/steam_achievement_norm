import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FaArrowDown, FaArrowUp } from 'react-icons/fa';
import IdKeyInput from '../components/IdKeyInput';
import { useClickOutside } from '../hooks/useClickOutside';
import { COMPLETION_FILTER_OPTIONS, SORTING_OPTIONS, TIME_FILTER_OPTIONS } from '../constants/gameFilters';
import { Filters } from '../types';
import { ResetButton } from '../components/ResetButton';

interface GameFilterBarProps {
  filters: {
    searchQuery: string;
    selectedValue: string | null;
    selectedTimeFilterValue: string | null;
    selectedCompletionFilterValue: string | null;
    desc: boolean;
  };
  onFilterChange: (filters: Filters) => void;
}

export function GameFilterBar ({ filters, onFilterChange }: Readonly<GameFilterBarProps>) {
  const { t, i18n } = useTranslation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [timeFilterDropdownOpen, setTimeFilterDropdownOpen] = useState(false);
  const [completedFilterDropdownOpen, setCompletedFilterDropdownOpen] = useState(false);

  const listRef = useClickOutside(() => setDropdownOpen(false));
  const filterTimeListRef = useClickOutside(() => setTimeFilterDropdownOpen(false));
  const filterCompletedListRef = useClickOutside(() => setCompletedFilterDropdownOpen(false));
  const playtime = new Intl.NumberFormat(i18n.language === 'russian' ? 'ru' : 'en', {
    style: 'unit', unit: 'hour', unitDisplay: 'long'
  });
  const playtimeLabel = (hours: string) => t('GamesMinimumPlaytime', { duration: playtime.format(Number(hours)) });
  const completionValue = filters.selectedCompletionFilterValue === 'Completed' ? 'percent99-100' : filters.selectedCompletionFilterValue;

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filters, searchQuery: e.target.value });
  };

  const handleItemClick = (value: string) => {
    onFilterChange({ ...filters, selectedValue: value });
    setDropdownOpen(false);
  };

  const handleTimeFilterItemClick = (value: string) => {
    onFilterChange({ ...filters, selectedTimeFilterValue: filters.selectedTimeFilterValue === value ? null : value });
    setTimeFilterDropdownOpen(false);
  };

  const handleCompletionFilterItemClick = (value: string) => {
    onFilterChange({ ...filters, selectedCompletionFilterValue: completionValue === value ? null : value });
    setCompletedFilterDropdownOpen(false);
  };

  const handleToggleArrows = () => {
    onFilterChange({ ...filters, desc: !filters.desc });
  };

  const selectedSortingOption = SORTING_OPTIONS.find((option) => option.value === filters.selectedValue);
  const selectedTimeFilterOption = TIME_FILTER_OPTIONS.find(option => option === filters.selectedTimeFilterValue);
  const selectedCompletionFilterOption = COMPLETION_FILTER_OPTIONS.find(option => option === completionValue);
  const sortDirectionLabel = t(filters.desc ? 'GamesSortAscending' : 'GamesSortDescending');

  return (
    <div className="gameFilterCont">
      <div className="inputSortFilterContainerGames">
        <IdKeyInput
          placeholder={t('SearchGames')}
          value={filters.searchQuery}
          onChange={handleSearchInputChange}
        />
        <div ref={listRef} className="dropdown-container">
          <button
            type="button"
            className="dropdown-button-light"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            aria-expanded={dropdownOpen}
          >
            {selectedSortingOption ? t(selectedSortingOption.label) : t('SortBy')}
          </button>

          {dropdownOpen && (
            <ul className="dropdown-list">
              {SORTING_OPTIONS.map((option) => (
                <li
                  key={option.value}
                  className={filters.selectedValue === option.value ? 'active' : ''}
                >
                  <button
                    type="button"
                    className={filters.selectedValue === option.value ? 'active' : ''}
                    onClick={() => handleItemClick(option.value)}
                  >
                    {t(option.label)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div ref={filterTimeListRef} className="dropdown-container">
          {filters.selectedTimeFilterValue != null && (
            <ResetButton
              onReset={() => onFilterChange({ ...filters, selectedTimeFilterValue: null })}
              label={t('GamesResetPlaytimeFilter')}
              className="cross"
            />
          )}
          <button
            type="button"
            className="dropdown-button-light"
            onClick={() => setTimeFilterDropdownOpen(!timeFilterDropdownOpen)}
            aria-expanded={timeFilterDropdownOpen}
          >
            {selectedTimeFilterOption ? playtimeLabel(selectedTimeFilterOption) : t('TimeFilter')}
          </button>
          {timeFilterDropdownOpen && (
            <ul className="dropdown-list">
              {TIME_FILTER_OPTIONS.map((hours) => (
                <li
                  key={hours}
                  className={filters.selectedTimeFilterValue === hours ? 'active' : ''}
                >
                  <button
                    type="button"
                    className={filters.selectedTimeFilterValue === hours ? 'active' : ''}
                    onClick={() => handleTimeFilterItemClick(hours)}
                  >
                    {playtimeLabel(hours)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div ref={filterCompletedListRef} className="dropdown-container">
          {filters.selectedCompletionFilterValue != null && (
            <ResetButton
              onReset={() => onFilterChange({ ...filters, selectedCompletionFilterValue: null })}
              label={t('GamesResetCompletionFilter')}
              className="cross"
            />
          )}
          <button
            type="button"
            className="dropdown-button-light"
            onClick={() => setCompletedFilterDropdownOpen(!completedFilterDropdownOpen)}
            aria-expanded={completedFilterDropdownOpen}
          >
            {selectedCompletionFilterOption ? t(selectedCompletionFilterOption) : t('GamesCompletionFilter')}
          </button>
          {completedFilterDropdownOpen && (
            <ul className="dropdown-list">
              {COMPLETION_FILTER_OPTIONS.map((filterValue) => (
                <li
                  key={filterValue}
                  className={completionValue === filterValue ? 'active' : ''}
                >
                  <button
                    type="button"
                    className={completionValue === filterValue ? 'active' : ''}
                    onClick={() => handleCompletionFilterItemClick(filterValue)}
                  >
                    {t(filterValue)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          type="button"
          className="arrows-container-light"
          onClick={handleToggleArrows}
          aria-label={sortDirectionLabel}
          title={sortDirectionLabel}
        >
          {filters.desc ? <FaArrowDown aria-hidden="true" /> : <FaArrowUp aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
