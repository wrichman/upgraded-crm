import { createPortal } from 'react-dom';
import { useContext, useMemo } from 'react';

import { useFirstConnectedAccount } from '@/activities/emails/hooks/useFirstConnectedAccount';
import { useOpenComposeEmailDialog } from '@/activities/emails/hooks/useOpenComposeEmailDialog';
import { COMMAND_MENU_DROPDOWN_CLICK_OUTSIDE_ID } from '@/command-menu-item/constants/CommandMenuDropdownClickOutsideId';
import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { CommandMenuContextProvider } from '@/command-menu-item/contexts/CommandMenuContextProvider';
import { useCommandMenuItemDisplay } from '@/command-menu-item/display/hooks/useCommandMenuItemDisplay';
import { resolveCommandMenuItemSection } from '@/command-menu-item/utils/resolveCommandMenuItemSection';
import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { type CommandMenuItemDefinition } from '@/command-menu-item/types/CommandMenuItemDefinition';
import { useFindManyRecordsSelectedInContextStore } from '@/context-store/hooks/useFindManyRecordsSelectedInContextStore';
import { contextStoreNumberOfSelectedRecordsComponentState } from '@/context-store/states/contextStoreNumberOfSelectedRecordsComponentState';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useResetRecordIndexSelection } from '@/object-record/record-index/hooks/useResetRecordIndexSelection';
import { postUpgradedEnrich } from '@/object-record/upgraded-enrich/postUpgradedEnrich';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { styled } from '@linaria/react';
import { t } from '@lingui/core/macro';
import { CoreObjectNameSingular, SettingsPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components';
import {
  IconChevronDown,
  IconMail,
  IconBroadcast,
  IconPlaylistAdd,
  IconSend,
  IconWand,
  IconX,
} from 'twenty-ui/icon';
import { Menu } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import { EngineComponentKey } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

const PEOPLE_ACTION_LIMIT = 200;

type SelectedPerson = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
};

const StyledBar = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: 12px;
  bottom: 24px;
  box-shadow: ${themeCssVariables.boxShadow.strong};
  corner-shape: round;
  display: flex;
  gap: 6px;
  left: 50%;
  max-width: calc(100vw - 32px);
  overflow-x: auto;
  padding: 6px;
  position: fixed;
  transform: translateX(-50%);
  z-index: 30;
`;

const StyledCount = styled.div`
  align-items: center;
  border: 1px dashed ${themeCssVariables.border.color.strong};
  border-radius: 8px;
  color: ${themeCssVariables.font.color.secondary};
  corner-shape: round;
  display: flex;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.md};
  gap: 6px;
  height: 30px;
  padding: 0 4px 0 6px;
  white-space: nowrap;
`;

const StyledCountBadge = styled.span`
  align-items: center;
  background: ${themeCssVariables.accent.accent9};
  border-radius: 999px;
  color: ${themeCssVariables.font.color.inverted};
  display: inline-flex;
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  height: 20px;
  justify-content: center;
  min-width: 20px;
  padding: 0 6px;
`;

const StyledClearButton = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: flex;
  height: 22px;
  justify-content: center;
  padding: 0;
  width: 22px;

  &:hover {
    background: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.primary};
  }
`;

const StyledAction = styled.button`
  align-items: center;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: 8px;
  color: ${themeCssVariables.font.color.primary};
  corner-shape: round;
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  transition:
    background 0.12s ease,
    border-color 0.12s ease;
  white-space: nowrap;

  svg {
    color: ${themeCssVariables.font.color.secondary};
  }

  &:hover,
  &[data-popup-open] {
    background: ${themeCssVariables.background.secondary};
    border-color: ${themeCssVariables.border.color.strong};
  }

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }
`;

const readText = (value: unknown) =>
  typeof value === 'string' ? value.trim() : '';

const readSelectedPerson = (
  record: Record<string, unknown>,
): SelectedPerson | null => {
  const id = readText(record.id);

  if (!id) {
    return null;
  }

  const emails = record.emails;
  const email =
    emails !== null && typeof emails === 'object'
      ? readText((emails as { primaryEmail?: unknown }).primaryEmail)
      : '';
  const name = record.name;
  const firstName =
    name !== null && typeof name === 'object'
      ? readText((name as { firstName?: unknown }).firstName)
      : '';
  const lastName =
    name !== null && typeof name === 'object'
      ? readText((name as { lastName?: unknown }).lastName)
      : '';

  return { id, email, firstName, lastName };
};

const parentOrigin = () => {
  try {
    if (document.referrer) {
      return new URL(document.referrer).origin;
    }
  } catch {
    return '*';
  }

  return '*';
};

const postPeopleAction = (
  action: 'add-to-list' | 'enroll-sequence' | 'send-newsletter',
  people: SelectedPerson[],
  truncated: boolean,
) => {
  const withEmail = people.filter((person) => person.email.includes('@'));

  window.parent.postMessage(
    {
      source: 'upgraded-crm',
      type: 'people-selection-action',
      action,
      truncated,
      people: withEmail,
    },
    parentOrigin(),
  );
};

const MoreCommandItem = ({ item }: { item: CommandMenuItemDefinition }) => {
  const { Icon, label, handleClick, disabled } =
    useCommandMenuItemDisplay(item);
  const isDanger =
    item.engineComponentKey === EngineComponentKey.DELETE_RECORDS;

  return (
    <Menu.Item
      color={isDanger ? 'danger' : 'neutral'}
      disabled={disabled}
      startIcon={<Icon />}
      onClick={() => {
        void handleClick();
      }}
    >
      {label}
    </Menu.Item>
  );
};

