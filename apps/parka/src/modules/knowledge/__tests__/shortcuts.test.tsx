import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { catalog, setupKnowledgeBackend } from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => vi.useRealTimers());

describe('knowledge keyboard shortcuts', () => {
  it('N opens the new topic form', async () => {
    const user = userEvent.setup();
    backend.state.catalogs = [catalog()];
    renderKnowledge();
    await screen.findAllByRole('button', { name: /^Dodaj$/ });

    await user.keyboard('n');

    expect(
      await screen.findByRole('dialog', { name: 'Nowa lekcja' }),
    ).toBeVisible();
  });

  it('does nothing while typing in a field', async () => {
    const user = userEvent.setup();
    backend.state.catalogs = [catalog()];
    renderKnowledge();
    await screen.findAllByRole('button', { name: /^Dodaj$/ });
    const field = document.createElement('textarea');
    document.body.append(field);

    field.focus();
    await user.keyboard('n');

    expect(screen.queryByRole('dialog')).toBeNull();
    field.remove();
  });

  it('ignores a modified N so browser shortcuts keep working', async () => {
    const user = userEvent.setup();
    backend.state.catalogs = [catalog()];
    renderKnowledge();
    await screen.findAllByRole('button', { name: /^Dodaj$/ });

    await user.keyboard('{Control>}n{/Control}');

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not open a second form while one is already open', async () => {
    const user = userEvent.setup();
    backend.state.catalogs = [catalog()];
    renderKnowledge();
    await screen.findAllByRole('button', { name: /^Dodaj$/ });
    await user.keyboard('n');
    await screen.findByRole('dialog', { name: 'Nowa lekcja' });

    await user.keyboard('n');

    expect(screen.getAllByRole('dialog', { name: 'Nowa lekcja' })).toHaveLength(
      1,
    );
  });

  it('opens a new topic with a capital N as well', async () => {
    const user = userEvent.setup();
    backend.state.catalogs = [catalog()];
    renderKnowledge();
    await screen.findAllByRole('button', { name: /^Dodaj$/ });

    await user.keyboard('N');

    expect(
      await screen.findByRole('dialog', { name: 'Nowa lekcja' }),
    ).toBeVisible();
  });
});
