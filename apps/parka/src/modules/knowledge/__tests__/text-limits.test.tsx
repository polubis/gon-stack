import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import {
  catalog,
  reel,
  setupKnowledgeBackend,
  topic,
} from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => vi.useRealTimers());

const open = async (modal: string, dialog: string) => {
  backend.state.catalogs = [catalog()];
  backend.state.topics = [topic({ reelCount: 1 })];
  backend.state.reels = [reel()];
  renderKnowledge(`?modal=${modal}`);
  return within(await screen.findByRole('dialog', { name: dialog }));
};

const paste = async (field: HTMLElement, length: number) => {
  const user = userEvent.setup();
  await user.clear(field);
  await user.paste('a'.repeat(length));
};

describe('long knowledge texts', () => {
  it.each([
    ['catalog-new', 'Nowy katalog'],
    ['topic-new', 'Nowa lekcja'],
  ])('takes a description of 750 characters in %s', async (modal, name) => {
    const dialog = await open(modal, name);
    const field = dialog.getByLabelText('Opis');

    await paste(field, 800);

    expect(field).toHaveValue('a'.repeat(750));
  });

  it.each(['Rolka 1', 'Nowa rolka'])(
    'takes 12000 characters in %s',
    async (label) => {
      const dialog = await open('topic-reels:t-1', 'Rolki: Phrasal verbs');
      const field = await dialog.findByLabelText(label);

      await paste(field, 12100);

      expect(field).toHaveValue('a'.repeat(12000));
    },
  );
});
