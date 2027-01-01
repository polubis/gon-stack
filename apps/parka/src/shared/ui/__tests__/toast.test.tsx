import { useState, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Toast, type ToastNotice } from '../toast';

const failure = (retry?: () => void): ToastNotice => ({
  tone: 'error',
  title: 'Nie udało się zapisać',
  code: 'THING_SAVE_FAILED',
  description: 'Zmiany nie zostały zapisane.',
  retry,
});

describe('Toast', () => {
  it('shows title, code and description of a failure', () => {
    render(<Toast notice={failure()} onClose={vi.fn()} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Nie udało się zapisaćTHING_SAVE_FAILEDZmiany nie zostały zapisane.',
    );
  });

  it('closes a failure on request', async () => {
    const onClose = vi.fn();
    render(<Toast notice={failure()} onClose={onClose} />);

    await userEvent.click(screen.getByRole('button', { name: 'Zamknij' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('retries and closes a failure', async () => {
    const onClose = vi.fn();
    const retry = vi.fn();
    render(<Toast notice={failure(retry)} onClose={onClose} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Spróbuj ponownie' }),
    );

    expect(retry).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('stays silent on a success', () => {
    render(
      <Toast
        notice={{ tone: 'success', message: 'Zapisano zmiany.' }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByText('Zapisano zmiany.')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('stacks several failures in one group at the top', () => {
    render(
      <>
        <Toast notice={failure()} onClose={vi.fn()} />
        <Toast
          notice={{ ...failure(), title: 'Drugi błąd' } as ToastNotice}
          onClose={vi.fn()}
        />
      </>,
    );

    const [first, second] = screen.getAllByRole('alert');
    expect(first?.parentElement).toBe(second?.parentElement);
    expect(first?.parentElement).toHaveClass('top-4');
  });
});

describe('Toast over an open modal', () => {
  const Host = ({ onClose }: { onClose: () => void }) => {
    const [open, setOpen] = useState(true);
    const [notify, setNotify] = useState(false);
    return (
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Content aria-describedby={undefined}>
            <Dialog.Title>Edycja</Dialog.Title>
            <button type="button" onClick={() => setNotify(true)}>
              Zapisz
            </button>
          </Dialog.Content>
          {notify ? <Toast notice={failure()} onClose={onClose} /> : null}
        </Dialog.Portal>
      </Dialog.Root>
    );
  };

  it('can be dismissed without closing the modal', async () => {
    // Tailwind's `pointer-events-auto` is not loaded in jsdom.
    const ui = userEvent.setup({ pointerEventsCheck: 0 });
    const onClose = vi.fn();
    render(<Host onClose={onClose} />);
    await ui.click(screen.getByRole('button', { name: 'Zapisz' }));

    await ui.click(screen.getByRole('button', { name: 'Zamknij' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog', { name: 'Edycja' })).toBeInTheDocument();
  });
});

describe('Toast over a modal, keyboard only', () => {
  const Modal = ({
    title,
    onOpenChange,
    children,
  }: {
    title: string;
    onOpenChange: (open: boolean) => void;
    children: ReactNode;
  }) => (
    <Dialog.Root open onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Content aria-describedby={undefined}>
          <Dialog.Title>{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );

  const Screen = ({
    retry = () => {},
    stacked = false,
  }: {
    retry?: () => void;
    stacked?: boolean;
  }) => {
    const [open, setOpen] = useState(true);
    const [failed, setFailed] = useState(false);
    const [upper, setUpper] = useState(false);
    const form = (
      <>
        <input aria-label="Nazwa" />
        <button type="button" onClick={() => setFailed(true)}>
          Zapisz
        </button>
      </>
    );
    return (
      <>
        {open ? (
          <Modal title="Edycja" onOpenChange={setOpen}>
            {stacked ? (
              <button type="button" onClick={() => setUpper(true)}>
                Otwórz
              </button>
            ) : (
              form
            )}
          </Modal>
        ) : null}
        {upper ? (
          <Modal title="Kategoria" onOpenChange={setUpper}>
            {form}
          </Modal>
        ) : null}
        {failed ? (
          <Toast notice={failure(retry)} onClose={() => setFailed(false)} />
        ) : null}
      </>
    );
  };

  const button = (name: string) => screen.getByRole('button', { name });
  const field = () => screen.getByRole('textbox', { name: 'Nazwa' });
  const fail = async (ui: ReturnType<typeof userEvent.setup>) => {
    await ui.click(field());
    await ui.tab();
    await ui.keyboard('{Enter}');
  };
  const setup = () => userEvent.setup({ pointerEventsCheck: 0 });

  it('reaches close and retry with Tab and returns to the modal', async () => {
    const ui = setup();
    render(<Screen />);
    await fail(ui);

    await ui.tab();
    expect(button('Zamknij')).toHaveFocus();
    await ui.tab();
    expect(button('Spróbuj ponownie')).toHaveFocus();
    await ui.tab();
    expect(field()).toHaveFocus();
  });

  it('reaches retry with Shift+Tab from the start of the modal', async () => {
    const ui = setup();
    render(<Screen />);
    await fail(ui);
    await ui.click(field());

    await ui.tab({ shift: true });
    expect(button('Spróbuj ponownie')).toHaveFocus();
    await ui.tab({ shift: true });
    expect(button('Zamknij')).toHaveFocus();
    await ui.tab({ shift: true });
    expect(button('Zapisz')).toHaveFocus();
  });

  it('runs the action again and keeps the modal', async () => {
    const ui = setup();
    const retry = vi.fn();
    render(<Screen retry={retry} />);
    await fail(ui);
    await ui.tab();
    await ui.tab();

    await ui.keyboard('{Enter}');

    expect(retry).toHaveBeenCalledOnce();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Edycja' })).toBeInTheDocument();
    expect(button('Zapisz')).toHaveFocus();
  });

  it('closes the toast, not the modal, and returns focus', async () => {
    const ui = setup();
    render(<Screen />);
    await fail(ui);
    await ui.tab();

    await ui.keyboard('{Enter}');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Edycja' })).toBeInTheDocument();
    expect(button('Zapisz')).toHaveFocus();
  });

  it('serves the top one of stacked modals', async () => {
    const ui = setup();
    render(<Screen stacked />);
    await ui.click(button('Otwórz'));
    await fail(ui);

    await ui.tab();
    expect(button('Zamknij')).toHaveFocus();
    await ui.tab();
    await ui.tab();

    expect(field()).toHaveFocus();
  });

  it('still closes the modal on Escape from the toast', async () => {
    const ui = setup();
    render(<Screen />);
    await fail(ui);
    await ui.tab();

    await ui.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps Tab inside the modal when there is no toast', async () => {
    const ui = setup();
    render(<Screen />);
    await ui.click(field());

    await ui.tab({ shift: true });

    expect(button('Zapisz')).toHaveFocus();
  });

  it('shows a success as a plain message when asked to', () => {
    render(
      <Toast
        showSuccess
        notice={{ tone: 'success', message: 'Zapisano zmiany.' }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Zapisano zmiany.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
