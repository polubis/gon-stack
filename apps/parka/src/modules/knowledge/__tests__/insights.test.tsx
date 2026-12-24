import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { renderKnowledge } from './render-knowledge';
import { catalog, setupKnowledgeBackend, topic } from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => vi.useRealTimers());

const card = async (name: string) =>
  within(
    (await screen.findByRole('heading', { name })).closest('.rounded-3xl')!,
  );

const seed = () => {
  backend.state.catalogs = [
    catalog(),
    catalog({ id: 'k-sql', categoryId: null, name: 'SQL', position: 1 }),
  ];
  backend.state.tags = [
    { id: 'g-1', name: 'Gramatyka' },
    { id: 'g-2', name: 'Bazy' },
  ];
  backend.state.topics = [
    topic({ id: 't-1', title: 'Phrasal verbs', doneCount: 4, tagIds: ['g-1'] }),
    topic({ id: 't-2', title: 'Idiomy', position: 1, doneCount: 1 }),
    topic({
      id: 't-3',
      title: 'Joiny',
      catalogId: 'k-sql',
      studyDay: null,
      tagIds: ['g-2'],
    }),
  ];
};

describe('knowledge statistics', () => {
  it('shows them below the topics, as cards of one grid like time', async () => {
    seed();
    renderKnowledge();

    const status = (
      await screen.findByRole('heading', { name: 'Status' })
    ).closest('div.rounded-3xl');
    const topics = (await screen.findByText('Phrasal verbs')).closest('li')!;

    expect(
      topics.compareDocumentPosition(status!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(status?.parentElement).toHaveClass(
      'xl:grid',
      'xl:grid-cols-12',
      'gap-3',
      'md:gap-4',
    );
  });

  it('counts only the topics of the picked catalog', async () => {
    seed();
    renderKnowledge();

    const status = await card('Status');
    expect(status.getByText('Ukończone').parentElement).toHaveTextContent('1');
    expect(status.getByText('Rozpoczęte').parentElement).toHaveTextContent('1');
    expect(status.getByText('Nieruszone').parentElement).toHaveTextContent('0');

    const tags = await card('Tagi');
    expect(
      tags.getByRole('progressbar', { name: 'Tag Gramatyka: tematy 1' }),
    ).toBeVisible();
    expect(tags.queryByText('Bazy')).toBeNull();
    expect(
      screen.getByRole('img', { name: 'październik 2026: ukończone 1 z 2' }),
    ).toBeVisible();
  });

  it('follows the picked catalog', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge('?catalog=k-sql');

    const status = await card('Status');
    expect(status.getByText('Nieruszone').parentElement).toHaveTextContent('1');
    expect((await card('Tagi')).getByText('Bazy')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Następny katalog' }));

    expect((await card('Tagi')).getByText('Gramatyka')).toBeVisible();
    expect(screen.queryByText('Bazy')).toBeNull();
  });

  it('leaves out the cards that compare catalogs', async () => {
    seed();
    renderKnowledge();

    await card('Status');

    expect(screen.queryByRole('heading', { name: 'Katalogi' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Kategorie' })).toBeNull();
  });

  it('offers an empty state for tags when none are used', async () => {
    seed();
    backend.state.tags = [];
    renderKnowledge();

    expect(await screen.findByText('Brak tagów')).toBeVisible();
  });

  it('hides them with no topics', async () => {
    backend.state.topics = [];
    backend.state.catalogs = [];
    renderKnowledge();

    expect(await screen.findByText('Nie masz jeszcze wiedzy')).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Status' })).toBeNull();
  });
});
