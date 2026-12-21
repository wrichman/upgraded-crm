import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath, CoreObjectNameSingular } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { IconArrowDown, IconArrowUp, IconSearch } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Dialog } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { QUICK_SEARCH_DIALOG_ID } from '@/quick-search/constants/QuickSearchDialogId';
import { useQuickSearchActions } from '@/quick-search/hooks/useQuickSearchActions';
import { useQuickSearchRecords } from '@/quick-search/hooks/useQuickSearchRecords';
import { type QuickSearchItem } from '@/quick-search/types/QuickSearchItem';
import { useOpenAskAiPageInSidePanel } from '@/side-panel/hooks/useOpenAskAiPageInSidePanel';
import { useOpenRecordInSidePanel } from '@/side-panel/hooks/useOpenRecordInSidePanel';
import { SidePanelSearchRecordPreviewCard } from '@/side-panel/pages/search/components/SidePanelSearchRecordPreviewCard';
import { SIDE_PANEL_SEARCH_RECORD_PREVIEW_WIDTH } from '@/side-panel/pages/search/constants/SidePanelSearchRecordPreviewWidth';
import { DialogInstance } from '@/ui/layout/dialog/components/DialogInstance';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useIsMobile } from '@/ui/utilities/responsive/hooks/useIsMobile';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const SIDE_PANEL_OBJECTS: string[] = [
  CoreObjectNameSingular.Task,
  CoreObjectNameSingular.Note,
];

const StyledSearchBar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[2]};
  height: 52px;
  padding: 0 ${themeCssVariables.spacing[4]};
`;

const StyledSearchInput = styled.input`
  background: transparent;
  border: none;
  color: ${themeCssVariables.font.color.primary};
  flex: 1;
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.lg};
  min-width: 0;
  outline: none;

  &::placeholder {
    color: ${themeCssVariables.font.color.light};
  }
`;

const StyledHint = styled.button`
  align-items: center;
  background: transparent;
  border: none;
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: flex;
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[1]};

  &:hover {
    color: ${themeCssVariables.font.color.secondary};
  }
`;

const StyledKey = styled.kbd`
  align-items: center;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  box-shadow: 0 1px 0 ${themeCssVariables.border.color.medium};
  color: ${themeCssVariables.font.color.tertiary};
  display: inline-flex;
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.xs};
  height: 18px;
  justify-content: center;
  min-width: 18px;
  padding: 0 4px;
`;

const StyledBody = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
`;

const StyledList = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledGroupHeading = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[2]}
    ${themeCssVariables.spacing[1]};
`;

const StyledItem = styled.div<{ isActive: boolean }>`
  align-items: center;
  background: ${({ isActive }) =>
    isActive ? themeCssVariables.background.transparent.light : 'transparent'};
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.primary};
  cursor: pointer;
  display: flex;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  height: 36px;
  padding: 0 ${themeCssVariables.spacing[2]};
`;

const StyledItemIcon = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex-shrink: 0;
  height: 22px;
  justify-content: center;
  width: 22px;
`;

const StyledItemLabel = styled.span`
  flex-shrink: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledItemDescription = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  flex: 1;
  font-size: ${themeCssVariables.font.size.sm};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledTypePill = styled.span`
  background: ${themeCssVariables.accent.tertiary};
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.accent.accent11};
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.medium};
  margin-left: auto;
  padding: 2px 6px;
`;

const StyledPreview = styled.div`
  border-left: 1px solid ${themeCssVariables.border.color.light};
  flex-shrink: 0;
  overflow-y: auto;
  width: ${SIDE_PANEL_SEARCH_RECORD_PREVIEW_WIDTH}px;
`;

const StyledEmptyState = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[6]} ${themeCssVariables.spacing[2]};
  text-align: center;
`;

const StyledFooter = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border-top: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
  height: 48px;
  padding: 0 ${themeCssVariables.spacing[3]};
