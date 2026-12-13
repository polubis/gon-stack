import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Main } from '../presentation/main';

describe('Home page', () => {
  it('opens with one privacy headline', () => {
    render(<Main />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Privacy first' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('We protect your data and keep it private.'),
    ).toBeInTheDocument();
  });

  it('continues to sign in', () => {
    render(<Main />);

    expect(screen.getByRole('link', { name: 'Continue' })).toHaveAttribute(
      'href',
      '/sign-in/',
    );
  });

  it('offers joining an exam as the second keyboard stop', async () => {
    const user = userEvent.setup();
    render(<Main />);

    await user.tab();
    expect(screen.getByRole('link', { name: 'Continue' })).toHaveFocus();
    await user.tab();

    expect(screen.getByRole('link', { name: 'Join exam' })).toHaveFocus();
  });
});
