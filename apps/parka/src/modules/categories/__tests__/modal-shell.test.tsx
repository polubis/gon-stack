import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { openModal } from '@/shared/router/modal-stack';
import { ModalShell } from '../presentation/modal-shell';

const MODAL = 'shell-test';

const setup = () => {
  openModal(MODAL);
  render(
    <ModalShell
      modal={MODAL}
      title="Kolory"
      description="Wybierz kolor kategorii"
      data-e2e="categories:delete-dialog"
    >
      <button type="button">Zawartość</button>
    </ModalShell>,
  );
};

afterEach(() => window.history.replaceState(null, '', '/'));

describe('category modal frame', () => {
  it('presents the title with its description and content', () => {
    setup();

    expect(
      screen.getByRole('dialog', { name: 'Kolory' }),
    ).toHaveAccessibleDescription('Wybierz kolor kategorii');
    expect(screen.getByRole('button', { name: 'Zawartość' })).toBeVisible();
  });

  it('puts the keyboard focus in the dialog itself', async () => {
    setup();

    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'Kolory' })).toHaveFocus(),
    );
  });

  it('keeps the keyboard inside the dialog', async () => {
    const user = userEvent.setup();
    setup();

    await user.tab();
    await user.tab();
    await user.tab();

    expect(screen.getByRole('dialog', { name: 'Kolory' })).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it('leaves the URL modal stack when closed with the button', async () => {
    setup();
    expect(window.location.search).toContain(MODAL);

    await userEvent.click(screen.getByRole('button', { name: 'Zamknij' }));

    await waitFor(() => expect(window.location.search).not.toContain(MODAL));
  });

  it('leaves the URL modal stack on Escape', async () => {
    setup();
    expect(window.location.search).toContain(MODAL);

    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(window.location.search).not.toContain(MODAL));
  });
});
