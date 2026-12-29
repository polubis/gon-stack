import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { reel, setupKnowledgeBackend, topic } from './knowledge-backend';

const backend = setupKnowledgeBackend();

const open = async (body = 'Pierwsza') => {
  backend.state.topics = [topic({ reelCount: 1 })];
  backend.state.reels = [reel({ body })];
  renderKnowledge('?modal=topic-reels:t-1');
  return within(
    await screen.findByRole('dialog', { name: 'Rolki: Phrasal verbs' }),
  );
};

describe('reels editor block checks', () => {
  it('refuses a broken quiz and says which question and why', async () => {
    const user = userEvent.setup();
    const dialog = await open();

    await user.click(await dialog.findByLabelText('Nowa rolka'));
    await user.paste(
      '```quiz\ntype: text\nquestion: a?\nanswer: b\n---\ntype: single\nquestion: b?\n- [ ] 1\n- [ ] 2\n```',
    );

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Quiz 1, pytanie 2: Zaznacz poprawną opcję jako `[x]`.',
    );
    expect(dialog.getByRole('button', { name: 'Zapisz' })).toBeDisabled();
  });

  it('refuses a broken diagram and says which one and why', async () => {
    const user = userEvent.setup();
    const dialog = await open();

    await user.click(await dialog.findByLabelText('Nowa rolka'));
    await user.paste(
      '```mermaid\nflowchart LR\n A-->B\n```\n\n```mermaid\nflowchart LR\n A[--> \n```',
    );

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Diagram Mermaid 2 ma błąd: Error at line 2',
    );
    expect(dialog.getByRole('button', { name: 'Zapisz' })).toBeDisabled();
  });

  it('allows saving once the diagram of a stored reel is fixed', async () => {
    const user = userEvent.setup();
    const dialog = await open('```mermaid\nnot a diagram\n```');
    await dialog.findByRole('alert');

    const field = dialog.getByLabelText('Rolka 1');
    await user.clear(field);
    await user.paste('```mermaid\nflowchart LR\n A-->B\n```');

    await waitFor(() => expect(dialog.queryByRole('alert')).toBeNull());
    expect(dialog.getByRole('button', { name: 'Zapisz' })).toBeEnabled();
  });
});
