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
      await screen.findByRole('dialog', { name: 'Nowy temat' }),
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
});
