import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Box, Button, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { Refresh } from '@mui/icons-material';
import '../styles/scss/ActionBar.scss';

interface ActionBarProps {
  gameAppid: number;
  onUpdate: () => void;
  isUpdating: boolean;
  onToggleView: () => void;
  unlockedFilter: -1 | 0 | 1;
  onUnlockedFilterChange: (_: React.MouseEvent<HTMLElement>, value: string | null) => void;
}

const ActionBar: React.FC<ActionBarProps> = ({
  gameAppid,
  onUpdate,
  isUpdating,
  onToggleView,
  unlockedFilter,
  onUnlockedFilterChange
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <Box className="action-bar">
      <Box className="action-bar__buttons">
        <Button
          className="action-bar__button action-bar__button--update"
          variant="contained"
          startIcon={<Refresh />}
          onClick={onUpdate}
          disabled={isUpdating}
        >
          {t('Update')}
        </Button>
        <Button
          className="action-bar__button"
          variant="contained"
          onClick={() => {
            navigate(`/Stats/${gameAppid}`);
          }}
        >
          {t('GameStats')}
        </Button>
        <Button
          className="action-bar__button"
          variant="contained"
          onClick={onToggleView}
        >
          {t('SwitchTable')}
        </Button>
      </Box>

      <ToggleButtonGroup
        className="action-bar__toggle-group"
        aria-label={t('CompletedFilter')}
        exclusive
        value={String(unlockedFilter)}
        onChange={onUnlockedFilterChange}
        size="medium"
      >
        <ToggleButton value="-1">{t('AllAChInGameSort')}</ToggleButton>
        <ToggleButton value="1">{t('GainedAchSort')}</ToggleButton>
        <ToggleButton value="0">{t('NonGainedAchSort')}</ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );
};

export default ActionBar;
