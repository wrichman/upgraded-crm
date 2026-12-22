import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { recordStoreIdentifierFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreIdentifierFamilySelector';
import { FieldWidgetShowMoreButton } from '@/page-layout/widgets/field/components/FieldWidgetShowMoreButton';
import { SidePanelSearchRecordPreviewEditableField } from '@/side-panel/pages/search/components/SidePanelSearchRecordPreviewEditableField';
import { SIDE_PANEL_SEARCH_RECORD_PREVIEW_MAX_COLLAPSED_FIELDS } from '@/side-panel/pages/search/constants/SidePanelSearchRecordPreviewMaxCollapsedFields';
import { SIDE_PANEL_SEARCH_RECORD_PREVIEW_WIDTH } from '@/side-panel/pages/search/constants/SidePanelSearchRecordPreviewWidth';
import { useSidePanelSearchRecordPreviewFields } from '@/side-panel/pages/search/hooks/useSidePanelSearchRecordPreviewFields';
import { useSidePanelSearchRecordPreviewRecord } from '@/side-panel/pages/search/hooks/useSidePanelSearchRecordPreviewRecord';
import { HeaderIdentifier } from '@/ui/layout/page/components/HeaderIdentifier';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { styled } from '@linaria/react';
import { useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledCard = styled.div`
  background: ${themeCssVariables.background.primary};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  width: ${SIDE_PANEL_SEARCH_RECORD_PREVIEW_WIDTH}px;
`;

const StyledHeader = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  display: flex;
  height: 40px;
  padding: 0 ${themeCssVariables.spacing[2]};
`;

const StyledTitleText = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledFieldList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  max-height: calc(50dvh / var(--t-zoom, 1));
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledShowMoreContainer = styled.div`
  display: flex;
`;

type QuickSearchRecordPreviewCardProps = {
  objectNameSingular: string;
  recordId: string;
  label: string;
};

export const QuickSearchRecordPreviewCard = ({
  objectNameSingular,
  recordId,
  label,
}: QuickSearchRecordPreviewCardProps) => {
  const { objectMetadataItem } = useObjectMetadataItem({ objectNameSingular });

  const [areAllFieldsVisible, setAreAllFieldsVisible] = useState(false);

  const { visibleFields, hiddenFields } =
    useSidePanelSearchRecordPreviewFields(objectMetadataItem);

  const { isRecordLoaded } = useSidePanelSearchRecordPreviewRecord({
    objectNameSingular,
    recordId,
  });

  const allowRequestsToTwentyIcons = useAtomStateValue(
    allowRequestsToTwentyIconsState,
  );

  const recordIdentifier = useAtomFamilySelectorValue(
    recordStoreIdentifierFamilySelector,
    { recordId, allowRequestsToTwentyIcons },
  );

  const collapsedFields = visibleFields.slice(
    0,
    SIDE_PANEL_SEARCH_RECORD_PREVIEW_MAX_COLLAPSED_FIELDS,
  );

  const displayedFields = areAllFieldsVisible
    ? [...visibleFields, ...hiddenFields]
    : collapsedFields;

  const remainingFieldCount =
    visibleFields.length + hiddenFields.length - collapsedFields.length;

  return (
    <StyledCard>
      <StyledHeader>
        <HeaderIdentifier
          avatar={{
            src: getAbsoluteImageUrl(recordIdentifier?.avatarUrl),
            name: recordIdentifier?.name ?? label,
            colorSeed: recordId,
            shape: recordIdentifier?.avatarShape ?? 'circle',
          }}
          title={
            <StyledTitleText>{recordIdentifier?.name ?? label}</StyledTitleText>
          }
        />
      </StyledHeader>

      <StyledFieldList>
        {displayedFields.map((fieldMetadataItem, index) => (
          <SidePanelSearchRecordPreviewEditableField
            key={fieldMetadataItem.id}
            objectMetadataItem={objectMetadataItem}
            fieldMetadataItem={fieldMetadataItem}
            recordId={recordId}
            position={index}
            loading={!isRecordLoaded}
          />
        ))}
        {!areAllFieldsVisible &&
          remainingFieldCount > 0 && (
            // Keeping focus on the search input so arrow keys still move through results
            <StyledShowMoreContainer
              onMouseDown={(event) => event.preventDefault()}
            >
              <FieldWidgetShowMoreButton
                remainingCount={remainingFieldCount}
                onClick={() => setAreAllFieldsVisible(true)}
              />
            </StyledShowMoreContainer>
          )}
      </StyledFieldList>
    </StyledCard>
  );
};
