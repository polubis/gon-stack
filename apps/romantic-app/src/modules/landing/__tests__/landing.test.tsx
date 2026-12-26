import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { captureSubmits } from '@/__tests__/capture-submit';
import { Module } from '@/core/modules/landing';

const navigation = () => within(screen.getByRole('navigation'));

describe('landing page', () => {
  it('offers log in and sign up to a visitor', () => {
    render(<Module />);

    expect(navigation().getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login',
    );
    expect(navigation().getByRole('link', { name: 'Sign up' })).toHaveAttribute(
      'href',
      '/register',
    );
    expect(
      screen.queryByRole('button', { name: 'Log out' }),
    ).not.toBeInTheDocument();
  });

  it('shows who is signed in', () => {
    render(<Module userEmail="sam@example.com" />);

    navigation().getByText('sam@example.com');
    expect(
      navigation().queryByRole('link', { name: 'Sign up' }),
    ).not.toBeInTheDocument();
  });

  it('logs a signed in user out', async () => {
    const user = userEvent.setup();
    render(<Module userEmail="sam@example.com" />);
    const submits = captureSubmits();

    await user.click(screen.getByRole('button', { name: 'Log out' }));

    expect(submits).toEqual([{ action: '/api/auth/logout', fields: {} }]);
  });

  it.each([
    ['How it works', 'From match to meaningful conversation'],
    ['Features', 'Core features'],
    ['Testimonials', 'What couples say'],
  ])('jumps from %s to its section', (link, heading) => {
    const { container } = render(<Module />);

    const href = navigation()
      .getByRole('link', { name: link })
      .getAttribute('href');

    expect(container.querySelector(`${href}`)).toContainElement(
      screen.getByRole('heading', { name: heading }),
    );
  });

  it('leads to registration from both calls to action', () => {
    render(<Module />);

    for (const name of ['Start free', 'Get started']) {
      expect(screen.getByRole('link', { name })).toHaveAttribute(
        'href',
        '/register',
      );
    }
  });
});
