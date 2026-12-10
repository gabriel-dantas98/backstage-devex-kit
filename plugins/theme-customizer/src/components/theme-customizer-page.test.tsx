import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { cloneTheme } from '@devex-kit/backstage-plugin-ui-kit';
import { DEFAULT_THEME } from '@devex-kit/backstage-plugin-ui-kit';
import {
  THEME_KEY,
  type ThemeStorage,
  type ThemeStorageSnapshot,
} from '@devex-kit/backstage-plugin-ui-kit';
import { ThemeCustomizer } from './theme-customizer-page';

const memoryStorage = (): ThemeStorage & {
  values: Map<string, unknown>;
} => {
  const values = new Map<string, unknown>();
  const listeners = new Set<
    (snapshot: ThemeStorageSnapshot<unknown>) => void
  >();
  const snapshot = (key: string): ThemeStorageSnapshot<unknown> => {
    if (!values.has(key)) return { presence: 'absent' };
    return { presence: 'present', value: values.get(key) };
  };
  const set = async (key: string, data: unknown) => {
    values.set(key, data);
    listeners.forEach(listener =>
      listener({ presence: 'present', value: data }),
    );
  };
  const remove = async (key: string) => {
    values.delete(key);
  };
  return {
    values,
    snapshot,
    set,
    remove,
    observe$: () => ({
      subscribe: next => {
        listeners.add(next);
        return { unsubscribe: () => listeners.delete(next) };
      },
    }),
  };
};

describe('ThemeCustomizer', () => {
  it('saves an edited accent and restores it from storage', async () => {
    const storage = memoryStorage();
    const { unmount } = render(<ThemeCustomizer storage={storage} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Accent #e01e5a' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    const stored = storage.values.get(THEME_KEY) as {
      light: { accent: string };
      presetId: string;
    };
    expect(stored.light.accent).toBe('#e01e5a');
    expect(stored.presetId).toBe('custom');
    expect(await screen.findByTestId('theme-save-status')).toHaveTextContent(
      'Saved',
    );
    unmount();

    render(<ThemeCustomizer storage={storage} />);
    expect(screen.getByLabelText('Accent custom color')).toHaveValue('#e01e5a');
  });

  it('blocks a save under 3:1 until it is confirmed', async () => {
    const storage = memoryStorage();
    render(<ThemeCustomizer storage={storage} />);
    await userEvent.click(screen.getByRole('button', { name: 'Text #ffffff' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Background #ffffff' }),
    );
    const warning = screen.getByTestId('contrast-warning');
    expect(warning).toHaveAttribute('data-severity', 'block');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(storage.values.has(THEME_KEY)).toBe(false);

    await userEvent.click(
      screen.getByRole('switch', {
        name: 'Save anyway. I understand this theme is below 3:1.',
      }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(storage.values.has(THEME_KEY)).toBe(true);
  });

  it('cancel restores the saved theme', async () => {
    const storage = memoryStorage();
    storage.values.set(THEME_KEY, cloneTheme(DEFAULT_THEME));
    render(<ThemeCustomizer storage={storage} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Dracula' }));
    expect(screen.getByLabelText('Accent custom color')).toHaveValue('#6c4bc0');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByLabelText('Accent custom color')).toHaveValue(
      DEFAULT_THEME.light.accent,
    );
  });

  it('reset clears the saved preference', async () => {
    const storage = memoryStorage();
    storage.values.set(THEME_KEY, cloneTheme(DEFAULT_THEME));
    render(<ThemeCustomizer storage={storage} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Nord' }));
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(storage.values.has(THEME_KEY)).toBe(false);
    expect(screen.getByLabelText('Accent custom color')).toHaveValue(
      DEFAULT_THEME.light.accent,
    );
    expect(await screen.findByTestId('theme-save-status')).toHaveTextContent(
      'Reset. Saved theme cleared.',
    );
  });

  it('renders the editor when the snapshot is still unknown', () => {
    const storage: ThemeStorage = {
      snapshot: () => ({ presence: 'unknown' }),
      set: async () => undefined,
    };
    render(<ThemeCustomizer storage={storage} />);
    expect(screen.queryByTestId('theme-customizer-loading')).toBeNull();
    expect(screen.getByRole('radio', { name: 'Backstage' })).toBeChecked();
  });

  it('keeps a preset picked before the snapshot arrives', async () => {
    let emit: (snapshot: ThemeStorageSnapshot<unknown>) => void = () => {};
    const storage: ThemeStorage = {
      snapshot: () => ({ presence: 'unknown' }),
      set: async () => undefined,
      observe$: () => ({
        subscribe: next => {
          emit = next;
          return { unsubscribe: () => undefined };
        },
      }),
    };
    render(<ThemeCustomizer storage={storage} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Dracula' }));
    expect(screen.getByLabelText('Accent custom color')).toHaveValue('#6c4bc0');
    act(() => {
      emit({ presence: 'present', value: cloneTheme(DEFAULT_THEME) });
    });
    expect(screen.getByLabelText('Accent custom color')).toHaveValue('#6c4bc0');
    expect(screen.getByRole('radio', { name: 'Dracula' })).toBeChecked();
  });

  it('keeps an applied string when a snapshot arrives late', async () => {
    let emit: (snapshot: ThemeStorageSnapshot<unknown>) => void = () => {};
    const storage: ThemeStorage = {
      snapshot: () => ({ presence: 'unknown' }),
      set: async () => undefined,
      observe$: () => ({
        subscribe: next => {
          emit = next;
          return { unsubscribe: () => undefined };
        },
      }),
    };
    render(<ThemeCustomizer storage={storage} />);
    const field = screen.getByTestId('theme-string').querySelector('input');
    if (!field) throw new Error('theme string input missing');
    await userEvent.clear(field);
    await userEvent.type(
      field,
      '#e01e5a,#ffffff,#ffffff,#1d1c1d,#ffffff,#1d1c1d',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Apply string' }));
    expect(screen.getByLabelText('Accent custom color')).toHaveValue('#e01e5a');
    act(() => {
      emit({ presence: 'present', value: cloneTheme(DEFAULT_THEME) });
    });
    expect(screen.getByLabelText('Accent custom color')).toHaveValue('#e01e5a');
  });

  it('moves the preset selection with arrow keys', async () => {
    const proto = Element.prototype as unknown as {
      checkVisibility?: () => boolean;
    };
    const original = proto.checkVisibility;
    proto.checkVisibility = () => false;
    const storage = memoryStorage();
    try {
      render(<ThemeCustomizer storage={storage} />);
      screen.getByRole('radio', { name: 'Backstage' }).focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(screen.getByRole('radio', { name: 'GitHub' })).toBeChecked();
      expect(screen.getByLabelText('Accent custom color')).toHaveValue(
        '#0969da',
      );
    } finally {
      proto.checkVisibility = original;
    }
  });
});
