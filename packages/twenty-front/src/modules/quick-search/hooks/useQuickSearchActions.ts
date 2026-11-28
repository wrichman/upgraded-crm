import { t } from '@lingui/core/macro';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppPath, CoreObjectNameSingular } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { IconCommand, IconSparkles, useIcons } from 'twenty-ui/icon';

import { useReadableObjectMetadataItems } from '@/object-metadata/hooks/useReadableObjectMetadataItems';
import { type QuickSearchItem } from '@/quick-search/types/QuickSearchItem';
import { useOpenAskAiPageInSidePanel } from '@/side-panel/hooks/useOpenAskAiPageInSidePanel';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

const NAVIGATION_OBJECT_ORDER: string[] = [
  CoreObjectNameSingular.Person,
  CoreObjectNameSingular.Company,
  CoreObjectNameSingular.Opportunity,
  CoreObjectNameSingular.Task,
  CoreObjectNameSingular.Note,
];

export const useQuickSearchActions = ({
  searchInput,
  onBeforeRun,
}: {
  searchInput: string;
  onBeforeRun: () => void;
}) => {
  const navigate = useNavigate();
  const { getIcon } = useIcons();
  const { readableObjectMetadataItems } = useReadableObjectMetadataItems();
  const { openAskAiPage } = useOpenAskAiPageInSidePanel();
  const { openSidePanelMenu } = useSidePanelMenu();

  return useMemo<QuickSearchItem[]>(() => {
    const navigationItems: QuickSearchItem[] = NAVIGATION_OBJECT_ORDER.map(
      (objectNameSingular) =>
        readableObjectMetadataItems.find(
          (item) => item.nameSingular === objectNameSingular,
        ),
    )
      .filter(isDefined)
      .map((objectMetadataItem) => ({
        kind: 'action' as const,
        id: `go-to-${objectMetadataItem.namePlural}`,
        label: t`Go to ${objectMetadataItem.labelPlural}`,
        group: t`Navigate`,
        Icon: getIcon(objectMetadataItem.icon),
        run: () => {
          onBeforeRun();
          navigate(
            getAppPath(AppPath.RecordIndexPage, {
              objectNamePlural: objectMetadataItem.namePlural,
            }),
          );
        },
      }));

    const assistantItems: QuickSearchItem[] = [
      {
        kind: 'action',
        id: 'ask-ai',
        label: t`Ask AI`,
        description: t`Chat about your CRM data`,
        group: t`Quick actions`,
        Icon: IconSparkles,
        run: () => {
          onBeforeRun();
          openAskAiPage({ resetNavigationStack: true });
        },
      },
      {
        kind: 'action',
        id: 'all-actions',
        label: t`All actions`,
        description: t`Open the full command menu`,
        group: t`Quick actions`,
        Icon: IconCommand,
        run: () => {
          onBeforeRun();
          openSidePanelMenu();
        },
      },
    ];

    const allItems = [...assistantItems, ...navigationItems];
    const normalizedSearchInput = searchInput.trim().toLowerCase();

    if (normalizedSearchInput === '') {
      return allItems;
    }

    return allItems.filter(
      (item) =>
        item.kind === 'action' &&
        item.label.toLowerCase().includes(normalizedSearchInput),
    );
  }, [
    readableObjectMetadataItems,
    getIcon,
    navigate,
    onBeforeRun,
    openAskAiPage,
    openSidePanelMenu,
    searchInput,
  ]);
};