`;

const StyledPrimaryButton = styled.button`
  align-items: center;
  background: ${themeCssVariables.accent.accent9};
  border: none;
  border-radius: ${themeCssVariables.border.radius.md};
  color: ${themeCssVariables.font.color.inverted};
  cursor: pointer;
  display: flex;
  font-family: inherit;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[2]};
  height: 30px;
  margin-left: auto;
  padding: 0 ${themeCssVariables.spacing[2]} 0 ${themeCssVariables.spacing[3]};

  &:hover {
    background: ${themeCssVariables.accent.accent10};
  }

  &:disabled {
    cursor: default;
    opacity: 0.5;
  }
`;

const StyledPrimaryButtonKey = styled.span`
  background: ${themeCssVariables.background.transparent.secondary};
  border-radius: ${themeCssVariables.border.radius.sm};
  font-size: ${themeCssVariables.font.size.xs};
  padding: 1px 5px;
`;

const getQuickSearchItemElementId = (itemId: string) =>
  `quick-search-item-${itemId}`;

type QuickSearchContentProps = {
  onClose: () => void;
};

const QuickSearchContent = ({ onClose }: QuickSearchContentProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { openRecordInSidePanel } = useOpenRecordInSidePanel();
  const { openAskAiPage } = useOpenAskAiPageInSidePanel();
  const [searchInput, setSearchInput] = useState('');
  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  const { recordItems, loading } = useQuickSearchRecords(searchInput);
  const actionItems = useQuickSearchActions({
    searchInput,
    onBeforeRun: onClose,
  });

  const isSearching = searchInput.trim() !== '';
  const items = [...recordItems, ...actionItems];
  const activeItem =
    items.find((item) => item.id === activeItemId) ?? items[0] ?? null;

  const runItem = (item: QuickSearchItem) => {
    if (item.kind === 'action') {
      item.run();
      return;
    }

    onClose();

    if (SIDE_PANEL_OBJECTS.includes(item.objectNameSingular)) {
      openRecordInSidePanel({
        recordId: item.recordId,
        objectNameSingular: item.objectNameSingular as CoreObjectNameSingular,
      });
      return;
    }

    navigate(
      getAppPath(AppPath.RecordShowPage, {
        objectNameSingular: item.objectNameSingular,
        objectRecordId: item.recordId,
      }),
    );
  };

  const moveActiveItem = (offset: number) => {
    if (items.length === 0) {
      return;
    }

    const currentIndex = isDefined(activeItem) ? items.indexOf(activeItem) : -1;
    const nextIndex = (currentIndex + offset + items.length) % items.length;
    const nextItem = items[nextIndex];

    setActiveItemId(nextItem.id);
    document
      .getElementById(getQuickSearchItemElementId(nextItem.id))
      ?.scrollIntoView({ block: 'nearest' });
  };

  const openAskAi = () => {
    onClose();
    openAskAiPage({ resetNavigationStack: true });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActiveItem(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActiveItem(-1);
    } else if (event.key === 'Enter' && isDefined(activeItem)) {
      event.preventDefault();
      runItem(activeItem);
    } else if (event.key === 'Tab' && !event.shiftKey) {
      event.preventDefault();
      openAskAi();
    }
  };

  const renderItem = (item: QuickSearchItem) => (
    <StyledItem
      key={item.id}
      id={getQuickSearchItemElementId(item.id)}
      role="option"
      aria-selected={item.id === activeItem?.id}
      isActive={item.id === activeItem?.id}
      onMouseMove={() => {
        if (item.id !== activeItem?.id) {
          setActiveItemId(item.id);
        }
      }}
      onClick={() => runItem(item)}
    >
      {item.kind === 'record' ? (
        <>
          <Avatar
            size="md"
            shape={item.avatarShape}
            src={getAbsoluteImageUrl(item.imageUrl)}
            colorSeed={item.recordId}
            name={item.label}
          />
          <StyledItemLabel>{item.label}</StyledItemLabel>
          <StyledTypePill>{item.objectLabel}</StyledTypePill>
        </>
      ) : (
        <>
          <StyledItemIcon>
            <item.Icon size={14} />
          </StyledItemIcon>
          <StyledItemLabel>{item.label}</StyledItemLabel>
          {isDefined(item.description) && (
            <StyledItemDescription>{item.description}</StyledItemDescription>
          )}
        </>
      )}
    </StyledItem>
  );

  const actionGroups = actionItems.reduce<Record<string, QuickSearchItem[]>>(
    (groups, item) => {
      const group = item.kind === 'action' ? item.group : '';
      groups[group] = [...(groups[group] ?? []), item];
      return groups;
    },
    {},
  );

  const shouldShowPreview =
    !isMobile && isDefined(activeItem) && activeItem.kind === 'record';
  const primaryLabel =
    activeItem?.kind === 'record' ? t`Open record` : t`Run action`;

  return (
    <>
      <StyledSearchBar>
        <IconSearch size={18} color={themeCssVariables.font.color.tertiary} />
        <StyledSearchInput
          autoFocus
          value={searchInput}
          placeholder={t`Search people, companies and actions...`}
          aria-label={t`Search`}
          role="combobox"
          aria-expanded
          onChange={(event) => {
            setSearchInput(event.target.value);
            setActiveItemId(null);
          }}
          onKeyDown={handleKeyDown}
        />
        <StyledHint type="button" onClick={openAskAi}>
          {t`Ask AI`}
          <StyledKey>{t`Tab`}</StyledKey>
        </StyledHint>
      </StyledSearchBar>

      <StyledBody>
        <StyledList role="listbox">
          {isSearching && (
            <>
              <StyledGroupHeading>{t`Records`}</StyledGroupHeading>
              {recordItems.map(renderItem)}
              {recordItems.length === 0 && (
                <StyledEmptyState>
                  {loading
                    ? t`Searching...`
                    : t`No people or companies match "${searchInput.trim()}"`}
                </StyledEmptyState>
              )}
            </>
          )}
          {Object.entries(actionGroups).map(([group, groupItems]) => (
            <div key={group}>
              <StyledGroupHeading>{group}</StyledGroupHeading>
              {groupItems.map(renderItem)}
            </div>
          ))}
        </StyledList>

        {shouldShowPreview && (
          <StyledPreview>
            <SidePanelSearchRecordPreviewCard
              key={activeItem.recordId}
              objectNameSingular={activeItem.objectNameSingular}
              recordId={activeItem.recordId}
              label={activeItem.label}
              isEditable
            />
          </StyledPreview>
        )}
      </StyledBody>

      <StyledFooter>
        <StyledKey>
          <IconArrowUp size={12} />
        </StyledKey>
        <StyledKey>
          <IconArrowDown size={12} />
        </StyledKey>
        {t`Navigate`}
        <StyledKey>{t`esc`}</StyledKey>
        {t`Close`}
        <StyledPrimaryButton
          type="button"
          disabled={!isDefined(activeItem)}
          onClick={() => {
            if (isDefined(activeItem)) {
              runItem(activeItem);
            }
          }}
        >
          {primaryLabel}
          <StyledPrimaryButtonKey>↵</StyledPrimaryButtonKey>
        </StyledPrimaryButton>
      </StyledFooter>
    </>
  );
};

export const QuickSearchDialog = () => {
  const { t } = useLingui();
  const { closeDialog } = useDialog();

  const handleClose = useCallback(() => {
    closeDialog(QUICK_SEARCH_DIALOG_ID);
  }, [closeDialog]);

  return (
    <DialogInstance
      dialogId={QUICK_SEARCH_DIALOG_ID}
      dismissible
      renderInDocumentBody
    >
      {({ container, backdrop, viewportProps, onKeyDown }) => (
        <Dialog.Popup
          {...{ container, backdrop, viewportProps, onKeyDown }}
          size="lg"
          aria-label={t`Quick search`}
          style={{
            alignSelf: 'flex-start',
            blockSize: 'min(520px, calc(100dvh - 160px))',
            borderRadius: 'var(--t-border-radius-md)',
            inlineSize: 'min(820px, 100%)',
            marginBlockStart: '12dvh',
            overflow: 'hidden',
          }}
        >
          <QuickSearchContent onClose={handleClose} />
        </Dialog.Popup>
      )}
    </DialogInstance>
  );
};