const PeopleSelectionActionBarContent = ({
  count,
  onClear,
}: {
  count: number;
  onClear: () => void;
}) => {
  const { formatNumber } = useNumberFormat();
  const { enqueueToast } = useToast();
  const { commandMenuItems } = useContext(CommandMenuContext);
  const { connectedAccountId, loading: connectedAccountLoading } =
    useFirstConnectedAccount();
  const { openComposeEmailDialog } = useOpenComposeEmailDialog();
  const navigateSettings = useNavigateSettings();
  const { records, totalCount } = useFindManyRecordsSelectedInContextStore({
    limit: PEOPLE_ACTION_LIMIT,
    recordGqlFields: {
      id: true,
      name: { firstName: true, lastName: true },
      emails: { primaryEmail: true },
    },
  });

  const people = useMemo(
    () =>
      records
        .map((record) => readSelectedPerson(record as Record<string, unknown>))
        .filter(isDefined),
    [records],
  );
  const truncated = (totalCount ?? people.length) > people.length;

  const moreItems = commandMenuItems.filter(
    (item) =>
      item.engineComponentKey !== EngineComponentKey.COMPOSE_EMAIL &&
      resolveCommandMenuItemSection(item) === 'SELECTION',
  );

  const runPeopleAction = (
    action: 'add-to-list' | 'enroll-sequence' | 'send-newsletter',
  ) => {
    postPeopleAction(action, people, truncated);
  };

  const sendEmail = () => {
    if (!isDefined(connectedAccountId)) {
      navigateSettings(SettingsPath.NewAccount);
      return;
    }

    const emails = people
      .map((person) => person.email)
      .filter((email) => email.includes('@'));

    if (emails.length === 0) {
      enqueueToast({
        variant: 'warning',
        children: t`None of the selected people have an email address.`,
      });
      return;
    }

    if (truncated) {
      enqueueToast({
        variant: 'warning',
        children: t`Only the first ${PEOPLE_ACTION_LIMIT} selected people were added.`,
      });
    }

    openComposeEmailDialog({
      connectedAccountId,
      defaultTo: emails.join(', '),
    });
  };

  const enrichSelected = () => {
    const ids = records
      .map((record) => (typeof record.id === 'string' ? record.id : ''))
      .filter(Boolean);
    if (ids.length === 0) {
      enqueueToast({
        variant: 'warning',
        children: t`Select at least one person.`,
      });
      return;
    }
    const posted = postUpgradedEnrich({
      object: 'person',
      ids,
      scope: 'record',
      truncated,
      totalCount: totalCount ?? count,
    });
    if (!posted) {
      enqueueToast({
        variant: 'warning',
        children: t`Open the CRM from Labs to enrich the selected people.`,
      });
    }
  };

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <StyledBar data-click-outside-id={COMMAND_MENU_DROPDOWN_CLICK_OUTSIDE_ID}>
      <StyledCount>
        <StyledCountBadge>{formatNumber(count)}</StyledCountBadge>
        {t`Selected`}
        <StyledClearButton
          type="button"
          onClick={onClear}
          aria-label={t`Clear selection`}
        >
          <IconX size={14} />
        </StyledClearButton>
      </StyledCount>
      <StyledAction type="button" onClick={enrichSelected}>
        <IconWand size={16} />
        {t`Enrich`}
      </StyledAction>
      <StyledAction
        type="button"
        onClick={() => runPeopleAction('add-to-list')}
      >
        <IconPlaylistAdd size={16} />
        {t`Add to list`}
      </StyledAction>
      <StyledAction
        type="button"
        disabled={connectedAccountLoading}
        onClick={sendEmail}
      >
        <IconMail size={16} />
        {t`Send email`}
      </StyledAction>
      <StyledAction
        type="button"
        onClick={() => runPeopleAction('enroll-sequence')}
      >
        <IconSend size={16} />
        {t`Enroll in sequence`}
      </StyledAction>
      <Menu.Root>
        <Menu.Trigger render={<StyledAction type="button" />}>
          {t`More`}
          <IconChevronDown size={14} />
        </Menu.Trigger>
        <Menu.Popup
          side="top"
          align="end"
          sideOffset={10}
          data-click-outside-id={COMMAND_MENU_DROPDOWN_CLICK_OUTSIDE_ID}
        >
          <Menu.Item
            startIcon={<IconBroadcast />}
            onClick={() => runPeopleAction('send-newsletter')}
          >
            {t`Send newsletter`}
          </Menu.Item>
          {moreItems.length > 0 && <Menu.Separator />}
          {moreItems.map((item) => (
            <MoreCommandItem key={item.id} item={item} />
          ))}
        </Menu.Popup>
      </Menu.Root>
    </StyledBar>,
    document.body,
  );
};

export const PeopleSelectionActionBar = () => {
  const workspaceSurface = useWorkspaceSurface();
  const { objectNameSingular } = useRecordIndexContextOrThrow();
  const contextStoreNumberOfSelectedRecords = useAtomComponentStateValue(
    contextStoreNumberOfSelectedRecordsComponentState,
  );
  const { resetRecordIndexSelection } = useResetRecordIndexSelection();

  const visible =
    workspaceSurface.type === 'main' &&
    objectNameSingular === CoreObjectNameSingular.Person &&
    contextStoreNumberOfSelectedRecords > 0;

  if (!visible) {
    return null;
  }

  return (
    <CommandMenuContextProvider
      displayType="button"
      containerType={CommandMenuItemContainerType.IndexPageHeader}
    >
      <PeopleSelectionActionBarContent
        count={contextStoreNumberOfSelectedRecords}
        onClear={resetRecordIndexSelection}
      />
    </CommandMenuContextProvider>
  );
};
