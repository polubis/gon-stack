import { useEffect } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Main } from '../presentation/main';
import type { WalkthroughStep, WalkthroughStepId } from '../domain/models';

const Picture = () => <svg />;

const steps: WalkthroughStep[] = [
  {
    id: 1 as WalkthroughStepId,
    illustration: Picture,
    title: 'Step one',
    body: 'First step body',
    cta: 'Next',
  },
  {
    id: 2 as WalkthroughStepId,
    illustration: Picture,
    title: 'Step two',
    body: 'Second step body',
    cta: 'Finish',
  },
];

describe('Shared walkthrough works when', () => {
  it('shows the first step on mount', () => {
    render(<Main steps={steps} onFinish={vi.fn()} />);

    screen.getByRole('heading', { name: 'Step one' });
    screen.getByText('First step body');
  });

  it('advances to the next step and finishes as completed on the last one', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Main steps={steps} onFinish={onFinish} />);

    await user.click(screen.getByRole('button', { name: 'Next' }));
    screen.getByRole('heading', { name: 'Step two' });
    await user.click(screen.getByRole('button', { name: 'Finish' }));

    expect(onFinish).toHaveBeenCalledWith('completed');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('offers no way back on the first step', () => {
    render(<Main steps={steps} onFinish={vi.fn()} />);

    expect(
      screen.queryByRole('button', { name: 'Wstecz' }),
    ).not.toBeInTheDocument();
  });

  it('goes back to the previous step', async () => {
    const user = userEvent.setup();
    render(<Main steps={steps} onFinish={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await user.click(screen.getByRole('button', { name: 'Wstecz' }));

    screen.getByRole('heading', { name: 'Step one' });
  });

  it('pages with arrow keys but never finishes by keyboard alone', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Main steps={steps} onFinish={onFinish} />);

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.keyboard('{ArrowLeft}');
    screen.getByRole('heading', { name: 'Step one' });
    await user.keyboard('{ArrowRight}');
    await user.keyboard('{ArrowRight}');

    screen.getByRole('heading', { name: 'Step two' });
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('finishes as skipped', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Main steps={steps} onFinish={onFinish} />);

    await user.click(screen.getByRole('button', { name: 'Pomiń' }));

    expect(onFinish).toHaveBeenCalledWith('skipped');
  });

  it('offers back in place of skip after the first step', async () => {
    const user = userEvent.setup();
    render(<Main steps={steps} onFinish={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Next' }));

    screen.getByRole('button', { name: 'Wstecz' });
    expect(
      screen.queryByRole('button', { name: 'Pomiń' }),
    ).not.toBeInTheDocument();
  });
});

const mounts = { count: 0 };
const Scene = () => {
  useEffect(() => {
    mounts.count++;
  }, []);
  return <svg />;
};

const tour: WalkthroughStep[] = [
  {
    id: 1 as WalkthroughStepId,
    illustration: Scene,
    title: 'Hello',
    body: 'Start here',
    cta: 'Next',
    group: 'Start',
    tryHref: '/app/dashboard/',
  },
  {
    id: 2 as WalkthroughStepId,
    illustration: Scene,
    title: 'Expenses',
    body: 'Add one',
    cta: 'Next',
    group: 'Money',
  },
  {
    id: 3 as WalkthroughStepId,
    illustration: Scene,
    title: 'Limits',
    body: 'Set one',
    cta: 'Next',
    group: 'Money',
    tryHref: '/app/',
  },
  {
    id: 4 as WalkthroughStepId,
    illustration: Scene,
    title: 'Tasks',
    body: 'Plan them',
    cta: 'Done',
    group: 'Time',
  },
];

const reduceMotion = (reduce: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: reduce && query.includes('reduce'),
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );

describe('Grouped walkthrough works when', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    mounts.count = 0;
  });

  it('jumps to the first step of a chapter', async () => {
    const user = userEvent.setup();
    render(<Main steps={tour} onFinish={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Time' }));

    screen.getByRole('heading', { name: 'Tasks' });
    expect(screen.getByRole('button', { name: 'Time' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('jumps to a step of the chapter by its dot', async () => {
    const user = userEvent.setup();
    render(<Main steps={tour} onFinish={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Money' }));

    await user.click(screen.getByRole('button', { name: 'Limits' }));

    screen.getByRole('heading', { name: 'Limits' });
    screen.getByRole('list', { name: 'Krok 3 z 4' });
  });

  it('pauses the scene and plays it again on the next step', async () => {
    const user = userEvent.setup();
    render(<Main steps={tour} onFinish={vi.fn()} />);

    await user.click(
      screen.getByRole('button', { name: 'Wstrzymaj animację' }),
    );
    screen.getByRole('button', { name: 'Wznów animację' });
    await user.click(screen.getByRole('button', { name: 'Next' }));

    screen.getByRole('button', { name: 'Wstrzymaj animację' });
  });

  it('replays the scene from its start', async () => {
    const user = userEvent.setup();
    render(<Main steps={tour} onFinish={vi.fn()} />);
    const before = mounts.count;

    await user.click(screen.getByRole('button', { name: 'Odtwórz ponownie' }));

    expect(mounts.count).toBe(before + 1);
    screen.getByRole('heading', { name: 'Hello' });
  });

  it('ends as completed and names the feature to open with "Spróbuj"', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    render(<Main steps={tour} onFinish={onFinish} />);

    await user.click(screen.getByRole('button', { name: 'Spróbuj: Hello' }));

    expect(onFinish).toHaveBeenCalledWith('completed', '/app/dashboard/');
  });

  it('offers no "Spróbuj" for a step without a feature to open', async () => {
    const user = userEvent.setup();
    render(<Main steps={tour} onFinish={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(
      screen.queryByRole('button', { name: /Spróbuj/ }),
    ).not.toBeInTheDocument();
  });

  it('shows a still scene without pause or replay when motion is reduced', () => {
    reduceMotion(true);
    render(<Main steps={tour} onFinish={vi.fn()} />);

    screen.getByText('Start here');
    expect(
      screen.queryByRole('button', { name: 'Wstrzymaj animację' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Odtwórz ponownie' }),
    ).not.toBeInTheDocument();
    screen.getByRole('button', { name: 'Spróbuj: Hello' });
  });

  it('focuses "next" when asked, so Enter walks it', async () => {
    const user = userEvent.setup();
    render(<Main steps={tour} onFinish={vi.fn()} autoFocusPrimary />);

    await user.keyboard('{Enter}');

    screen.getByRole('heading', { name: 'Expenses' });
  });
});
