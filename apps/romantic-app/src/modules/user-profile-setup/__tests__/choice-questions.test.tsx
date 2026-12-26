import { screen, waitFor } from '@testing-library/react';
import { config, coziness, vibe } from './fixtures';
import { continueButton, startSetup } from './render-setup';

const choose = (name: string) => screen.getByRole('button', { name });

describe('choice questions', () => {
  it('waits for a required choice', async () => {
    const user = await startSetup(
      config({ label: 'Style', questions: [vibe] }),
    );
    expect(continueButton()).toBeDisabled();

    await user.click(choose('Wild trips'));

    await waitFor(() => expect(continueButton()).toBeEnabled());
  });

  it('summarises the label of the last choice', async () => {
    const user = await startSetup(
      config({ label: 'Style', questions: [vibe] }),
    );

    await user.click(choose('Wild trips'));
    await user.click(choose('Warm evenings'));
    await user.click(continueButton());

    await screen.findByText('Warm evenings');
    expect(screen.queryByText('warm')).not.toBeInTheDocument();
    expect(screen.queryByText('Wild trips')).not.toBeInTheDocument();
  });

  it('keeps the slider default when untouched', async () => {
    const user = await startSetup(
      config({ label: 'Comfort', questions: [coziness] }),
    );
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '5');

    await user.click(continueButton());

    await screen.findByText('5');
  });

  it('moves the slider with the keyboard', async () => {
    const user = await startSetup(
      config({ label: 'Comfort', questions: [coziness] }),
    );
    const slider = screen.getByRole('slider');

    slider.focus();
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowLeft}');
    expect(slider).toHaveAttribute('aria-valuenow', '6');
    await user.click(continueButton());

    await screen.findByText('6');
  });

  it('keeps the slider inside its range', async () => {
    const user = await startSetup(
      config({ label: 'Comfort', questions: [coziness] }),
    );
    const slider = screen.getByRole('slider');

    slider.focus();
    await user.keyboard('{End}{ArrowRight}');
    expect(slider).toHaveAttribute('aria-valuenow', '10');
    await user.keyboard('{Home}{ArrowLeft}');

    expect(slider).toHaveAttribute('aria-valuenow', '1');
  });
});
