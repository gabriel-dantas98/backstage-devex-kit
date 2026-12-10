import { useEffect, useRef } from 'react';
import {
  applyThemeDocument,
  holdThemePreview,
  readThemeStyleText,
  writeThemeStyleText,
} from './apply-theme';
import type { ThemePreferences } from './types';

/**
 * Push `theme` onto the document as it changes.
 * On unmount, re-apply `restoreTo` when it is set, otherwise put back the CSS
 * that was on the document before the first preview.
 */
export const useThemePreview = (
  theme: ThemePreferences | null,
  restoreTo?: ThemePreferences | null,
): void => {
  const restoreRef = useRef(restoreTo);
  restoreRef.current = restoreTo;
  const previousCss = useRef<string | null>(null);

  useEffect(() => {
    if (previousCss.current === null) {
      previousCss.current = readThemeStyleText();
    }
    if (theme) applyThemeDocument(theme);
  }, [theme]);

  useEffect(() => {
    const release = holdThemePreview();
    return () => {
      release();
      const restore = restoreRef.current;
      if (restore) {
        applyThemeDocument(restore);
        return;
      }
      if (previousCss.current !== null) {
        writeThemeStyleText(previousCss.current);
      }
    };
  }, []);
};
