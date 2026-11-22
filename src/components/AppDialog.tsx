import React, { useId } from 'react';
import { Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useTranslation } from 'react-i18next';
import '../styles/scss/AppDialog.scss';

interface AppDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  busy?: boolean;
}

export default function AppDialog ({ open, onClose, title, children, actions, busy }: AppDialogProps) {
  const { t } = useTranslation();
  const titleId = useId();

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth={false}
      className="app-dialog"
    >
      <div aria-busy={busy || undefined}>
        <header className="app-dialog__header">
          <DialogTitle id={titleId}>{title}</DialogTitle>
          <IconButton type="button" aria-label={t('Close')} onClick={onClose} disabled={busy}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </header>
        <DialogContent className="app-dialog__content">
          {children}
        </DialogContent>
        {actions && <DialogActions className="app-dialog__actions">{actions}</DialogActions>}
      </div>
    </Dialog>
  );
}
