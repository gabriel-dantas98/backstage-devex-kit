import { useEffect, useState } from 'react';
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
  type CreateBotInput,
} from '@devex-kit/backstage-plugin-platform-bots-common';

const emptyTools = ['catalog.search'];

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

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setRole('');
    setInstructions('');
    setModel(BOT_MODELS[0]?.id ?? 'grok-4');
    setToolIds(emptyTools);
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
      width={480}
      className="pb-create-dialog"
    >
      <form
        data-testid="create-bot-dialog"
        onSubmit={event => {
          event.preventDefault();
          if (!ready || pending) return;
          onCreate({
            name: name.trim(),
            role: role.trim(),
            instructions: instructions.trim(),
            model,
            toolIds,
          });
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
