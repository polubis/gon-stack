import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { linkTargets } from '@/__tests__/link-targets';

import { NameMain } from '../presentation/name-main';

describe('Name test page', () => {
  it('starts from a drafted name and description', () => {
    render(<NameMain />);

    expect(screen.getByRole('textbox', { name: 'Test name' })).toHaveValue(
      'Frontend Core Interview',
    );
    expect(
      screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Description' })
        .value,
    ).toContain('core frontend development concepts');
  });

  it('lets the author rename the test', async () => {
    const user = userEvent.setup();
    render(<NameMain />);
    const name = screen.getByRole('textbox', { name: 'Test name' });

    await user.clear(name);
    await user.type(name, 'Backend screen');

    expect(name).toHaveValue('Backend screen');
  });

  it('continues to picking questions', () => {
    render(<NameMain />);

    expect(linkTargets('Continue')).toEqual(['/tests-select-questions/']);
  });

  it('leaves to the library by Back or Cancel', () => {
    render(<NameMain />);

    expect(linkTargets('Back')).toEqual(['/tests/']);
    expect(linkTargets('Cancel')).toEqual(['/tests/']);
  });
});
