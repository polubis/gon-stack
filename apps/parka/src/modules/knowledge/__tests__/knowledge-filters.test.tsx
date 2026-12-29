import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { catalog, setupKnowledgeBackend, topic } from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => vi.useRealTimers());

const seed = () => {
  backend.state.catalogs = [
    catalog(),
    catalog({ id: 'k-sql', name: 'SQL', position: 1 }),
    catalog({ id: 'k-go', name: 'Go', position: 2 }),
  ];
  backend.state.topics = [
    topic({ id: 't-1', title: 'Phrasal verbs', doneCount: 1 }),
    topic({ id: 't-2', title: 'Idiomy', position: 1, studyDay: '2026-10-21' }),
    topic({ id: 't-3', title: 'Zaległy temat', position: 2, studyDay: null }),
    topic({
      id: 't-sql',
      catalogId: 'k-sql',
      title: 'Joiny',
      reelCount: 2,
      doneCount: 2,
      studyDay: '2026-11-05',
    }),
    topic({ id: 't-go', catalogId: 'k-go', title: 'Gorutyny', reelCount: 0 }),
  ];
};

describe('knowledge filters', () => {
  it('switches the catalog from the filters panel like the main picker', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');

    await user.click(screen.getByRole('button', { name: 'Filtry' }));
    const drawer = within(
      await screen.findByRole('dialog', { name: /Filtry/ }),
    );
    await user.click(drawer.getByRole('button', { name: /Wybierz katalog: / }));
    await user.click(await screen.findByRole('button', { name: 'Go' }));

    expect(
      drawer.getByRole('button', { name: 'Pokaż tematy: 1' }),
    ).toBeVisible();
    await user.click(drawer.getByRole('button', { name: /Pokaż tematy/ }));
    expect(await screen.findByText('Gorutyny')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();
  });

  it('narrows the list by phrase and names it in the empty message', async () => {
    const user = userEvent.setup();
    seed();
    renderKnowledge();
    await screen.findByText('Phrasal verbs');

    await user.click(screen.getByRole('button', { name: 'Filtry' }));
    const drawer = within(
      await screen.findByRole('dialog', { name: /Filtry/ }),
    );
    await user.type(
      drawer.getByRole('searchbox', { name: 'Szukaj w tematach' }),
      'idio',
    );
    await user.click(drawer.getByRole('button', { name: /Pokaż tematy/ }));

    expect(await screen.findByText('Idiomy')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();

    await user.click(
      screen.getByRole('button', { name: /Filtry 1 \(aktywne\)/ }),
    );
    const again = within(await screen.findByRole('dialog', { name: /Filtry/ }));
    await user.clear(
      again.getByRole('searchbox', { name: 'Szukaj w tematach' }),
    );
    await user.type(
      again.getByRole('searchbox', { name: 'Szukaj w tematach' }),
      'zzz',
    );
    await user.click(again.getByRole('button', { name: /Pokaż tematy/ }));

    expect(await screen.findByText('Brak wyników dla „zzz”')).toBeVisible();
  });

  it('keeps the filters after leaving the view and after a reload', async () => {
    const user = userEvent.setup();
    seed();
    const first = renderKnowledge();
    await screen.findByText('Phrasal verbs');
    await user.click(screen.getByRole('button', { name: 'Filtry' }));
    const drawer = within(
      await screen.findByRole('dialog', { name: /Filtry/ }),
    );
    await user.type(
      drawer.getByRole('searchbox', { name: 'Szukaj w tematach' }),
      'idio',
    );
    await user.click(drawer.getByRole('button', { name: /Pokaż tematy/ }));
    await screen.findByText('Idiomy');
    first.unmount();

    // Back on the view with a clean URL: the choice is still there.
    renderKnowledge();

    expect(await screen.findByText('Idiomy')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();
    expect(
      screen.getByRole('button', { name: /Filtry 1 \(aktywne\)/ }),
    ).toBeInTheDocument();
  });

  it('filters by progress through the URL params', async () => {
    seed();
    renderKnowledge('?progress=untouched');

    expect(await screen.findByText('Idiomy')).toBeVisible();
    expect(screen.queryByText('Phrasal verbs')).toBeNull();
  });
});

describe('long topic list', () => {
  it('folds extra topics behind a button that opens all of them in a modal', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.topics = Array.from({ length: 8 }, (_, i) =>
      topic({ id: `t-${i}`, title: `Temat ${i + 1}`, position: i }),
    );
    renderKnowledge();

    expect(await screen.findByText('Temat 6')).toBeVisible();
    expect(screen.queryByText('Temat 7')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Pokaż wszystkie' }));

    const dialog = within(
      await screen.findByRole('dialog', { name: 'Tematy' }),
    );
    expect(dialog.getByText('Temat 8')).toBeVisible();
    expect(
      dialog.queryByRole('button', { name: /Pokaż wszystkie/ }),
    ).toBeNull();
  });
});
