import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import {
  type MessageChannelVisibility,
  type CalendarChannelVisibility,
} from '~/generated/graphql';
import { useCallback } from 'react';
import { type AppPath, ConnectedAccountProvider } from 'twenty-shared/types';

import { useRedirect } from '@/domain-manager/hooks/useRedirect';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import { GenerateTransientTokenDocument } from '~/generated-metadata/graphql';

const getProviderUrl = (provider: ConnectedAccountProvider) => {
  switch (provider) {
    case ConnectedAccountProvider.GOOGLE:
      return 'google-apis';
    case ConnectedAccountProvider.MICROSOFT:
      return 'microsoft-apis';
    default:
      throw new CustomError(
        `Provider ${provider} is not supported`,
        'UNSUPPORTED_PROVIDER',
      );
  }
};

export const useTriggerApisOAuth = () => {
  const [generateTransientToken] = useMutation(GenerateTransientTokenDocument);
  const { redirect } = useRedirect();
  const { enqueueToast } = useToast();
  const { t } = useLingui();

  const triggerApisOAuth = useCallback(
    async (
      provider: ConnectedAccountProvider,
      {
        redirectLocation,
        messageVisibility,
        calendarVisibility,
        loginHint,
        skipMessageChannelConfiguration,
      }: {
        redirectLocation?: AppPath | string;
        messageVisibility?: MessageChannelVisibility;
        calendarVisibility?: CalendarChannelVisibility;
        loginHint?: string;
        skipMessageChannelConfiguration?: boolean;
      } = {},
    ) => {
      const authServerUrl = REACT_APP_SERVER_BASE_URL;

      // Google and Microsoft refuse to render their consent pages inside an
      // iframe. Open the tab during the click, before the token request, so
      // the browser does not treat it as a popup.
      const embedded = window.top !== window.self;
      const popup = embedded ? window.open('', '_blank') : null;

      try {
        const transientToken = await generateTransientToken();

        const token =
          transientToken.data?.generateTransientToken.transientToken.token;

        // The popup IIFE closes on this query flag, not on /settings/accounts.
        let oauthRedirectLocation = redirectLocation;

        if (embedded && isDefined(oauthRedirectLocation)) {
          const url = new URL(oauthRedirectLocation, window.location.origin);

          url.searchParams.set('embedOAuth', '1');
          oauthRedirectLocation = `${url.pathname}${url.search}${url.hash}`;
        }

        let params = `transientToken=${token}`;

        params += oauthRedirectLocation
          ? `&redirectLocation=${encodeURIComponent(oauthRedirectLocation)}`
          : '';

        params += calendarVisibility
          ? `&calendarVisibility=${calendarVisibility}`
          : '';

        params += messageVisibility
          ? `&messageVisibility=${messageVisibility}`
          : '';

        params += loginHint ? `&loginHint=${loginHint}` : '';

        params += skipMessageChannelConfiguration
          ? `&skipMessageChannelConfiguration=${skipMessageChannelConfiguration}`
          : '';

        const oauthUrl = `${authServerUrl}/auth/${getProviderUrl(provider)}?${params}`;

        if (popup && !popup.closed) {
          popup.location.href = oauthUrl;
          return;
        }

        if (embedded) {
          enqueueToast({
            variant: 'error',
            children: t`Allow popups to connect your mailbox`,
          });
          return;
        }

        redirect(oauthUrl);
      } catch (error) {
        popup?.close();
        throw error;
      }
    },
    [enqueueToast, generateTransientToken, redirect, t],
  );

  return { triggerApisOAuth };
};
