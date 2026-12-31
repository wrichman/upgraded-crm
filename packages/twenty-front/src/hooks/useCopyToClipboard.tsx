import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components';
import { IconCopy, IconExclamationCircle } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

// The async Clipboard API rejects inside a cross-origin iframe unless the
// parent delegates clipboard-write. A textarea copy still runs in the click.
const copyWithSelection = (value: string): boolean => {
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '0';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  let copied = false;

  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }

  document.body.removeChild(textarea);

  return copied;
};

const isEmbeddedFrame = () => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

export const useCopyToClipboard = () => {
  const theme = useTheme();
  const { enqueueToast } = useToast();
  const { t } = useLingui();

  const writeToClipboard = async (
    valueAsString: string,
    successMessage: string | null,
  ) => {
    if (!window.isSecureContext) {
      enqueueToast({
        variant: 'error',
        children: t`Clipboard requires a secure connection (HTTPS). Please access this app over HTTPS to enable copying.`,
        icon: <IconExclamationCircle size={16} color="red" />,
        duration: 6000,
      });

      return;
    }

    let copied = false;

    // Try the synchronous path first while the click's user activation is
    // still valid. The Clipboard API rejection is async and can expire it.
    if (isEmbeddedFrame()) {
      copied = copyWithSelection(valueAsString);
    }

    if (!copied && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(valueAsString);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      copied = copyWithSelection(valueAsString);
    }

    if (!copied) {
      enqueueToast({
        variant: 'error',
        children: t`Couldn't copy to clipboard`,
        icon: <IconExclamationCircle size={16} color="red" />,
        duration: 2000,
      });

      return;
    }

    if (!isDefined(successMessage)) {
      return;
    }

    enqueueToast({
      variant: 'success',
      children: successMessage,
      icon: <IconCopy size={theme.icon.size.md} />,
      duration: 2000,
    });
  };

  const copyToClipboard = async (valueAsString: string, message?: string) =>
    await writeToClipboard(valueAsString, message || t`Copied to clipboard`);

  const copyToClipboardWithoutSuccessToast = async (valueAsString: string) =>
    await writeToClipboard(valueAsString, null);

  return { copyToClipboard, copyToClipboardWithoutSuccessToast };
};
