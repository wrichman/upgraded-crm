import { useCallback } from 'react';

import { COMPOSE_EMAIL_DIALOG_ID } from '@/activities/emails/constants/ComposeEmailDialogId';
import {
  type ComposeEmailDialogDraft,
  composeEmailDialogState,
} from '@/activities/emails/states/composeEmailDialogState';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

export const useOpenComposeEmailDialog = () => {
  const { openDialog } = useDialog();
  const setComposeEmailDialog = useSetAtomState(composeEmailDialogState);

  const openComposeEmailDialog = useCallback(
    (draft: ComposeEmailDialogDraft) => {
      setComposeEmailDialog(draft);
      openDialog(COMPOSE_EMAIL_DIALOG_ID);
    },
    [openDialog, setComposeEmailDialog],
  );

  return { openComposeEmailDialog };
};
