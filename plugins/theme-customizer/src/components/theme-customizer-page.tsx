import { useEffect, useMemo, useRef, useState } from 'react';
import {
  storageApiRef,
  useApi,
  type StorageApi,
} from '@backstage/frontend-plugin-api';
import {
  Button,
  Flex,
  Link,
  Radio,
  RadioGroup,
  Switch,
  Text,
  TextField,
} from '@backstage/ui';
import {
  COLOR_MODES,
  ColorSwatchPicker,
  ContrastBadge,
  CONTRAST_AA,
  CONTRAST_SAVE_MIN,
  DEFAULT_THEME,
  FontPicker,
  PRESETS,
  THEME_INPUT_MAX,
  ThemePreviewCard,
  applyThemeDocument,
  clearStoredTheme,
  cloneTheme,
  contrastPairs,
  isThemePreviewHeld,
  presetById,
  presetCreditText,
  readStoredTheme,
  serializeTheme,
  tryParseThemeInput,
  useThemePreview,
  writeStoredTheme,
  THEME_BUCKET,
  THEME_KEY,
  type ColorMode,
  type Density,
  type PaletteKey,
  type RadiusScale,
  type ThemePreferences,
  type ThemeStorage,
  type ThemeStorageSnapshot,
} from '@devex-kit/backstage-plugin-ui-kit';
import './theme-customizer-page.css';

const PALETTE_FIELDS: readonly { key: PaletteKey; label: string }[] = [
  { key: 'accent', label: 'Accent' },
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Surface' },
  { key: 'text', label: 'Text' },
  { key: 'sidebar', label: 'Sidebar' },
  { key: 'sidebarText', label: 'Sidebar text' },
];

const RADII: readonly { id: RadiusScale; label: string }[] = [
  { id: 'none', label: 'Square' },
  { id: 'sm', label: 'Small' },
  { id: 'md', label: 'Medium' },
  { id: 'lg', label: 'Large' },
];

const DENSITIES: readonly { id: Density; label: string }[] = [
  { id: 'compact', label: 'Compact' },
  { id: 'comfortable', label: 'Comfortable' },
];

const isMode = (value: string): value is ColorMode =>
  value === 'light' || value === 'dark';

const isRadius = (value: string): value is RadiusScale =>
  RADII.some(item => item.id === value);

const isDensity = (value: string): value is Density =>
  DENSITIES.some(item => item.id === value);

const bucketStorage = (api: StorageApi): ThemeStorage => {
  const bucket = api.forBucket(THEME_BUCKET);
  return {
    snapshot: key => bucket.snapshot(key),
    set: async (key, data) => {
      await bucket.set(key, JSON.parse(JSON.stringify(data)));
    },
    remove: key => bucket.remove(key),
    observe$: key => bucket.observe$(key),
  };
};

export interface ThemeCustomizerProps {
  storage: ThemeStorage;
}

