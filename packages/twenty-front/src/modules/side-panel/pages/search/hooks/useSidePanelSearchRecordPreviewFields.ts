import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isActiveFieldMetadataItem } from '@/object-metadata/utils/isActiveFieldMetadataItem';
import { recordPageLayoutByObjectMetadataIdFamilySelector } from '@/page-layout/states/selectors/recordPageLayoutByObjectMetadataIdFamilySelector';
import { useFieldsWidgetGroups } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetGroups';
import { useFieldsWidgetHiddenFields } from '@/page-layout/widgets/fields/hooks/useFieldsWidgetHiddenFields';
import {
  type FieldsWidgetGroup,
  type FieldsWidgetGroupField,
} from '@/page-layout/widgets/fields/types/FieldsWidgetGroup';
import { isWidgetConfigurationOfType } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfType';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useViewOrDefaultView } from '@/views/hooks/useViewOrDefaultView';
import { isNonEmptyString } from '@sniptt/guards';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { WidgetType } from '~/generated-metadata/graphql';

const EMPTY_FIELDS_WIDGET_GROUPS: FieldsWidgetGroup[] = [];
const EMPTY_FIELDS_WIDGET_HIDDEN_FIELDS: FieldsWidgetGroupField[] = [];

const useGatedFieldsWidgetPreviewFields = ({
  viewId,
  objectNameSingular,
}: {
  viewId: string | null;
  objectNameSingular: string;
}): {
  groups: FieldsWidgetGroup[];
  hiddenFields: FieldsWidgetGroupField[];
} => {
  const { groups } = useFieldsWidgetGroups({
    viewId,
    objectNameSingular,
  });
  const { hiddenFields } = useFieldsWidgetHiddenFields({
    viewId,
    objectNameSingular,
  });

  if (!isNonEmptyString(viewId)) {
    return {
      groups: EMPTY_FIELDS_WIDGET_GROUPS,
      hiddenFields: EMPTY_FIELDS_WIDGET_HIDDEN_FIELDS,
    };
  }

  return { groups, hiddenFields };
};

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

  const fieldsConfiguration = fieldsWidget?.configuration;

  const fieldsWidgetViewId =
    isWidgetConfigurationOfType(fieldsConfiguration, 'FieldsConfiguration') &&
    isNonEmptyString(fieldsConfiguration.viewId)
      ? fieldsConfiguration.viewId
      : null;

  const { groups: fieldsWidgetGroups, hiddenFields: fieldsWidgetHiddenFields } =
    useGatedFieldsWidgetPreviewFields({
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
