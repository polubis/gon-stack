import { screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { consent, type ConsentConfig, type ConsentHandle } from '../consent.js';
import { config, seed, stored } from './support.js';

type Types = 'necessary' | 'performance' | 'marketing';
type Handle = ConsentHandle<Types>;

let handle: Handle | undefined;

const mount = (overrides: Partial<ConsentConfig<Types>> = {}) => {
  handle = consent<Types>({ ...config, ...overrides });
};

beforeEach(() => {
  window.localStorage.clear();
  document.body.innerHTML = '<main>Page</main>';
});

afterEach(() => {
  handle?.destroy();
  handle = undefined;
  vi.restoreAllMocks();
});

describe('consent banner', () => {
  test('asks for a decision on the first visit', async () => {
    mount();

    expect(
      await screen.findByRole('dialog', { name: 'Your privacy' }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Read the policy' }),
    ).toHaveAttribute('href', '/privacy/');
  });

  test('blocks the page behind until a choice is made', async () => {
    mount();
    await screen.findByRole('dialog');

    expect(screen.queryByRole('main')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));

    expect(screen.getByRole('main')).toBeVisible();
  });

  test('cannot be closed with Escape', async () => {
    mount();
    await screen.findByRole('dialog');

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('dialog')).toBeVisible();
  });

  test('moves focus into the dialog and keeps it there', async () => {
    mount();
    await screen.findByRole('dialog');

    expect(screen.getByRole('link', { name: 'Read the policy' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Accept' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'Read the policy' })).toHaveFocus();
  });

  test('skips the banner when a valid decision is stored', async () => {
    seed({ necessary: true, performance: false, marketing: false });
    mount();

    expect(
      await screen.findByRole('button', { name: 'Cookie settings' }),
    ).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('asks again when the stored decision expired', async () => {
    const old = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000).toISOString();
    seed({ necessary: true, performance: true, marketing: true }, old);
    mount();

    expect(await screen.findByRole('dialog')).toBeVisible();
  });

  test('stays closed in manual mode but keeps the reopen trigger', async () => {
    mount({ manual: true });

    expect(
      await screen.findByRole('button', { name: 'Cookie settings' }),
    ).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('consent decisions', () => {
  test('accepts every type in one click', async () => {
    mount();
    await screen.findByRole('dialog');

    await userEvent.click(screen.getByRole('button', { name: 'Accept' }));

    expect(stored()?.preferences).toEqual({
      necessary: true,
      performance: true,
      marketing: true,
    });
    expect(
      screen.getByRole('button', { name: 'Cookie settings' }),
    ).toBeVisible();
  });

  test('rejects optional types in one click', async () => {
    mount();
    await screen.findByRole('dialog');

    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));

    expect(stored()?.preferences).toEqual({
      necessary: true,
      performance: false,
      marketing: false,
    });
  });

  test('saves only the picked types', async () => {
    mount();
    await screen.findByRole('dialog');
    await userEvent.click(screen.getByRole('button', { name: 'Customize' }));

    expect(screen.getByRole('switch', { name: 'Necessary' })).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Necessary' })).toBeChecked();
    await userEvent.click(screen.getByRole('switch', { name: 'Performance' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save choice' }));

    expect(stored()?.preferences).toEqual({
      necessary: true,
      performance: true,
      marketing: false,
    });
  });

  test('goes back to the banner when no decision exists', async () => {
    mount();
    await screen.findByRole('dialog');
    await userEvent.click(screen.getByRole('button', { name: 'Customize' }));

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByRole('dialog', { name: 'Your privacy' })).toBeVisible();
    expect(stored()).toBeNull();
  });

  test('closes fully on back once a decision exists', async () => {
    seed({ necessary: true, performance: false, marketing: false });
    mount();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Cookie settings' }),
    );
    expect(
      screen.getByRole('switch', { name: 'Performance' }),
    ).not.toBeChecked();

    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('reports the stored choice and every new decision', async () => {
    seed({ necessary: true, performance: true, marketing: false });
    const onChange = vi.fn();
    mount({ onChange });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Cookie settings' }),
    );

    expect(onChange).toHaveBeenLastCalledWith({
      necessary: true,
      performance: true,
      marketing: false,
    });
    await userEvent.click(screen.getByRole('switch', { name: 'Performance' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save choice' }));

    expect(onChange).toHaveBeenLastCalledWith({
      necessary: true,
      performance: false,
      marketing: false,
    });
  });

  test('reloads the page when a type that cannot be unloaded is withdrawn', async () => {
    seed({ necessary: true, performance: true, marketing: false });
    const reload = vi.fn();
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      reload,
    });
    mount({ reloadOnWithdraw: ['performance'] });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Cookie settings' }),
    );
    await userEvent.click(screen.getByRole('switch', { name: 'Performance' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save choice' }));

    await waitFor(() => expect(reload).toHaveBeenCalledOnce());
  });
});

describe('consent variants', () => {
  test('lets a dismissible banner be closed without a decision', async () => {
    mount({
      dismissible: true,
      copy: {
        ...config.copy,
        banner: { ...config.copy.banner, dismissLabel: 'Dismiss notice' },
      },
    });
    await screen.findByRole('region', { name: 'Your privacy' });
    expect(screen.getByRole('main')).toBeVisible();

    await userEvent.click(
      screen.getByRole('button', { name: 'Dismiss notice' }),
    );

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(stored()).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Cookie settings' }),
    ).not.toBeInTheDocument();
  });

  test('closes dismissible preferences with Escape', async () => {
    mount({ dismissible: true });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Customize' }),
    );
    expect(screen.getByRole('dialog', { name: 'Preferences' })).toBeVisible();

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('confirms a saved decision with a toast', async () => {
    mount({
      copy: {
        ...config.copy,
        saved: { message: 'Preferences saved', dismissLabel: 'Dismiss' },
      },
    });
    await screen.findByRole('dialog');

    await userEvent.click(screen.getByRole('button', { name: 'Accept' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Preferences saved',
    );
  });

  test('follows a host-owned preferences route', async () => {
    let open = false;
    const listeners = new Set<() => void>();
    const route = {
      isOpen: () => open,
      open: () => {
        open = true;
        listeners.forEach((l) => l());
      },
      close: () => {
        open = false;
        listeners.forEach((l) => l());
      },
      subscribe: (l: () => void) => {
        listeners.add(l);
        return () => listeners.delete(l);
      },
    };
    mount({ route });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Customize' }),
    );
    expect(open).toBe(true);

    route.close();

    expect(screen.getByRole('dialog', { name: 'Your privacy' })).toBeVisible();
  });

  test('applies the class prefix to every generated element', async () => {
    mount({ prefix: 'acme' });
    await screen.findByRole('dialog');

    const classes = Array.from(
      document.querySelectorAll('[data-compliance-root] *'),
    ).flatMap((node) => Array.from(node.classList));

    expect(classes.length).toBeGreaterThan(0);
    expect(classes.every((name) => name.startsWith('acme-'))).toBe(true);
  });

  test('rejects an invalid class prefix', () => {
    expect(() => mount({ prefix: 'Bad Prefix' })).toThrow(/prefix/);
  });

  test('exposes the configured e2e ids', async () => {
    mount({ e2e: { banner: 'cookies:banner', accept: 'cookies:accept-all' } });
    await screen.findByRole('dialog');

    expect(
      document.querySelector('[data-e2e="cookies:banner"]'),
    ).not.toBeNull();
    expect(
      document.querySelector('[data-e2e="cookies:accept-all"]'),
    ).not.toBeNull();
  });
});
