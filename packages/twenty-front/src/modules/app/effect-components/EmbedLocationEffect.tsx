import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { isSafeInternalPath } from '@/ui/navigation/utils/isSafeInternalPath';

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

// The Labs page embeds the CRM and mirrors its route in the browser URL.
export const EmbedLocationEffect = () => {
  const location = useLocation();

  useEffect(() => {
    if (window.parent === window) return;

    const path = `${location.pathname}${location.search}${location.hash}`;
    if (!isSafeInternalPath(path)) return;

    window.parent.postMessage(
      {
        source: 'upgraded-crm',
        type: 'location',
        path,
      },
      parentOrigin(),
    );
  }, [location.hash, location.pathname, location.search]);

  return null;
};
