import { useMutation } from '@apollo/client/react';
import {
  type MessageChannelVisibility,
  type CalendarChannelVisibility,
} from '~/generated/graphql';
import { useCallback } from 'react';
import { type AppPath, ConnectedAccountProvider } from 'twenty-shared/types';

import { useRedirect } from '@/domain-manager/hooks/useRedirect';
import { CustomError } from 'twenty-shared/utils';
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

      const transientToken = await generateTransientToken();

      const token =
        transientToken.data?.generateTransientToken.transientToken.token;

      let params = `transientToken=${token}`;

      params += redirectLocation
        ? `&redirectLocation=${encodeURIComponent(redirectLocation)}`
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

      if (embedded && window.top) {
        window.top.location.assign(oauthUrl);
        return;
      }

      redirect(oauthUrl);
    },
    [generateTransientToken, redirect],
  );

  return { triggerApisOAuth };
};
