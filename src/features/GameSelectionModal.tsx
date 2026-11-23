import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import '../styles/scss/DashboardWidgets.scss';

interface GameSelectionModalProps {
  onClose: () => void;
  allGames: string[];
  selectedGames: string[];
  onApply: (selected: string[]) => void;
}

export const GameSelectionModal: React.FC<GameSelectionModalProps> = ({
  onClose,
  allGames,
  selectedGames,
  onApply,
}) => {
  const { t } = useTranslation();
  const [tempSelectedGames, setTempSelectedGames] = useState(selectedGames);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);

  const available = new Set(allGames);
  const selected = new Set(tempSelectedGames);
  const term = searchQuery.trim().toLowerCase();
  const filteredGames = [...(onlySelected ? selected : available)]
    .filter(name => name.toLowerCase().includes(term))
    .sort((a, b) => a.localeCompare(b));

  const handleTempGameSelection = (gameName: string) => {
    setTempSelectedGames(prevSelected =>
      prevSelected.includes(gameName)
        ? prevSelected.filter(name => name !== gameName)
        : [...prevSelected, gameName]
    );
  };

  const handleApplySelection = () => {
    onApply(tempSelectedGames);
    onClose();
  };

  const handleSelectAllFiltered = () => {
    setTempSelectedGames(prev => [...new Set([...prev, ...filteredGames])]);
  };

  const handleDeselectAllFiltered = () => {
    setTempSelectedGames(prev => prev.filter(name => !filteredGames.includes(name)));
  };

  return (
    <Dialog
      className="selection-modal"
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="select-games-title"
    >
      <DialogTitle id="select-games-title">{t('selectGames')}</DialogTitle>
      <DialogContent className="selection-modal__content">
        <div className="selection-modal__toolbar">
          <input
            autoFocus
            type="search"
            placeholder={t('SearchGames')}
            aria-label={t('SearchGames')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="selection-modal__search"
          />
          <div className="selection-modal__tabs" role="group" aria-label={t('statsGameFilter')}>
            <button type="button" className="stats-control" aria-pressed={!onlySelected} onClick={() => setOnlySelected(false)}>
              {t('statsAvailableGames')} <span>{available.size}</span>
            </button>
            <button type="button" className="stats-control" aria-pressed={onlySelected} onClick={() => setOnlySelected(true)}>
              {t('statsSelectedGames')} <span>{selected.size}</span>
            </button>
          </div>
          <div className="selection-modal__actions">
            {!onlySelected && <button type="button" className="stats-control" onClick={handleSelectAllFiltered} id="select-all-filtered"
              disabled={!filteredGames.some(name => !selected.has(name))}>
              {t('selectAllVisible')}
            </button>}
            <button type="button" className="stats-control" onClick={handleDeselectAllFiltered} id="deselect-all-filtered"
              disabled={!filteredGames.some(name => selected.has(name))}>
              {t('deselectAllVisible')}
            </button>
          </div>
        </div>
        <div className="selection-modal__options">
          {filteredGames.length === 0 && <p role="status">{t('statsNoMatchingGames')}</p>}
          {filteredGames.map(gameName => (
              <label key={gameName} className="selection-modal__option">
                <input
                  type="checkbox"
                  checked={selected.has(gameName)}
                  onChange={() => handleTempGameSelection(gameName)}
                />
                <span>{gameName}{!available.has(gameName) && <small>{t('statsNoGameDataForPeriod')}</small>}</span>
              </label>
          ))}
        </div>
      </DialogContent>
      <DialogActions className="selection-modal__footer">
        <span role="status">{t('statsSelectionCount', { count: selected.size })}</span>
        <button type="button" className="stats-control" onClick={onClose} id="cancel-selection">{t('cancel')}</button>
        <button type="button" className="stats-control stats-control--accent" onClick={handleApplySelection} id="apply-selection">{t('apply')}</button>
      </DialogActions>
    </Dialog>
  );
};
