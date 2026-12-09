import { useEffect, useRef } from 'react';

/**
 * Non-modal side panel behavior: move focus in on open, close on Escape
 * only while focus is inside, then restore focus to whatever opened it.
 */
export const useDrawerFocus = (onClose: () => void) => {
  const ref = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const panel = ref.current;
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    panel?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !panel) return;
      const active = document.activeElement;
      if (active !== panel && !panel.contains(active)) return;
      event.preventDefault();
      onCloseRef.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (trigger && document.contains(trigger)) trigger.focus();
    };
  }, []);

  return ref;
};
