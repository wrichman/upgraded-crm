import { useMemo } from 'react';
import { CoreObjectNameSingular } from 'twenty-shared/types';
import { useDebounce } from 'use-debounce';

import { useReadableObjectMetadataItems } from '@/object-metadata/hooks/useReadableObjectMetadataItems';
import { useObjectRecordSearchRecords } from '@/object-record/hooks/useObjectRecordSearchRecords';
import { type QuickSearchItem } from '@/quick-search/types/QuickSearchItem';
import { useSearchableObjectNameSingulars } from '@/side-panel/hooks/useSearchableObjectNameSingulars';

const QUICK_SEARCH_DEBOUNCE_MS = 120;
const QUICK_SEARCH_LIMIT = 20;

export const useQuickSearchRecords = (searchInput: string) => {
  const trimmedSearchInput = searchInput.trim();
  const [debouncedSearchInput] = useDebounce(
    trimmedSearchInput,
    QUICK_SEARCH_DEBOUNCE_MS,
  );
  const { readableObjectMetadataItems } = useReadableObjectMetadataItems();
  const objectNameSingulars = useSearchableObjectNameSingulars();

  const { searchRecords, loading } = useObjectRecordSearchRecords({
    objectNameSingulars,
    searchInput: debouncedSearchInput,
    limit: QUICK_SEARCH_LIMIT,
    skip: objectNameSingulars.length === 0 || debouncedSearchInput === '',
  });

  const recordItems = useMemo<QuickSearchItem[]>(() => {
    if (trimmedSearchInput === '') {
      return [];
    }

    return searchRecords.map((searchRecord) => ({
      kind: 'record' as const,
      id: `${searchRecord.objectNameSingular}:${searchRecord.recordId}`,
      label: searchRecord.label,
      recordId: searchRecord.recordId,
      objectNameSingular: searchRecord.objectNameSingular,
      imageUrl: searchRecord.imageUrl,
      objectLabel:
        readableObjectMetadataItems.find(
          (item) => item.nameSingular === searchRecord.objectNameSingular,
        )?.labelSingular ?? searchRecord.objectNameSingular,
      avatarShape:
        searchRecord.objectNameSingular === CoreObjectNameSingular.Company
          ? ('square' as const)
          : ('circle' as const),
    }));
  }, [searchRecords, readableObjectMetadataItems, trimmedSearchInput]);

  return {
    recordItems,
    loading: loading || trimmedSearchInput !== debouncedSearchInput,
  };
};
