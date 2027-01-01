import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { catalog, setupKnowledgeBackend, topic } from './knowledge-backend';

const backend = setupKnowledgeBackend();

const seed = () => {
  backend.state.catalogs = [catalog()];
  backend.state.topics = [
    topic({ id: 't-plan', title: 'Zaplanowany', studyDay: '2026-10-21' }),
    topic({ id: 't-wait', title: 'Czeka w backlogu', studyDay: null }),
    // Has no day, yet it is not in the backlog: the flag is explicit.
    topic({
      id: 't-free',
      title: 'Bez dnia poza backlogiem',
      studyDay: null,
      inBacklog: false,
    }),
    // Has a day, yet it waits in the backlog.
    topic({
      id: 't-held',
      title: 'Z dniem w backlogu',
      studyDay: '2026-10-25',
      inBacklog: true,
    }),
  ];
};

const openAddTopic = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
  );
  await user.click(await screen.findByRole('menuitem', { name: 'Lekcja N' }));
  return within(await screen.findByRole('dialog', { name: 'Nowa lekcja' }));
};

describe('knowledge backlog flag', () => {
  it('counts only flagged topics in the backlog, whatever their day', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await user.click(
      await screen.findByRole('button', { name: 'Backlog 2 (liczba lekcji)' }),
    );

    const dialog = within(
      await screen.findByRole('dialog', { name: 'Backlog' }),
    );
    expect(dialog.getByText('Czeka w backlogu')).toBeVisible();
    expect(dialog.getByText('Z dniem w backlogu')).toBeVisible();
    expect(dialog.queryByText('Bez dnia poza backlogiem')).toBeNull();
    expect(dialog.queryByText('Zaplanowany')).toBeNull();
  });

  it('saves a new topic with the explicit flag next to its day', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const form = await openAddTopic(user);

    await user.type(form.getByLabelText(/Tytuł/), 'Odłożony');
    await user.click(form.getByRole('switch', { name: 'W backlogu' }));
    await user.click(form.getByRole('button', { name: 'Dodaj' }));

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({
      title: 'Odłożony',
      studyDay: '2026-10-20',
      inBacklog: true,
    });
  });

  it('starts a topic added from the backlog with the flag on', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    await user.click(
      (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Lekcja do backlogu' }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Nowa lekcja' }),
    );

    expect(form.getByRole('switch', { name: 'W backlogu' })).toBeChecked();
  });

  it('takes a topic out of the backlog with the switch alone', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Z dniem w backlogu' }),
    );
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Edytuj lekcję: Z dniem w backlogu',
      }),
    );
    const form = within(
      await screen.findByRole('dialog', { name: 'Edytuj lekcję' }),
    );

    await user.click(form.getByRole('switch', { name: 'W backlogu' }));
    await user.click(form.getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({
      id: 't-held',
      studyDay: '2026-10-25',
      inBacklog: false,
    });
    expect(
      await screen.findByRole('button', { name: 'Backlog 1 (liczba lekcji)' }),
    ).toBeVisible();
  });

  it('moving a backlog topic to today takes it out of the backlog', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await user.click(
      await screen.findByRole('button', { name: 'Więcej: Czeka w backlogu' }),
    );

    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Przenieś na dzisiaj lekcję: Czeka w backlogu',
      }),
    );

    await waitFor(() => expect(backend.writes()).toHaveLength(1));
    expect(backend.writes()[0]?.body).toMatchObject({
      id: 't-wait',
      studyDay: '2026-10-20',
      inBacklog: false,
    });
    expect(
      await screen.findByRole('button', { name: 'Backlog 1 (liczba lekcji)' }),
    ).toBeVisible();
  });
});
