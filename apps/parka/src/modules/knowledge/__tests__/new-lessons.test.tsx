import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { setupKnowledgeBackend, topic } from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => vi.useRealTimers());

const row = (title: string) =>
  screen.findByRole('button', { name: new RegExp(`^${title}, rolki`) });

const seed = () => {
  backend.state.topics = [
    topic({ id: 't-1', title: 'Phrasal verbs' }),
    topic({ id: 't-2', title: 'Idiomy', position: 1 }),
  ];
};

/** A visit, then whatever happens elsewhere before the next one. */
const visit = async () => {
  const view = renderKnowledge();
  await row('Phrasal verbs');
  view.unmount();
};

describe('lessons of the knowledge screen', () => {
  it('numbers lessons within their catalog', async () => {
    seed();
    renderKnowledge();

    expect(await row('Phrasal verbs')).toHaveAccessibleDescription('Numer 1');
    expect(await row('Idiomy')).toHaveAccessibleDescription('Numer 2');
    expect(screen.queryByText('Nowe')).toBeNull();
  });

  it('marks a lesson added since the last visit until it is opened', async () => {
    seed();
    await visit();
    backend.state.topics.push(
      topic({ id: 't-3', title: 'Kolokacje', position: 2 }),
    );

    const user = userEvent.setup();
    renderKnowledge();

    expect(await row('Kolokacje')).toHaveAccessibleDescription('Numer 3, nowe');
    expect(await row('Idiomy')).toHaveAccessibleDescription('Numer 2');

    await user.click(await row('Kolokacje'));
    await user.click(await screen.findByRole('button', { name: 'Zamknij' }));

    await waitFor(async () =>
      expect(await row('Kolokacje')).toHaveAccessibleDescription('Numer 3'),
    );
  });

  it('marks a lesson that got new reels', async () => {
    seed();
    await visit();
    backend.state.topics[1] = topic({
      id: 't-2',
      title: 'Idiomy',
      position: 1,
      reelCount: 6,
    });

    renderKnowledge();

    expect(await row('Idiomy')).toHaveAccessibleDescription('Numer 2, nowe');
  });
});
