import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import {
  catalog,
  category,
  setupKnowledgeBackend,
  topic,
} from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => {
  vi.useRealTimers();
  document.body.style.pointerEvents = '';
});

const seed = () => {
  backend.state.categories = [
    category(),
    category({ id: 'c-it', name: 'IT', position: 1 }),
  ];
  backend.state.catalogs = [
    catalog(),
    catalog({ id: 'k-sql', categoryId: 'c-it', name: 'SQL', position: 1 }),
  ];
  backend.state.tags = [{ id: 'g-key', name: 'klucze', position: 0 }];
  backend.state.topics = [
    topic({ id: 't-1', title: 'Phrasal verbs', tagIds: ['g-key'] }),
    topic({ id: 't-2', title: 'Idiomy', position: 1, doneCount: 4 }),
    topic({ id: 't-3', title: 'Slang', position: 2, doneCount: 1 }),
  ];
};

const openDrawer = async (user: ReturnType<typeof userEvent.setup>) => {
  await screen.findByText('Phrasal verbs');
  await user.click(screen.getByRole('button', { name: 'Filtry' }));
  return within(await screen.findByRole('dialog', { name: /Filtry/ }));
};

describe('filters drawer', () => {
  it('says there is nothing active and keeps clearing disabled', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();

    const drawer = await openDrawer(user);

    expect(drawer.getByText('Zawęź listy tematów.')).toBeVisible();
    expect(drawer.getByRole('button', { name: /Wyczyść/ })).toBeDisabled();
  });

  it('narrows the topics to a tag and counts the active filter', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const drawer = await openDrawer(user);

    await user.click(
      within(drawer.getByRole('group', { name: 'Tag' })).getByRole('button', {
        name: 'klucze',
      }),
    );

    expect(await drawer.findByText('Aktywne filtry: 1.')).toBeVisible();
    expect(
      await drawer.findByRole('button', { name: 'Pokaż tematy: 1' }),
    ).toBeVisible();
  });

  it('switches a pressed tag off with a second press', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const drawer = await openDrawer(user);
    const tag = within(drawer.getByRole('group', { name: 'Tag' })).getByRole(
      'button',
      { name: 'klucze' },
    );

    await user.click(tag);
    expect(tag).toHaveAttribute('aria-pressed', 'true');
    await user.click(tag);

    expect(tag).toHaveAttribute('aria-pressed', 'false');
    expect(drawer.getByText('Zawęź listy tematów.')).toBeVisible();
  });

  it('narrows the topics by progress', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const drawer = await openDrawer(user);

    await user.click(drawer.getByRole('radio', { name: 'Ukończone' }));

    expect(drawer.getByRole('radio', { name: 'Ukończone' })).toBeChecked();
    expect(
      await drawer.findByRole('button', { name: 'Pokaż tematy: 1' }),
    ).toBeVisible();
  });

  it('starts a sort in its natural direction', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const drawer = await openDrawer(user);

    await user.click(drawer.getByRole('radio', { name: 'Data dodania' }));

    expect(window.location.search).toContain('sort=newest');
  });

  it('clears every filter at once but keeps the chosen catalog', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const drawer = await openDrawer(user);
    await user.click(drawer.getByRole('radio', { name: 'Ukończone' }));

    await user.click(drawer.getByRole('button', { name: /Wyczyść/ }));

    expect(drawer.getByRole('radio', { name: 'Wszystkie' })).toBeChecked();
    expect(window.location.search).not.toContain('progress');
  });

  it('closes with the apply button and leaves the filters in the URL', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    const drawer = await openDrawer(user);
    await user.click(drawer.getByRole('radio', { name: 'Nieruszone' }));

    await user.click(drawer.getByRole('button', { name: /Pokaż tematy/ }));

    expect(screen.queryByRole('dialog', { name: /Filtry/ })).toBeNull();
    expect(window.location.search).toContain('progress=untouched');
  });
});
