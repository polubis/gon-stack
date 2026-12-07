import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import {
  catalog,
  category,
  setupKnowledgeBackend,
  topic,
} from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => vi.useRealTimers());

const card = async (name: string) =>
  within(
    (await screen.findByRole('heading', { name })).closest('.rounded-3xl')!,
  );

const seed = () => {
  backend.state.categories = [category()];
  backend.state.catalogs = [
    catalog(),
    catalog({ id: 'k-sql', categoryId: null, name: 'SQL', position: 1 }),
  ];
  backend.state.tags = [{ id: 'g-1', name: 'Gramatyka' }];
  backend.state.topics = [
    topic({ id: 't-1', title: 'Phrasal verbs', doneCount: 4, tagIds: ['g-1'] }),
    topic({ id: 't-2', title: 'Idiomy', position: 1, doneCount: 1 }),
    topic({ id: 't-3', title: 'Joiny', catalogId: 'k-sql', studyDay: null }),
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

  it('splits topics by status across the library', async () => {
    seed();
    renderKnowledge();

    const status = await card('Status');

    expect(status.getByText('Ukończone').parentElement).toHaveTextContent('1');
    expect(status.getByText('Rozpoczęte').parentElement).toHaveTextContent('1');
    expect(status.getByText('Nieruszone').parentElement).toHaveTextContent('1');
  });

  it('groups topics by category, with the uncategorised ones named', async () => {
    seed();
    renderKnowledge();

    const categories = await card('Kategorie');

    expect(categories.getByText('Języki')).toBeVisible();
    expect(categories.getByText('Bez kategorii')).toBeVisible();
  });

  it('shows finished reels of each catalog as a progress bar', async () => {
    seed();
    renderKnowledge();

    await card('Katalogi');

    expect(
      screen.getByRole('progressbar', {
        name: 'Katalog Angielski: ukończone rolki 5 z 8',
      }),
    ).toHaveAttribute('aria-valuenow', '63');
  });

  it('ranks tags and charts topics over months', async () => {
    seed();
    renderKnowledge();

    const tags = await card('Tagi');
    expect(
      tags.getByRole('progressbar', { name: 'Tag Gramatyka: tematy 1' }),
    ).toBeVisible();
    expect(
      await screen.findByRole('img', {
        name: 'październik 2026: ukończone 1 z 3',
      }),
    ).toBeVisible();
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
