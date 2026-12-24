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

const pick = (details: ReturnType<typeof within>, ...files: File[]) =>
  userEvent
    .setup({ applyAccept: false })
    .upload(details.getByLabelText('Wybierz pliki'), files);

describe('task attachments', () => {
  it('lists files with name, size and a link to open them', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [FILE];

    const details = await openDetails(user);

    const link = await details.findByRole('link', { name: 'umowa.pdf' });
    expect(link).toHaveAttribute('href', '/api/time/attachments/a-1/');
    expect(details.getByText('2 KB')).toBeVisible();
    expect(details.getByText('Załączniki (1/15)')).toBeVisible();
  });

  it('says there are no files yet', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);

    const details = await openDetails(user);

    expect(await details.findByText('Brak załączników')).toBeVisible();
  });

  it('adds a file and confirms it', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');

    backend.state.uploadResult = {
      id: 'a-9',
      name: 'notatka.txt',
      size: 5,
      mime: 'text/plain',
      status: 'ready',
    };

    await pick(
      details,
      new File(['hello'], 'notatka.txt', { type: 'text/plain' }),
    );

    expect(
      await details.findByRole('link', { name: 'notatka.txt' }),
    ).toBeVisible();
    expect(backend.state.attachments['t-1']).toHaveLength(1);
  });

  it('refuses a file of a type that is not allowed, without sending it', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');

    await pick(
      details,
      new File(['MZ'], 'virus.exe', { type: 'application/x-msdownload' }),
    );

    expect(
      await screen.findByText('Nie dodano pliku „virus.exe”'),
    ).toBeVisible();
    expect(screen.getByText('ATTACHMENT_REJECTED')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('refuses a file over 5 MB', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');

    await pick(
      details,
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'duzy.pdf', {
        type: 'application/pdf',
      }),
    );

    expect(await screen.findByText('Plik jest większy niż 5 MB')).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  const seedFiles = (count: number) => {
    backend.seed([task()]);
    backend.state.attachments['t-1'] = Array.from(
      { length: count },
      (_, i) => ({
        ...FILE,
        id: `a-${i}`,
        name: `plik-${i}.pdf`,
      }),
    );
  };

  it('still takes the 15th file', async () => {
    const user = userEvent.setup();
    seedFiles(14);

    const details = await openDetails(user);

    expect(await details.findByText('Załączniki (14/15)')).toBeVisible();
    expect(details.getByRole('button', { name: 'Dodaj plik' })).toBeEnabled();
  });

  it('blocks adding once the task has 15 files', async () => {
    const user = userEvent.setup();
    seedFiles(15);

    const details = await openDetails(user);

    expect(await details.findByText('Załączniki (15/15)')).toBeVisible();
    expect(details.getByRole('button', { name: 'Dodaj plik' })).toBeDisabled();
  });

  it('shows an error toast with retry when the upload fails', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');
    backend.state.failAttachmentWrites = true;

    await pick(details, new File(['x'], 'a.txt', { type: 'text/plain' }));

    expect(await screen.findByText('ATTACHMENT_UPLOAD')).toBeVisible();
    expect(screen.getByRole('button', { name: /ponownie/i })).toBeVisible();
    expect(details.queryByRole('link', { name: 'a.txt' })).toBeNull();
  });

  const askToDeleteFile = async (user: ReturnType<typeof userEvent.setup>) => {
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [FILE];
    const details = await openDetails(user);
    await user.click(
      await details.findByRole('button', { name: 'Usuń plik umowa.pdf' }),
    );
  };

  it('asks before deleting a file', async () => {
    const user = userEvent.setup();

    await askToDeleteFile(user);

    expect(backend.writes()).toHaveLength(0);
    expect(new URLSearchParams(window.location.search).getAll('modal')).toEqual(
      ['task-view:t-1', 'attachment-delete:a-1'],
    );
  });

  it('deletes a file after confirmation', async () => {
    const user = userEvent.setup();
    await askToDeleteFile(user);
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Usunąć plik?' }),
    );

    await user.click(confirm.getByRole('button', { name: 'Usuń' }));

    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'umowa.pdf' })).toBeNull(),
    );
    expect(backend.state.attachments['t-1']).toEqual([]);
  });

  it('keeps the file when the confirmation is cancelled', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [FILE];
    const details = await openDetails(user);

    await user.click(
      await details.findByRole('button', { name: 'Usuń plik umowa.pdf' }),
    );
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Usunąć plik?' }),
    );
    await user.click(confirm.getByRole('button', { name: 'Anuluj' }));

    expect(
      await screen.findByRole('link', { name: 'umowa.pdf' }),
    ).toBeVisible();
    expect(backend.writes()).toHaveLength(0);
  });

  it('brings the file back when deleting fails', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [FILE];
    const details = await openDetails(user);
    backend.state.failAttachmentWrites = true;

    await user.click(
      await details.findByRole('button', { name: 'Usuń plik umowa.pdf' }),
    );
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Usunąć plik?' }),
    );
    await user.click(confirm.getByRole('button', { name: 'Usuń' }));

    expect(await screen.findByText('ATTACHMENT_DELETE')).toBeVisible();
    expect(
      await screen.findByRole('link', { name: 'umowa.pdf' }),
    ).toBeVisible();
  });

  const openFailedAttachments = async (
    user: ReturnType<typeof userEvent.setup>,
  ) => {
    backend.seed([task()]);
    backend.state.failAttachmentReads = true;
    backend.state.attachments['t-1'] = [FILE];
    return openDetails(user);
  };

  it('shows an error when the list cannot be loaded', async () => {
    const user = userEvent.setup();

    const details = await openFailedAttachments(user);

    expect(await details.findByText('ATTACHMENTS_LOAD')).toBeVisible();
  });

  it('loads the list after the retry', async () => {
    const user = userEvent.setup();
    const details = await openFailedAttachments(user);
    await details.findByText('ATTACHMENTS_LOAD');
    backend.state.failAttachmentReads = false;

    await user.click(details.getByRole('button', { name: 'Spróbuj ponownie' }));

    expect(
      await details.findByRole('link', { name: 'umowa.pdf' }),
    ).toBeVisible();
  });
});
