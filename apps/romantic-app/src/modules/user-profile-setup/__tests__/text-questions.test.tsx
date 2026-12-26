import { screen, waitFor } from '@testing-library/react';
import { config, motto, nickname } from './fixtures';
import { continueButton, startSetup } from './render-setup';

const answerBox = () => screen.getByRole('textbox');

describe('text questions', () => {
  it('waits for a required answer', async () => {
    const user = await startSetup(
      config({ label: 'Basics', questions: [nickname] }),
    );
    expect(continueButton()).toBeDisabled();

    await user.type(answerBox(), 'Sam');

    await waitFor(() => expect(continueButton()).toBeEnabled());
  });

  it('stops typing at the maximum length', async () => {
    const user = await startSetup(
      config({ label: 'Basics', questions: [nickname] }),
    );

    await user.type(answerBox(), 'x'.repeat(31));

    expect(answerBox()).toHaveValue('x'.repeat(30));
  });

  it('lets an optional question stay empty', async () => {
    const user = await startSetup(
      config({ label: 'Basics', questions: [motto] }),
    );
    await waitFor(() => expect(continueButton()).toBeEnabled());

    await user.click(continueButton());

    await screen.findByText('Not set');
  });

  it('submits an answer with the Enter key', async () => {
    const user = await startSetup(
      config({ label: 'Basics', questions: [nickname] }),
    );

    await user.type(answerBox(), 'Sam');
    await waitFor(() => expect(continueButton()).toBeEnabled());
    await user.keyboard('{Enter}');

    await screen.findByText('Sam');
  });

  it('marks only the required question', async () => {
    await startSetup(config({ label: 'Basics', questions: [nickname, motto] }));
    const mark = (label: string) =>
      screen.getByText(label).querySelector('[aria-hidden="true"]');

    expect(mark('Nickname')).toBeInTheDocument();
    expect(mark('Your motto')).not.toBeInTheDocument();
  });
});
