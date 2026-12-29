import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';
import { watchSubmit } from '@/__tests__/watch-submit';

import { CreateMain } from '../presentation/create-main';

describe('Create knowledge bank page', () => {
  it('asks for a name and a longer description', async () => {
    const user = userEvent.setup();
    render(<CreateMain />);
    const name = screen.getByRole('textbox', { name: 'Name' });
    const description = screen.getByRole('textbox', { name: 'Description' });

    await user.type(name, 'Platform');
    await user.type(description, 'Cloud{Enter}and infra');

    expect(name).toHaveValue('Platform');
    expect(description).toHaveValue('Cloud\nand infra');
  });

  it('starts private and owned by the team', () => {
    render(<CreateMain />);

    expect(screen.getByRole('button', { name: 'Private' })).toBeEnabled();
    expect(
      screen.getByRole('button', { name: /Team Orbit/ }),
    ).toBeInTheDocument();
  });

  it('sends the form with the create button', async () => {
    const user = userEvent.setup();
    const sent = watchSubmit();
    render(<CreateMain />);

    await user.click(screen.getByRole('button', { name: 'Create bank' }));

    expect(sent.current).not.toBeNull();
  });

  it('leaves to the banks list by Back or Cancel', () => {
    render(<CreateMain />);

    expect(linkTargets('Back')).toEqual(['/knowledge-bank/']);
    expect(linkTargets('Cancel')).toEqual(['/knowledge-bank/']);
  });
});
