import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import '../styles/scss/DashboardWidgets.scss';

interface GameSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  allGames: string[];
  selectedGames: string[];
  onApply: (selected: string[]) => void;
}

export const GameSelectionModal: React.FC<GameSelectionModalProps> = ({
  isOpen,
  onClose,
  allGames,
  selectedGames,
  onApply,
}) => {
  const { t } = useTranslation();
  const [tempSelectedGames, setTempSelectedGames] = useState(selectedGames);
  const [searchQuery, setSearchQuery] = useState('');

  // Reset temp selection when modal is opened
  React.useEffect(() => {
    if (isOpen) {
      setTempSelectedGames(selectedGames);
      setSearchQuery('');
    }
  }, [isOpen, selectedGames]);

  const filteredGames = useMemo(() => {
    return allGames.filter(gameName => gameName.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [allGames, searchQuery]);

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
      open={isOpen}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="select-games-title"
    >
      <DialogTitle id="select-games-title">{t('selectGames')}</DialogTitle>
      <DialogContent>
          <input
            autoFocus
            type="text"
            placeholder={t('SearchGames')}
            aria-label={t('SearchGames')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="selection-modal__search"
          />
          <div className="selection-modal__actions">
            <button type="button" className="stats-control" onClick={handleSelectAllFiltered} id="select-all-filtered">
              {t('selectAllVisible')}
            </button>
            <button type="button" className="stats-control" onClick={handleDeselectAllFiltered} id="deselect-all-filtered">
              {t('deselectAllVisible')}
            </button>
          </div>
          <div className="selection-modal__options">
            {filteredGames.map(gameName => (
              <label key={gameName} className="selection-modal__option">
                <input
                  type="checkbox"
                  checked={tempSelectedGames.includes(gameName)}
                  onChange={() => handleTempGameSelection(gameName)}
                />
                {gameName}
              </label>
            ))}
          </div>
      </DialogContent>
      <DialogActions>
        <button type="button" className="stats-control" onClick={onClose} id="cancel-selection">{t('cancel')}</button>
        <button type="button" className="stats-control stats-control--accent" onClick={handleApplySelection} id="apply-selection">{t('apply')}</button>
      </DialogActions>
    </Dialog>
  );
};
