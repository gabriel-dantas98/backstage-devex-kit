import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateBotDialog } from './CreateBotDialog';

describe('CreateBotDialog', () => {
  it('creates a bot with name, role, instructions, model and tools', async () => {
    const onCreate = jest.fn();
    render(
      <CreateBotDialog
        isOpen
        onOpenChange={() => undefined}
        onCreate={onCreate}
      />,
    );

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Nome' }),
      'Auditor',
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Cargo' }),
      'Segurança',
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Instruções' }),
      'Revisa permissões novas.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Criar bot' }));

    expect(onCreate).toHaveBeenCalledWith({
      name: 'Auditor',
      role: 'Segurança',
      instructions: 'Revisa permissões novas.',
      model: 'grok-4',
      toolIds: ['catalog.search'],
    });
  });

  it('sends the avatar chosen from the radio group', async () => {
    const onCreate = jest.fn();
    render(
      <CreateBotDialog
        isOpen
        onOpenChange={() => undefined}
        onCreate={onCreate}
      />,
    );

    expect(screen.getByRole('radio', { name: 'Automático' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Visor' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Nome' }),
      'Auditor',
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Cargo' }),
      'Segurança',
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Instruções' }),
      'Revisa permissões novas.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Criar bot' }));

    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({ avatarPreset: 'visor' }),
    );
  });
});
