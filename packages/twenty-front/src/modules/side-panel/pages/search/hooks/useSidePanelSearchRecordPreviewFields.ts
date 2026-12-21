import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isActiveFieldMetadataItem } from '@/object-metadata/utils/isActiveFieldMetadataItem';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';
import { useFieldsWidgetGroups } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetGroups';
import { useFieldsWidgetHiddenFields } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetHiddenFields';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useViewOrDefaultView } from '@/views/hooks/useViewOrDefaultView';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  type FieldsConfiguration,
  WidgetType,
} from '~/generated-metadata/graphql';

// The preview follows the record page's Fields widget, so the field order is
// configured in one place. Objects without that widget fall back to the
// columns of the index view. Hidden fields sit behind the "More" expander.
export const useSidePanelSearchRecordPreviewFields = (
  objectMetadataItem: EnrichedObjectMetadataItem,
): {
  visibleFields: FieldMetadataItem[];
  hiddenFields: FieldMetadataItem[];
} => {
  const recordPageLayout = useAtomFamilySelectorValue(
    recordPageLayoutByObjectMetadataIdFamilySelector,
    { objectMetadataId: objectMetadataItem.id },
  );

  const fieldsWidget = recordPageLayout?.tabs
    .toSorted((a, b) => a.position - b.position)
    .flatMap((tab) => tab.widgets)
    .find((widget) => widget.type === WidgetType.FIELDS);

  const fieldsWidgetViewId =
    (fieldsWidget?.configuration as FieldsConfiguration | undefined)?.viewId ??
    null;

  const { groups: fieldsWidgetGroups } = useFieldsWidgetGroups({
    viewId: fieldsWidgetViewId,
    objectNameSingular: objectMetadataItem.nameSingular,
  });

  const { hiddenFields: fieldsWidgetHiddenFields } =
    useFieldsWidgetHiddenFields({
      viewId: fieldsWidgetViewId,
      objectNameSingular: objectMetadataItem.nameSingular,
    });

  const { view: indexView } = useViewOrDefaultView({
    objectMetadataItemId: objectMetadataItem.id,
  });

  return useMemo(() => {
    const isNotLabelIdentifier = (field: FieldMetadataItem) =>
      field.id !== objectMetadataItem.labelIdentifierFieldMetadataId;

    if (isDefined(fieldsWidgetViewId) && fieldsWidgetGroups.length > 0) {
      return {
        visibleFields: fieldsWidgetGroups
          .flatMap((group) => group.fields)
          .map((field) => field.fieldMetadataItem)
          .filter(isNotLabelIdentifier),
        hiddenFields: fieldsWidgetHiddenFields
          .map((field) => field.fieldMetadataItem)
          .filter(isNotLabelIdentifier),
      };
    }

    if (!isDefined(indexView)) {
      return { visibleFields: [], hiddenFields: [] };
    }

    const readableActiveFields = objectMetadataItem.readableFields.filter(
      (fieldMetadata) =>
        isActiveFieldMetadataItem({
          fieldMetadata,
        }),
    );

    const sortedViewFields = [...indexView.viewFields].sort(
      (a, b) => a.position - b.position,
    );

    const toFieldMetadataItems = (isVisible: boolean) =>
      sortedViewFields
        .filter((viewField) => viewField.isVisible === isVisible)
        .map((viewField) =>
          readableActiveFields.find(
            (field) => field.id === viewField.fieldMetadataId,
          ),
        )
        .filter(isDefined)
        .filter(isNotLabelIdentifier);

    return {
      visibleFields: toFieldMetadataItems(true),
      hiddenFields: toFieldMetadataItems(false),
    };
  }, [
    fieldsWidgetViewId,
    fieldsWidgetGroups,
    fieldsWidgetHiddenFields,
    indexView,
    objectMetadataItem,
  ]);
};
