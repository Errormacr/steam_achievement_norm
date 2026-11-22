import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@mui/material';
import AppDialog from '../components/AppDialog';

interface UpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (type: string) => void;
}

const UpdateModal: React.FC<UpdateModalProps> = ({ isOpen, onClose, onUpdate }) => {
  const { t } = useTranslation();
  const options = [
    ['recent', 'updateRecent'],
    ['owned-played', 'updatePlayedOwned'],
    ['all', 'updateAll'],
    ['all-force', 'updateAllForce'],
    ['ach-percentage', 'updatePercentAch']
  ];

  return (
    <AppDialog open={isOpen} onClose={onClose} title={t('updateUserDataHeading')}>
      <div className="app-dialog__options">
        {options.map(([type, label], index) => (
          <Button key={type} variant={index === 0 ? 'contained' : 'outlined'} onClick={() => onUpdate(type)}>
            {t(label)}
          </Button>
        ))}
      </div>
    </AppDialog>
  );
};

export default UpdateModal;
