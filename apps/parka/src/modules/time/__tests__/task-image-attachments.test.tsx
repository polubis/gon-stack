import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTime } from './render-time';
import { setupTimeBackend, task } from './time-backend';

const backend = setupTimeBackend();

afterEach(() => vi.useRealTimers());

const FILE = {
  id: 'a-1',
  name: 'umowa.pdf',
  size: 2048,
  mime: 'application/pdf',
  status: 'ready',
};

const openDetails = async (user: ReturnType<typeof userEvent.setup>) => {
  renderTime();
  await user.click(
    await screen.findByRole('button', {
      name: 'Szczegóły zadania: Raport miesięczny',
    }),
  );
  return within(await screen.findByRole('dialog'));
};

const PHOTO = {
  id: 'a-2',
  name: 'wakacje.webp',
  size: 1024 * 1024,
  mime: 'image/webp',
  status: 'ready',
};

const modalsInUrl = () =>
  new URLSearchParams(window.location.search).getAll('modal');

describe('image attachments', () => {
  it('shows a thumbnail only for images', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [FILE, PHOTO];

    const details = await openDetails(user);

    expect(
      await details.findByRole('button', {
        name: 'Otwórz podgląd: wakacje.webp',
      }),
    ).toBeVisible();
    expect(
      details.queryByRole('button', { name: 'Otwórz podgląd: umowa.pdf' }),
    ).toBeNull();
  });

  const openPhoto = async (user: ReturnType<typeof userEvent.setup>) => {
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [PHOTO];
    const details = await openDetails(user);
    await user.click(
      await details.findByRole('button', {
        name: 'Otwórz podgląd: wakacje.webp',
      }),
    );
    return screen.findByRole('dialog', { name: 'wakacje.webp' });
  };

  it('opens the image full screen in the URL stack', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [PHOTO];
    const details = await openDetails(user);

    await user.click(
      await details.findByRole('button', {
        name: 'Otwórz podgląd: wakacje.webp',
      }),
    );

    const viewer = await screen.findByRole('dialog', {
      name: 'wakacje.webp',
    });
    expect(
      within(viewer).getByRole('img', { name: 'wakacje.webp' }),
    ).toBeVisible();
    expect(modalsInUrl()).toEqual(['task-view:t-1', 'attachment-view:a-2']);
    expect(viewer).toContainElement(document.activeElement as HTMLElement);
  });

  it('closes the full screen image with Esc', async () => {
    const user = userEvent.setup();
    await openPhoto(user);

    await user.keyboard('{Escape}');

    await waitFor(() => expect(modalsInUrl()).toEqual(['task-view:t-1']));
    expect(screen.queryByRole('dialog', { name: 'wakacje.webp' })).toBeNull();
  });

  it('closes the viewer with its close button and keeps the details open', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [PHOTO];
    const details = await openDetails(user);
    await user.click(
      await details.findByRole('button', {
        name: 'Otwórz podgląd: wakacje.webp',
      }),
    );

    await user.click(
      await screen.findByRole('button', { name: 'Zamknij podgląd' }),
    );

    await waitFor(() => expect(modalsInUrl()).toEqual(['task-view:t-1']));
    expect(
      screen.getByRole('dialog', { name: 'Szczegóły zadania' }),
    ).toBeVisible();
  });

  it('restores the viewer from a deep link', async () => {
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [PHOTO];

    renderTime(
      'day',
      '2026-10-20',
      '&modal=task-view:t-1&modal=attachment-view:a-2',
    );

    expect(
      await screen.findByRole('dialog', { name: 'wakacje.webp' }),
    ).toBeVisible();
  });

  it('drops a viewer link to a file that is gone', async () => {
    backend.seed([task()]);

    renderTime(
      'day',
      '2026-10-20',
      '&modal=task-view:t-1&modal=attachment-view:nope',
    );

    await waitFor(() => expect(modalsInUrl()).toEqual(['task-view:t-1']));
  });

  it('tells how much a photo shrank after the upload', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');
    backend.state.uploadResult = {
      ...PHOTO,
      originalSize: 8 * 1024 * 1024,
    };

    await userEvent
      .setup({ applyAccept: false })
      .upload(
        details.getByLabelText('Wybierz pliki'),
        new File(['x'], 'wakacje.jpg', { type: 'image/jpeg' }),
      );
  });

  it('refuses a photo over 5 MB', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');

    await userEvent.setup({ applyAccept: false }).upload(
      details.getByLabelText('Wybierz pliki'),
      new File([new Uint8Array(6 * 1024 * 1024)], 'zdjecie.jpg', {
        type: 'image/jpeg',
      }),
    );

    expect(
      await screen.findByText('Zdjęcie jest większe niż 5 MB'),
    ).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('shows the empty state with its add action', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);

    const details = await openDetails(user);

    const empty = within(
      await details.findByRole('region', { name: 'Załączniki' }),
    ).getByRole('status');
    expect(within(empty).getByText('Brak załączników')).toBeVisible();
    expect(
      within(empty).getByText(
        /Dodaj zdjęcie, wideo \(do 20 MB\), PDF lub plik tekstowy/,
      ),
    ).toBeVisible();
    expect(
      within(empty).getByRole('button', { name: 'Dodaj plik' }),
    ).toBeVisible();
    expect(details.getAllByRole('button', { name: 'Dodaj plik' })).toHaveLength(
      1,
    );
  });

  it('shows the upload error outside the popup while it stays open', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');

    await userEvent
      .setup({ applyAccept: false })
      .upload(
        details.getByLabelText('Wybierz pliki'),
        new File(['x'], 'virus.exe', { type: 'application/x-msdownload' }),
      );

    expect(await screen.findByRole('alert')).toBeVisible();
    expect(details.queryByRole('alert')).toBeNull();
  });
});
