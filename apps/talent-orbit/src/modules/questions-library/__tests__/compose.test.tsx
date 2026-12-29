import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { ComposeMain } from '../presentation/compose-main';

const question = () => screen.getByRole('textbox', { name: /Question/ });

describe('Compose question page', () => {
  it('starts from a drafted question with its length', () => {
    render(<ComposeMain />);

    expect(question()).toHaveValue('Which hook stores local state?');
    expect(screen.getByText('30/200')).toBeInTheDocument();
  });

  it('stops the question at 200 characters', async () => {
    const user = userEvent.setup();
    render(<ComposeMain />);

    await user.clear(question());
    await user.click(question());
    await user.paste('q'.repeat(230));

    expect(question()).toHaveValue('q'.repeat(200));
  });

  it('marks only useState as the correct option', () => {
    render(<ComposeMain />);

    expect(screen.getByRole('main')).toHaveTextContent(
      /AuseStateCorrectBuseMemoCuseEffectDuseRef/,
    );
  });

  it('offers adding another option', () => {
    render(<ComposeMain />);

    expect(screen.getByRole('button', { name: 'Add option' })).toHaveAttribute(
      'type',
      'button',
    );
  });

  it('moves between the type and review steps', () => {
    render(<ComposeMain />);

    expect(linkTargets('Back')).toEqual(['/questions-library-choose-type/']);
    expect(linkTargets('Continue')).toEqual(['/questions-library-review/']);
  });
});
