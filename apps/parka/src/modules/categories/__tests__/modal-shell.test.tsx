import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openModal, useModalStack } from '@/shared/router/modal-stack';
import { ModalShell } from '../presentation/modal-shell';

const TITLES: Record<string, string> = { first: 'Kategorie', second: 'Kolory' };

/** Renders whatever the URL stack holds, as the category popups do. */
const Stack = () => (
  <>
    {useModalStack().map((modal) => (
      <ModalShell
        key={modal}
        modal={modal}
        title={TITLES[modal]!}
        description={`Opis: ${TITLES[modal]}`}
        data-e2e="categories:list-dialog"
      >
        <button type="button">Akcja</button>
      </ModalShell>
    ))}
  </>
);

const setup = (...modals: string[]) => {
  modals.forEach(openModal);
  const user = userEvent.setup();
  render(<Stack />);
  return { user };
};

const dialog = (name: string) => screen.findByRole('dialog', { name });
const gone = (name: string) =>
  waitFor(() => expect(screen.queryByRole('dialog', { name })).toBeNull());

describe('category popup frame', () => {
  it('presents the title with its description and content', async () => {
    setup('first');

    expect(await dialog('Kategorie')).toHaveAccessibleDescription(
      'Opis: Kategorie',
    );
    expect(screen.getByRole('button', { name: 'Akcja' })).toBeVisible();
  });

  it('puts the keyboard focus on the popup itself', async () => {
    setup('first');

    const popup = await dialog('Kategorie');

    await waitFor(() => expect(popup).toHaveFocus());
  });

  it('keeps the keyboard inside the popup', async () => {
    const { user } = setup('first');
    const popup = await dialog('Kategorie');

    await user.tab();
    await user.tab();
    await user.tab();

    expect(popup).toContainElement(document.activeElement as HTMLElement);
  });

  it('closes with the close button', async () => {
    const { user } = setup('first');
    await dialog('Kategorie');

    await user.click(screen.getByRole('button', { name: 'Zamknij' }));

    await gone('Kategorie');
  });

  it('closes only the topmost popup on Escape', async () => {
    const { user } = setup('first', 'second');
    await dialog('Kolory');

    await user.keyboard('{Escape}');

    await gone('Kolory');
    expect(await dialog('Kategorie')).toBeInTheDocument();
  });

  it('closes on the browser Back button', async () => {
    setup('first');
    await dialog('Kategorie');

    window.history.back();

    await gone('Kategorie');
  });
});
