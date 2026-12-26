import { screen, waitFor } from '@testing-library/react';
import { config, motto, nickname, vibe } from './fixtures';
import { continueButton, startSetup } from './render-setup';

const twoSteps = config(
  { label: 'Basics', questions: [nickname] },
  { label: 'Style', questions: [vibe, motto] },
);

const firstStep = async () => {
  const user = await startSetup(twoSteps);
  await user.type(screen.getByRole('textbox'), 'Sam');
  await waitFor(() => expect(continueButton()).toBeEnabled());
  await user.click(continueButton());
  await screen.findByRole('heading', { name: 'Style' });

  return user;
};

describe('moving between steps', () => {
  it('shows the position and progress', async () => {
    await startSetup(twoSteps);

    screen.getByText('Step 1 of 2 - Basics');
    screen.getByText('Basics description');
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(
      screen.queryByRole('button', { name: 'Back' }),
    ).not.toBeInTheDocument();
  });

  it('keeps answers when going back', async () => {
    const user = await firstStep();

    await user.click(screen.getByRole('button', { name: 'Back' }));

    await screen.findByRole('heading', { name: 'Basics' });
    expect(screen.getByRole('textbox')).toHaveValue('Sam');
  });

  it('finishes with a summary of every step', async () => {
    const user = await firstStep();

    await user.click(screen.getByRole('button', { name: 'Wild trips' }));
    await user.type(screen.getByRole('textbox'), 'Stay curious');
    await waitFor(() => expect(continueButton()).toBeEnabled());
    await user.click(continueButton());

    await screen.findByRole('heading', {
      name: "Here's your romantic vibe",
    });
    screen.getByText('Sam');
    screen.getByText('Wild trips');
    screen.getByText('Stay curious');
    screen.getByText('couple motto');
  });
});
