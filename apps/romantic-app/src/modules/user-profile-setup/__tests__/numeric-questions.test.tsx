import { screen } from '@testing-library/react';
import { age, config } from './fixtures';
import { continueButton, startSetup } from './render-setup';

const start = () => startSetup(config({ label: 'Basics', questions: [age] }));
const ageBox = () => screen.getByRole('spinbutton');
const increase = () => screen.getByRole('button', { name: 'Increase value' });
const decrease = () => screen.getByRole('button', { name: 'Decrease value' });

describe('number questions', () => {
  it('starts from the default value', async () => {
    await start();

    expect(ageBox()).toHaveValue(18);
  });

  it('steps the value up and down', async () => {
    const user = await start();

    await user.click(increase());
    await user.click(increase());
    await user.click(decrease());

    expect(ageBox()).toHaveValue(19);
  });

  it('does not step below the minimum', async () => {
    const user = await start();

    await user.click(decrease());

    expect(ageBox()).toHaveValue(18);
  });

  it('caps a typed value at the maximum', async () => {
    const user = await start();

    await user.tripleClick(ageBox());
    await user.paste('500');
    await user.click(increase());

    expect(ageBox()).toHaveValue(120);
  });

  it('raises a too small typed value to the minimum', async () => {
    const user = await start();

    await user.tripleClick(ageBox());
    await user.paste('3');

    expect(ageBox()).toHaveValue(18);
  });

  it('shows the chosen number in the summary', async () => {
    const user = await start();

    await user.click(increase());
    await user.click(continueButton());

    await screen.findByText('19');
  });
});
