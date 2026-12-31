import { useEffect, useRef } from 'react';

/**
 * Integrates an open modal, lightbox, sub-view, or screen step with the
 * browser/phone Back button so pressing Back closes just this step instead
 * of jumping out of the section or exiting the app.
 */
export function useBackClose(
  key: string,
  open: boolean,
  onClose: () => void,
) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const pushedRef = useRef(false);

  useEffect(() => {
    if (!open) return;

    const currentState =
      window.history.state && typeof window.history.state === 'object'
        ? (window.history.state as Record<string, unknown>)
        : {};

    // Push a history entry only if this step isn't already at the top of the stack
    // (guards against React StrictMode double-mounting in dev).
    if (currentState.__backKey !== key) {
      window.history.pushState(
        {
          ...currentState,
          __backKey: key,
        },
        '',
      );
    }
    pushedRef.current = true;

    const handlePopState = () => {
      if (!pushedRef.current) return;
      const topState =
        window.history.state && typeof window.history.state === 'object'
          ? (window.history.state as Record<string, unknown>)
          : {};
      if (topState.__backKey !== key) {
        pushedRef.current = false;
        onCloseRef.current();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (pushedRef.current) {
        pushedRef.current = false;
        const topState =
          window.history.state && typeof window.history.state === 'object'
            ? (window.history.state as Record<string, unknown>)
            : {};
        // Only pop our own transient entry if it is still the top entry
        // (avoids undoing a forward tab navigation on unmount).
        if (topState.__backKey === key) {
          window.history.back();
        }
      }
    };
  }, [key, open]);
}
