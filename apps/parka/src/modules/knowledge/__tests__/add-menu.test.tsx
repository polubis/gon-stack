import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { catalog, setupKnowledgeBackend } from './knowledge-backend';

const backend = setupKnowledgeBackend();

afterEach(() => {
  vi.useRealTimers();
  document.body.style.pointerEvents = '';
});

const OPTIONS = [
  'Lekcja N',
  'Lekcja do backlogu',
  'Katalogi',
  'Kategorie',
  'Tagi',
  'Udostępnione',
];

const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    (await screen.findAllByRole('button', { name: 'Dodaj' }))[0]!,
  );
  return within(await screen.findByRole('menu', { name: 'Dodaj' }));
};

describe('add menu', () => {
  it('offers topics first and the structure lists after them', async () => {
    const user = userEvent.setup();
    renderKnowledge();

    const menu = await openMenu(user);

    const items = menu.getAllByRole('menuitem');
    expect(items).toHaveLength(OPTIONS.length);
    OPTIONS.forEach((name, at) => expect(items[at]).toHaveAccessibleName(name));
  });

  it('focuses the first option and announces the N shortcut of a topic', async () => {
    const user = userEvent.setup();
    renderKnowledge();

    const menu = await openMenu(user);

    expect(menu.getByRole('menuitem', { name: 'Lekcja N' })).toHaveFocus();
    expect(menu.getByRole('menuitem', { name: 'Lekcja N' })).toHaveAttribute(
      'aria-keyshortcuts',
      'N',
    );
  });

  it('moves focus with the arrows and wraps round at both ends', async () => {
    const user = userEvent.setup();
    renderKnowledge();
    const menu = await openMenu(user);

    await user.keyboard('{ArrowUp}');
    expect(menu.getByRole('menuitem', { name: 'Udostępnione' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(menu.getByRole('menuitem', { name: 'Lekcja N' })).toHaveFocus();
  });

  it('jumps to the last and the first option with End and Home', async () => {
    const user = userEvent.setup();
    renderKnowledge();
    const menu = await openMenu(user);

    await user.keyboard('{End}');
    expect(menu.getByRole('menuitem', { name: 'Udostępnione' })).toHaveFocus();
    await user.keyboard('{Home}');

    expect(menu.getByRole('menuitem', { name: 'Lekcja N' })).toHaveFocus();
  });

  it('opens the topic form from the keyboard', async () => {
    const user = userEvent.setup();
    backend.state.catalogs = [catalog()];
    renderKnowledge();
    await openMenu(user);

    await user.keyboard('{Enter}');

    expect(
      await screen.findByRole('dialog', { name: 'Nowa lekcja' }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', {
        name: 'Edytuj na pełnym ekranie: Opis lekcji',
      }),
    ).toBeInTheDocument();
  });

  it('opens a list, not a form, for the structure options', async () => {
    const user = userEvent.setup();
    renderKnowledge();
    const menu = await openMenu(user);

    await user.click(menu.getByRole('menuitem', { name: 'Tagi' }));

    expect(await screen.findByRole('dialog', { name: 'Tagi' })).toBeVisible();
    expect(screen.queryByRole('dialog', { name: 'Nowy tag' })).toBeNull();
  });

  it.each(['Lekcja N', 'Tagi'])(
    'returns focus to Dodaj after closing what %s opened',
    async (option) => {
      const user = userEvent.setup();
      backend.state.catalogs = [catalog()];
      renderKnowledge();
      const trigger = (
        await screen.findAllByRole('button', { name: 'Dodaj' })
      )[0]!;
      const menu = await openMenu(user);

      await user.click(menu.getByRole('menuitem', { name: option }));
      await screen.findByRole('dialog');
      await user.keyboard('{Escape}');

      await waitFor(() => expect(trigger).toHaveFocus());
    },
  );

  it('closes on Escape without opening anything', async () => {
    const user = userEvent.setup();
    renderKnowledge();
    await openMenu(user);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu', { name: 'Dodaj' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
