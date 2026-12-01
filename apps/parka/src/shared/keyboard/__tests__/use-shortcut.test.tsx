import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useShortcut } from '../use-shortcut';

const Probe = ({
  run,
  withField = false,
  withDialog = false,
}: {
  run: () => void;
  withField?: boolean;
  withDialog?: boolean;
}) => {
  useShortcut('n', run);
  return (
    <>
      {withField && <input aria-label="Szukaj" />}
      {withDialog && <div role="dialog" aria-label="Okno" />}
    </>
  );
};

describe('single-key shortcut', () => {
  it('runs on its key, whatever the letter case', async () => {
    const run = vi.fn();
    const user = userEvent.setup();
    render(<Probe run={run} />);

    await user.keyboard('n');
    await user.keyboard('{Shift>}N{/Shift}');

    expect(run).toHaveBeenCalledTimes(2);
  });

  it('ignores other keys', async () => {
    const run = vi.fn();
    const user = userEvent.setup();
    render(<Probe run={run} />);

    await user.keyboard('m');

    expect(run).not.toHaveBeenCalled();
  });

  it('stays silent while typing in a field', async () => {
    const run = vi.fn();
    const user = userEvent.setup();
    const { getByRole } = render(<Probe run={run} withField />);

    await user.click(getByRole('textbox', { name: 'Szukaj' }));
    await user.keyboard('n');

    expect(run).not.toHaveBeenCalled();
  });

  it('stays silent while a dialog is open', async () => {
    const run = vi.fn();
    const user = userEvent.setup();
    render(<Probe run={run} withDialog />);

    await user.keyboard('n');

    expect(run).not.toHaveBeenCalled();
  });

  it('leaves browser combinations alone', async () => {
    const run = vi.fn();
    const user = userEvent.setup();
    render(<Probe run={run} />);

    await user.keyboard('{Control>}n{/Control}');
    await user.keyboard('{Meta>}n{/Meta}');
    await user.keyboard('{Alt>}n{/Alt}');

    expect(run).not.toHaveBeenCalled();
  });

  it('runs once for a held key', async () => {
    const run = vi.fn();
    const user = userEvent.setup();
    render(<Probe run={run} />);

    await user.keyboard('{n>3/}');

    expect(run).toHaveBeenCalledTimes(1);
  });

  it('stops listening once its owner is gone', async () => {
    const run = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(<Probe run={run} />);
    unmount();

    await user.keyboard('n');

    expect(run).not.toHaveBeenCalled();
  });

  it('runs the latest callback without re-subscribing', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Probe run={first} />);
    rerender(<Probe run={second} />);

    await user.keyboard('n');

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
