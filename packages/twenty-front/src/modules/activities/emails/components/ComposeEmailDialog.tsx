import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components';
import {
  IconMail,
  IconPaperclip,
  IconSend,
  IconTrash,
  IconX,
} from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { Dialog } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { EmailComposerFields } from '@/activities/emails/components/EmailComposerFields';
import { COMPOSE_EMAIL_DIALOG_ID } from '@/activities/emails/constants/ComposeEmailDialogId';
import { useAttachEmailFiles } from '@/activities/emails/hooks/useAttachEmailFiles';
import { useEmailComposerState } from '@/activities/emails/hooks/useEmailComposerState';
import {
  type ComposeEmailDialogDraft,
  composeEmailDialogState,
} from '@/activities/emails/states/composeEmailDialogState';
import { DialogInstance } from '@/ui/layout/dialog/components/DialogInstance';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledHeader = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[2]};
  height: 48px;
  padding: 0 ${themeCssVariables.spacing[2]} 0 ${themeCssVariables.spacing[4]};
`;

const StyledTitle = styled.span`
  flex: 1;
`;

const StyledContent = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
`;

const StyledFooter = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border-top: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: flex-end;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
`;

type ComposeEmailDialogContentProps = {
  draft: ComposeEmailDialogDraft;
  onClose: () => void;
};

const ComposeEmailDialogContent = ({
  draft,
  onClose,
}: ComposeEmailDialogContentProps) => {
  const { t } = useLingui();
  const composerState = useEmailComposerState({
    connectedAccountId: draft.connectedAccountId,
    defaultTo: draft.defaultTo,
    onSent: onClose,
  });

  const { openAttachmentPicker, isUploadingAttachments } = useAttachEmailFiles({
    onFilesAttached: composerState.setFiles,
  });

  const canSend = composerState.canSend && !isUploadingAttachments;

  return (
    <>
      <StyledHeader>
        <IconMail size={16} color={themeCssVariables.font.color.tertiary} />
        <StyledTitle>{t`Compose email`}</StyledTitle>
        <IconButton
          size="sm"
          variant="ghost"
          aria-label={t`Close`}
          onClick={onClose}
        >
          <IconX />
        </IconButton>
      </StyledHeader>
      <StyledContent>
        <EmailComposerFields composerState={composerState} />
      </StyledContent>
      <StyledFooter>
        <IconButton
          size="sm"
          variant="outline"
          aria-label={t`Discard`}
          onClick={onClose}
        >
          <IconTrash />
        </IconButton>
        <IconButton
          size="sm"
          variant="outline"
          aria-label={t`Attach files`}
          onClick={openAttachmentPicker}
        >
          <IconPaperclip />
        </IconButton>
        <Button
          size="sm"
          startIcon={<IconSend />}
          onClick={composerState.handleSend}
          disabled={!canSend}
          variant="solid"
          color="accent"
        >
          {composerState.recipientCount > 1
            ? t`Send to ${composerState.recipientCount} recipients`
            : t`Send`}
        </Button>
      </StyledFooter>
    </>
  );
};

export const ComposeEmailDialog = () => {
  const { t } = useLingui();
  const { closeDialog } = useDialog();
  const composeEmailDialog = useAtomStateValue(composeEmailDialogState);

  const handleClose = useCallback(() => {
    closeDialog(COMPOSE_EMAIL_DIALOG_ID);
  }, [closeDialog]);

  return (
    <DialogInstance
      dialogId={COMPOSE_EMAIL_DIALOG_ID}
      dismissible
      renderInDocumentBody
    >
      {({ container, backdrop, viewportProps, onKeyDown }) => (
        <Dialog.Popup
          {...{ container, backdrop, viewportProps, onKeyDown }}
          size="lg"
          aria-label={t`Compose email`}
          data-globally-prevent-click-outside
          style={{
            blockSize: 'min(680px, calc(100dvh - 64px))',
            inlineSize: 'min(860px, 100%)',
            overflow: 'hidden',
          }}
        >
          {isDefined(composeEmailDialog) && (
            <ComposeEmailDialogContent
              draft={composeEmailDialog}
              onClose={handleClose}
            />
          )}
        </Dialog.Popup>
      )}
    </DialogInstance>
  );
};