export const ThemeCustomizer = ({ storage }: ThemeCustomizerProps) => {
  const [saved, setSaved] = useState<ThemePreferences | null>(null);
  const [draft, setDraft] = useState<ThemePreferences | null>(null);
  const [mode, setMode] = useState<ColorMode>('light');
  const [stringValue, setStringValue] = useState('');
  const [stringFocused, setStringFocused] = useState(false);
  const [stringError, setStringError] = useState<string>();
  const [confirmLow, setConfirmLow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [saveStatus, setSaveStatus] = useState<string>();
  const edited = useRef(false);

  useThemePreview(draft, saved);

  useEffect(() => {
    let active = true;
    const apply = (snapshot: ThemeStorageSnapshot<unknown>) => {
      if (!active) return;
      if (snapshot.presence === 'unknown') {
        const fallback = cloneTheme(DEFAULT_THEME);
        setSaved(current => current ?? fallback);
        setDraft(current => current ?? fallback);
        return;
      }
      const theme = readStoredTheme(snapshot) ?? cloneTheme(DEFAULT_THEME);
      setSaved(theme);
      if (!edited.current) setDraft(theme);
    };
    apply(storage.snapshot(THEME_KEY));
    const subscription = storage.observe$?.(THEME_KEY).subscribe(apply);
    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [storage]);

  useEffect(() => {
    if (!draft || stringFocused) return;
    setStringValue(serializeTheme(draft));
    setStringError(undefined);
  }, [draft, stringFocused]);

  const pairs = useMemo(
    () => (draft ? contrastPairs(draft[mode]) : []),
    [draft, mode],
  );
  const worst = useMemo(() => {
    if (!draft) return CONTRAST_AA;
    return Math.min(
      ...contrastPairs(draft.light).map(pair => pair.ratio),
      ...contrastPairs(draft.dark).map(pair => pair.ratio),
    );
  }, [draft]);
  const blocked = worst < CONTRAST_SAVE_MIN && !confirmLow;

  useEffect(() => {
    if (worst >= CONTRAST_SAVE_MIN) setConfirmLow(false);
  }, [worst]);

  if (!draft || !saved) {
    return (
      <Text variant="body-medium" data-testid="theme-customizer-loading">
        Loading theme…
      </Text>
    );
  }

  const update = (recipe: (current: ThemePreferences) => ThemePreferences) => {
    edited.current = true;
    setSaveStatus(undefined);
    setDraft(current => (current ? recipe(current) : current));
  };

  const applyString = () => {
    const result = tryParseThemeInput(stringValue, draft, mode);
    if (!result.ok) {
      setStringError(result.error);
      return;
    }
    setStringError(undefined);
    setDraft(result.theme);
  };

  const save = async () => {
    if (blocked) return;
    setSaving(true);
    setSaveError(undefined);
    try {
      const stored = await writeStoredTheme(storage, draft);
      edited.current = false;
      setSaved(stored);
      setDraft(stored);
      setSaveStatus('Saved');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const severity = worst < CONTRAST_SAVE_MIN ? 'block' : 'warn';

  return (
    <div className="devex-theme-page" data-testid="theme-customizer">
      <div className="devex-theme-column">
        <RadioGroup
          label="Presets"
          value={draft.presetId}
          onChange={value => {
            const preset = presetById(value);
            if (preset) setDraft(cloneTheme(preset.theme));
          }}
        >
          {PRESETS.map(preset => (
            <Radio key={preset.id} value={preset.id}>
              {preset.name}
            </Radio>
          ))}
        </RadioGroup>
        <Text variant="body-small" color="secondary">
          {(() => {
            const preset = presetById(draft.presetId);
            return preset ? presetCreditText(preset) : 'Custom theme';
          })()}
        </Text>

        <RadioGroup
          label="Editing palette"
          value={mode}
          onChange={value => {
            if (isMode(value)) setMode(value);
          }}
        >
          {COLOR_MODES.map(item => (
            <Radio key={item} value={item}>
              {item === 'light' ? 'Light' : 'Dark'}
            </Radio>
          ))}
        </RadioGroup>

        {PALETTE_FIELDS.map(field => (
          <ColorSwatchPicker
            key={field.key}
            label={field.label}
            value={draft[mode][field.key]}
            onChange={value =>
              update(current => ({
                ...current,
                presetId: 'custom',
                [mode]: { ...current[mode], [field.key]: value },
              }))
            }
          />
        ))}

        <FontPicker
          fontId={draft.fontId}
          fontScale={draft.fontScale}
          onFontChange={fontId =>
            update(current => ({ ...current, presetId: 'custom', fontId }))
          }
          onScaleChange={fontScale =>
            update(current => ({ ...current, presetId: 'custom', fontScale }))
          }
        />

        <RadioGroup
          label="Corners"
          value={draft.radius}
          onChange={value => {
            if (isRadius(value)) {
              update(current => ({
                ...current,
                presetId: 'custom',
                radius: value,
              }));
            }
          }}
        >
          {RADII.map(item => (
            <Radio key={item.id} value={item.id}>
              {item.label}
            </Radio>
          ))}
        </RadioGroup>

        <RadioGroup
          label="Density"
          value={draft.density}
          onChange={value => {
            if (isDensity(value)) {
              update(current => ({
                ...current,
                presetId: 'custom',
                density: value,
              }));
            }
          }}
        >
          {DENSITIES.map(item => (
            <Radio key={item.id} value={item.id}>
              {item.label}
            </Radio>
          ))}
        </RadioGroup>
      </div>

      <div className="devex-theme-column">
        <ThemePreviewCard
          palette={draft[mode]}
          fontId={draft.fontId}
          radius={draft.radius}
          title={mode === 'light' ? 'Light preview' : 'Dark preview'}
        />

        <Flex direction="column" gap="2">
          <Text variant="body-medium" weight="bold" as="span">
            Contrast ({mode})
          </Text>
          <div className="devex-theme-pairs">
            {pairs.map(pair => (
              <ContrastBadge
                key={pair.id}
                pair={pair}
                testId={`contrast-${mode}-${pair.id}`}
              />
            ))}
          </div>
        </Flex>

        {worst < CONTRAST_AA ? (
          <div
            className="devex-theme-warning"
            role="status"
            data-testid="contrast-warning"
            data-severity={severity}
          >
            <Text variant="body-small" as="p">
              {worst < CONTRAST_SAVE_MIN
                ? `Lowest contrast is ${worst.toFixed(
                    2,
                  )}:1. Saving is blocked under ${CONTRAST_SAVE_MIN}:1 unless you confirm.`
                : `Lowest contrast is ${worst.toFixed(
                    2,
                  )}:1, under the WCAG AA ${CONTRAST_AA}:1 target.`}
            </Text>
            {worst < CONTRAST_SAVE_MIN ? (
              <Switch
                isSelected={confirmLow}
                onChange={setConfirmLow}
                label="Save anyway. I understand this theme is below 3:1."
              />
            ) : null}
          </div>
        ) : null}

        <div className="devex-theme-actions">
          <Button
            variant="primary"
            onPress={() => void save()}
            isDisabled={blocked || saving}
            isPending={saving}
          >
            Save
          </Button>
          <Button
            variant="secondary"
            onPress={() => {
              edited.current = false;
              setSaveStatus(undefined);
              setDraft(cloneTheme(saved));
            }}
          >
            Cancel
          </Button>
          <Button
            variant="tertiary"
            onPress={() => {
              void clearStoredTheme(storage).then(() => {
                const next = cloneTheme(DEFAULT_THEME);
                edited.current = false;
                setSaved(next);
                setDraft(next);
                setSaveStatus('Reset. Saved theme cleared.');
              });
            }}
          >
            Reset
          </Button>
        </div>
        {saveStatus ? (
          <Text variant="body-small" data-testid="theme-save-status">
            {saveStatus}
          </Text>
        ) : null}
        {saveError ? (
          <Text color="danger" variant="body-small">
            {saveError}
          </Text>
        ) : null}

        <TextField
          label="Theme string"
          description="Paste 6 colors, a 16-field theme, or JSON. Apply to preview."
          value={stringValue}
          maxLength={THEME_INPUT_MAX}
          onChange={setStringValue}
          onFocus={() => setStringFocused(true)}
          onBlur={() => setStringFocused(false)}
          aria-label="Theme string"
        />
        {stringError ? (
          <Text color="danger" variant="body-small" role="alert">
            {stringError}
          </Text>
        ) : null}
        <div className="devex-theme-actions">
          <Button variant="secondary" onPress={applyString}>
            Apply string
          </Button>
          <Button
            variant="tertiary"
            onPress={() => {
              const text = serializeTheme(draft);
              setStringValue(text);
              void navigator.clipboard?.writeText(text);
            }}
          >
            Copy
          </Button>
        </div>
        <Link href="/ui-kit/theme">Theme control gallery</Link>
      </div>
    </div>
  );
};

export const ThemeCustomizerPage = () => {
  const api = useApi(storageApiRef);
  const storage = useMemo(() => bucketStorage(api), [api]);
  return <ThemeCustomizer storage={storage} />;
};

/** Re-applies the stored theme on load. Skips while a live preview is mounted. */
export const SavedThemeApplicator = () => {
  const api = useApi(storageApiRef);
  const storage = useMemo(() => bucketStorage(api), [api]);
  useEffect(() => {
    let active = true;
    const apply = (snapshot: ThemeStorageSnapshot<unknown>) => {
      if (!active || snapshot.presence === 'unknown' || isThemePreviewHeld()) {
        return;
      }
      const theme = readStoredTheme(snapshot);
      if (theme) applyThemeDocument(theme);
    };
    apply(storage.snapshot(THEME_KEY));
    const subscription = storage.observe$?.(THEME_KEY).subscribe(apply);
    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [storage]);
  return null;
};
