import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { RecordFieldsScopeContextProvider } from '@/object-record/record-field-list/contexts/RecordFieldsScopeContext';
import { FieldContextProvider } from '@/object-record/record-field/ui/components/FieldContextProvider';
import { FieldInput } from '@/object-record/record-field/ui/components/FieldInput';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { useInitDraftValue } from '@/object-record/record-field/ui/hooks/useInitDraftValue';
import { useOpenFieldInputEditMode } from '@/object-record/record-field/ui/hooks/useOpenFieldInputEditMode';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { RecordInlineCell } from '@/object-record/record-inline-cell/components/RecordInlineCell';
import { RecordInlineCellAnchoredPortal } from '@/object-record/record-inline-cell/components/RecordInlineCellAnchoredPortal';
import { RecordInlineCellEditMode } from '@/object-record/record-inline-cell/components/RecordInlineCellEditMode';
import { getDropdownFocusIdForRecordField } from '@/object-record/utils/getDropdownFocusIdForRecordField';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';
import { FieldWidgetInputContextProvider } from '@/page-layout/widgets/field/components/FieldWidgetInputContextProvider';
import { useIsFieldWidgetEditing } from '@/page-layout/widgets/field/hooks/useIsFieldWidgetEditing';
import { useOpenFieldWidgetFieldInputEditMode } from '@/page-layout/widgets/field/hooks/useOpenFieldWidgetFieldInputEditMode';
import { useSetActiveDropdownFocusIdAndMemorizePrevious } from '@/ui/layout/dropdown/hooks/useSetFocusedDropdownIdAndMemorizePrevious';
import { useContext } from 'react';

const INSTANCE_ID_PREFIX = 'side-panel-search-record-preview';

type SidePanelSearchRecordPreviewEditModePortalProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldMetadataItem: FieldMetadataItem;
  recordId: string;
};

const SidePanelSearchRecordPreviewEditModePortal = ({
  objectMetadataItem,
  fieldMetadataItem,
  recordId,
}: SidePanelSearchRecordPreviewEditModePortalProps) => {
  const { isEditing } = useIsFieldWidgetEditing();
  const { closeFieldInput } = useOpenFieldWidgetFieldInputEditMode();

  if (!isEditing) {
    return null;
  }

  return (
    <RecordInlineCellAnchoredPortal
      fieldMetadataItem={fieldMetadataItem}
      objectMetadataItem={objectMetadataItem}
      recordId={recordId}
      instanceIdPrefix={INSTANCE_ID_PREFIX}
      onCloseEditMode={closeFieldInput}
    >
      <FieldWidgetInputContextProvider>
        <RecordInlineCellEditMode isInModal>
          <FieldInput />
        </RecordInlineCellEditMode>
      </FieldWidgetInputContextProvider>
    </RecordInlineCellAnchoredPortal>
  );
};

type SidePanelSearchRecordPreviewInlineCellProps = {
  instanceId: string;
};

// Opening has to seed the draft with the current value, otherwise the input
// starts empty and closing it persists the empty value
const SidePanelSearchRecordPreviewInlineCell = ({
  instanceId,
}: SidePanelSearchRecordPreviewInlineCellProps) => {
  const fieldContext = useContext(FieldContext);
  const { recordId, fieldDefinition } = fieldContext;
  const initDraftValue = useInitDraftValue();
  const { setActiveDropdownFocusIdAndMemorizePrevious } =
    useSetActiveDropdownFocusIdAndMemorizePrevious();
  const { openFieldInput } = useOpenFieldInputEditMode();

  const handleOpenEditMode = () => {
    initDraftValue({
      recordId,
      fieldDefinition,
      fieldComponentInstanceId: instanceId,
    });

    setActiveDropdownFocusIdAndMemorizePrevious(
      getDropdownFocusIdForRecordField({
        recordId,
        fieldMetadataId: fieldDefinition.fieldMetadataId,
        componentType: 'inline-cell',
        instanceId: recordId,
      }),
    );

    openFieldInput({ fieldDefinition, recordId, prefix: INSTANCE_ID_PREFIX });
  };

  return (
    <FieldContext.Provider
      value={{ ...fieldContext, onOpenEditMode: handleOpenEditMode }}
    >
      <RecordInlineCell instanceIdPrefix={INSTANCE_ID_PREFIX} />
    </FieldContext.Provider>
  );
};

type SidePanelSearchRecordPreviewEditableFieldProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldMetadataItem: FieldMetadataItem;
  recordId: string;
  position: number;
};

export const SidePanelSearchRecordPreviewEditableField = ({
  objectMetadataItem,
  fieldMetadataItem,
  recordId,
  position,
}: SidePanelSearchRecordPreviewEditableFieldProps) => {
  const instanceId = getRecordFieldInputInstanceId({
    recordId,
    fieldName: fieldMetadataItem.name,
    prefix: INSTANCE_ID_PREFIX,
  });

  return (
    <RecordFieldsScopeContextProvider value={{ scopeInstanceId: recordId }}>
      <RecordFieldComponentInstanceContext.Provider value={{ instanceId }}>
        <FieldContextProvider
          objectNameSingular={objectMetadataItem.nameSingular}
          objectRecordId={recordId}
          fieldMetadataName={fieldMetadataItem.name}
          fieldPosition={position}
          anchorId={instanceId}
          isDisplayModeFixHeight
        >
          <SidePanelSearchRecordPreviewInlineCell instanceId={instanceId} />
        </FieldContextProvider>
        <SidePanelSearchRecordPreviewEditModePortal
          objectMetadataItem={objectMetadataItem}
          fieldMetadataItem={fieldMetadataItem}
          recordId={recordId}
        />
      </RecordFieldComponentInstanceContext.Provider>
    </RecordFieldsScopeContextProvider>
  );
};
