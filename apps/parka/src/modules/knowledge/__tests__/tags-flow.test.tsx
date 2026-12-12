import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge, openList } from './render-knowledge';
import { setupKnowledgeBackend, topic } from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => {
  vi.useRealTimers();
  document.body.style.pointerEvents = '';
});

const seed = () => {
  backend.state.tags = [
    { id: 'g-sql', name: 'sql', position: 0 },
    { id: 'g-go', name: 'go', position: 1 },
  ];
  backend.state.topics = [topic({ tagIds: ['g-sql'] })];
};

const addTag = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) => {
  const list = await openList(user, 'Tagi');
  await user.click(list.getByRole('button', { name: 'Dodaj' }));
  const form = within(await screen.findByRole('dialog', { name: 'Nowy tag' }));
  if (name) await user.type(form.getByLabelText(/Nazwa/), name);
  await user.click(form.getByRole('button', { name: 'Dodaj' }));
  return form;
};

describe('tags management', () => {
  it('lists the tags of the account', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    const list = await openList(user, 'Tagi');

    expect(list.getByRole('button', { name: 'Edytuj tag: sql' })).toBeVisible();
    expect(list.getByRole('button', { name: 'Edytuj tag: go' })).toBeVisible();
  });

  it('invites to add the first tag when there are none', async () => {
    const user = userEvent.setup();
    renderKnowledge();

    const list = await openList(user, 'Tagi');

    expect(list.getByText('Nie masz jeszcze tagów')).toBeVisible();
    expect(list.getByRole('button', { name: 'Dodaj' })).toBeVisible();
  });

  it('adds a tag at once and saves it on the server', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await addTag(user, 'rust');

    expect(
      await screen.findByRole('button', { name: 'Edytuj tag: rust' }),
    ).toBeVisible();
    expect(backend.writes()[0]?.body).toMatchObject({ name: 'rust' });
  });

  it('refuses an empty name and sends nothing', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    const form = await addTag(user, '');

    expect(await form.findByText('Podaj nazwę tagu.')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('refuses a name that already exists, whatever its case', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    const form = await addTag(user, 'SQL');

    expect(
      await form.findByText('Tag o takiej nazwie już istnieje.'),
    ).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('renames a tag and keeps its own name allowed', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const list = await openList(user, 'Tagi');

    await user.click(list.getByRole('button', { name: 'Edytuj tag: go' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj tag' }),
    );
    const name = form.getByRole('textbox', { name: /Nazwa/ });
    await user.clear(name);
    await user.type(name, 'golang');
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    expect(
      await screen.findByRole('button', { name: 'Edytuj tag: golang' }),
    ).toBeVisible();
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]).toMatchObject({
      method: 'PUT',
      body: { name: 'golang' },
    });
  });

  it('removes a tag only after the confirmation', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const list = await openList(user, 'Tagi');
    await user.click(list.getByRole('button', { name: 'Edytuj tag: go' }));
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj tag' }),
    );

    await user.click(form.getByRole('button', { name: 'Usuń' }));
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Usunąć tag?' }),
    );
    expect(backend.writes()).toHaveLength(0);
    await user.click(confirm.getByRole('button', { name: 'Usuń' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Edytuj tag: go' }),
      ).toBeNull(),
    );
    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.method).toBe('DELETE');
  });

  it('brings a tag back and reports it when the server refuses to add it', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.failWrites = true;
    renderKnowledge();

    await addTag(user, 'rust');

    expect(await screen.findByText('Nie udało się dodać tagu')).toBeVisible();
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Edytuj tag: rust' }),
      ).toBeNull(),
    );
  });
});
