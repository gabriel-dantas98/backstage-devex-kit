import { memo, useEffect, useState } from 'react';
import {
  Button,
  Checkbox,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Select,
  Text,
  TextAreaField,
  TextField,
} from '@backstage/ui';
import {
  BOT_MODELS,
  BOT_TOOL_CATALOG,
  isBotAvatarPresetId,
  type CreateBotInput,
} from '@devex-kit/backstage-plugin-platform-bots-common';
import {
  BOT_AVATAR_PRESETS,
  BotAvatarArt,
} from '@devex-kit/backstage-plugin-ui-kit-react';

const emptyTools = ['catalog.search'];

// Typing in the form should not rebuild every pixel frame of every preset.
const AvatarPicker = memo(function BotAvatarOptions({
  avatar,
  setAvatar,
}: {
  avatar: string;
  setAvatar: (value: string) => void;
}) {
  return (
    <fieldset className="pb-avatar-field">
      <legend>Avatar</legend>
      <label className="pb-avatar-auto">
        <input
          type="radio"
          name="bot-avatar"
          value=""
          checked={avatar === ''}
          onChange={() => setAvatar('')}
        />
        Automático
      </label>
      <div className="pb-avatar-grid">
        {BOT_AVATAR_PRESETS.map(item => (
          <label key={item.id} className="pb-avatar-choice">
            <input
              type="radio"
              name="bot-avatar"
              value={item.id}
              checked={avatar === item.id}
              aria-label={item.name}
              onChange={() => setAvatar(item.id)}
            />
            <BotAvatarArt preset={item.id} size={32} />
          </label>
        ))}
      </div>
    </fieldset>
  );
});

export const CreateBotDialog = ({
  isOpen,
  pending = false,
  error,
  onOpenChange,
  onCreate,
}: {
  isOpen: boolean;
  pending?: boolean;
  error?: string;
  onOpenChange: (open: boolean) => void;
  onCreate: (input: CreateBotInput) => void;
}) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [instructions, setInstructions] = useState('');
  const [model, setModel] = useState<string>(BOT_MODELS[0]?.id ?? 'grok-4');
  const [toolIds, setToolIds] = useState<string[]>(emptyTools);
  const [avatar, setAvatar] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setRole('');
    setInstructions('');
    setModel(BOT_MODELS[0]?.id ?? 'grok-4');
    setToolIds(emptyTools);
    setAvatar('');
  }, [isOpen]);

  const ready =
    name.trim().length > 0 &&
    role.trim().length > 0 &&
    instructions.trim().length > 0 &&
    model.length > 0;

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      width={520}
      className="pb-create-dialog"
    >
      <form
        data-testid="create-bot-dialog"
        onSubmit={event => {
          event.preventDefault();
          if (!ready || pending) return;
          const input: CreateBotInput = {
            name: name.trim(),
            role: role.trim(),
            instructions: instructions.trim(),
            model,
            toolIds,
          };
          if (isBotAvatarPresetId(avatar)) input.avatarPreset = avatar;
          onCreate(input);
        }}
      >
        <DialogHeader>Novo bot</DialogHeader>
        <DialogBody>
          <div className="pb-form">
            <Text as="p" variant="body-small" color="secondary">
              Nome, cargo, instruções, modelo e as ferramentas que ele pode
              usar.
            </Text>
            <TextField label="Nome" value={name} onChange={setName} />
            <TextField label="Cargo" value={role} onChange={setRole} />
            <TextAreaField
              label="Instruções"
              value={instructions}
              onChange={setInstructions}
              rows={4}
            />
            <Select
              label="Modelo"
              options={BOT_MODELS.map(item => ({
                id: item.id,
                label: item.label,
              }))}
              selectedKey={model}
              onSelectionChange={key => {
                if (typeof key === 'string') setModel(key);
              }}
            />
            <AvatarPicker avatar={avatar} setAvatar={setAvatar} />
            <fieldset className="pb-tool-field">
              <legend>Ferramentas</legend>
              {BOT_TOOL_CATALOG.map(tool => (
                <Checkbox
                  key={tool.id}
                  isSelected={toolIds.includes(tool.id)}
                  onChange={selected => {
                    setToolIds(current =>
                      selected
                        ? [...current, tool.id]
                        : current.filter(id => id !== tool.id),
                    );
                  }}
                >
                  {tool.name}
                </Checkbox>
              ))}
            </fieldset>
            {error ? (
              <Text as="p" variant="body-small" color="danger">
                {error}
              </Text>
            ) : null}
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="secondary"
            type="button"
            onPress={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            variant="primary"
            type="submit"
            isDisabled={!ready || pending}
            isPending={pending}
          >
            Criar bot
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
};
