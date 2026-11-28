import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export type ComposeEmailDialogDraft = {
  connectedAccountId: string;
  defaultTo: string;
};

export const composeEmailDialogState =
  createAtomState<ComposeEmailDialogDraft | null>({
    key: 'activities/composeEmailDialogState',
    defaultValue: null,
  });
