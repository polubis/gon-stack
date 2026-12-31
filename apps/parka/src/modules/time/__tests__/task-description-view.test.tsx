import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Markdown } from '@/modules/knowledge/presentation/markdown';
import { renderTime } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

const DESCRIPTION = '## Plan\n\n- **ważne** testy';

const openDetails = async () => {
  backend.state.tasks = [task({ title: 'Raport', description: DESCRIPTION })];
  const user = userEvent.setup();
  renderTime();
  await user.click(
    await screen.findByRole('button', { name: 'Szczegóły zadania: Raport' }),
  );
  const details = within(await screen.findByRole('dialog'));
  return { user, details };
};

describe('task description view', () => {
  it('opens as a rendered preview', async () => {
    const { details } = await openDetails();

    expect(details.getByRole('tab', { name: 'Podgląd' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(details.getByRole('heading', { name: 'Plan' })).toBeVisible();
    expect(details.getByRole('listitem')).toHaveTextContent('ważne testy');
  });

  it('previews the description exactly as a reel renders it', async () => {
    const { details } = await openDetails();
    const reel = render(<Markdown source={DESCRIPTION} />);

    expect(details.getByRole('tabpanel').innerHTML).toBe(
      reel.container.innerHTML,
    );
  });

  it('switches to the Markdown text and back', async () => {
    const { user, details } = await openDetails();

    await user.click(details.getByRole('tab', { name: 'Markdown' }));

    expect(details.getByRole('tabpanel')).toHaveTextContent(
      '## Plan - **ważne** testy',
    );
    expect(details.queryByRole('heading', { name: 'Plan' })).toBeNull();

    await user.click(details.getByRole('tab', { name: 'Podgląd' }));

    expect(details.getByRole('heading', { name: 'Plan' })).toBeVisible();
  });

  it('switches with the arrow keys', async () => {
    const { user, details } = await openDetails();

    details.getByRole('tab', { name: 'Podgląd' }).focus();
    await user.keyboard('{ArrowRight}');

    const markdown = details.getByRole('tab', { name: 'Markdown' });
    expect(markdown).toHaveFocus();
    expect(markdown).toHaveAttribute('aria-selected', 'true');
  });
});
