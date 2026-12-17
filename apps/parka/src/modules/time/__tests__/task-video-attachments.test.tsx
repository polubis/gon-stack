import { act, screen, waitFor, within } from '@testing-library/react';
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

const CLIP = {
  id: 'a-3',
  name: 'demo.mp4',
  size: 3 * 1024 * 1024,
  mime: 'video/mp4',
  status: 'ready',
};

class FakeEventSource {
  static last: FakeEventSource | undefined;
  onmessage: ((event: { data: string }) => void) | null = null;
  onopen: (() => void) | null = null;
  constructor() {
    FakeEventSource.last = this;
  }
  close() {}
  emit(event: object) {
    this.onmessage?.({ data: JSON.stringify(event) });
  }
}

describe('video attachments', () => {
  it('shows a video as a first-frame preview that opens a player', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [CLIP];
    const details = await openDetails(user);

    await user.click(
      await details.findByRole('button', { name: 'Otwórz wideo: demo.mp4' }),
    );

    const viewer = await screen.findByRole('dialog', { name: 'demo.mp4' });
    const player = within(viewer).getByLabelText('demo.mp4');
    expect(player.tagName).toBe('VIDEO');
    expect(player).toHaveAttribute('controls');
    expect(player).not.toHaveAttribute('autoplay');
  });

  it('opens a video in a modal player when its name is clicked', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [CLIP];
    const details = await openDetails(user);

    expect(details.queryByRole('link', { name: 'demo.mp4' })).toBeNull();
    await user.click(await details.findByRole('button', { name: 'demo.mp4' }));

    const viewer = await screen.findByRole('dialog', { name: 'demo.mp4' });
    expect(within(viewer).getByLabelText('demo.mp4').tagName).toBe('VIDEO');
  });

  it('tells a video is still being saved and cannot be opened yet', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [{ ...CLIP, status: 'uploading' }];

    const details = await openDetails(user);

    expect(await details.findByText('Zapisywanie…')).toBeVisible();
    expect(details.queryByRole('link', { name: 'demo.mp4' })).toBeNull();
    expect(
      details.queryByRole('button', { name: 'Otwórz wideo: demo.mp4' }),
    ).toBeNull();
  });

  it('warns when a video could not be saved', async () => {
    vi.stubGlobal('EventSource', FakeEventSource);
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [{ ...CLIP, status: 'uploading' }];
    const details = await openDetails(user);
    await details.findByText('Zapisywanie…');

    act(() =>
      FakeEventSource.last?.emit({
        type: 'UPDATE',
        taskId: 't-1',
        attachment: { ...CLIP, status: 'failed' },
      }),
    );

    expect(
      await screen.findByText('Nie zapisano pliku „demo.mp4”'),
    ).toBeVisible();
    expect(await details.findByText('Błąd zapisu')).toBeVisible();
    vi.unstubAllGlobals();
  });

  it('asks for a trim before sending a picked video', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:clip');
    URL.revokeObjectURL = vi.fn();
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');
    backend.state.uploadResult = { ...CLIP, status: 'uploading' };

    await pick(
      details,
      new File(['frames'], 'demo.mp4', { type: 'video/mp4' }),
    );
    const trim = await screen.findByRole('dialog', { name: 'Przytnij wideo' });
    await user.click(
      within(trim).getByRole('button', { name: 'Dodaj bez przycinania' }),
    );

    expect(await details.findByText('Zapisywanie…')).toBeVisible();
    expect(backend.state.attachments['t-1']).toHaveLength(1);
  });

  it('drops the video when the trim step is cancelled', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:clip');
    URL.revokeObjectURL = vi.fn();
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');

    await pick(
      details,
      new File(['frames'], 'demo.mp4', { type: 'video/mp4' }),
    );
    const trim = await screen.findByRole('dialog', { name: 'Przytnij wideo' });
    await user.click(within(trim).getByRole('button', { name: 'Anuluj' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Przytnij wideo' }),
      ).toBeNull(),
    );
    expect(backend.state.attachments['t-1'] ?? []).toHaveLength(0);
  });

  it('rejects a video over 20 MB', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    const details = await openDetails(user);
    await details.findByText('Brak załączników');
    const big = new File(['x'], 'big.mp4', { type: 'video/mp4' });
    Object.defineProperty(big, 'size', { value: 21 * 1024 * 1024 });

    await pick(details, big);

    expect(
      await screen.findByText('Wideo jest większe niż 20 MB'),
    ).toBeVisible();
  });

  it('cancels a file that is still being sent', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.uploadDelayMs = 5000;
    const details = await openDetails(user);
    await details.findByText('Brak załączników');

    await pick(
      details,
      new File(['hello'], 'notatka.txt', { type: 'text/plain' }),
    );
    const cancel = await details.findByRole('button', {
      name: 'Anuluj wysyłanie pliku notatka.txt',
    });
    // The request needs a moment to leave the browser before it can be cut.
    await new Promise((resolve) => setTimeout(resolve, 100));
    await user.click(cancel);
    expect(details.queryByRole('progressbar')).toBeNull();
    expect(details.queryByRole('link', { name: 'notatka.txt' })).toBeNull();
  });

  it('settles a video that finished while the live feed was down', async () => {
    vi.stubGlobal('EventSource', FakeEventSource);
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [{ ...CLIP, status: 'uploading' }];
    const details = await openDetails(user);
    await details.findByText('Zapisywanie…');

    backend.state.attachments['t-1'] = [CLIP];
    act(() => FakeEventSource.last?.onopen?.());

    expect(
      await details.findByRole('button', { name: 'Otwórz wideo: demo.mp4' }),
    ).toBeVisible();
    vi.unstubAllGlobals();
  });

  it('shows two files first and the rest after show more', async () => {
    const user = userEvent.setup();
    backend.seed([task()]);
    backend.state.attachments['t-1'] = [1, 2, 3].map((n) => ({
      ...FILE,
      id: `a-${n}`,
      name: `plik-${n}.pdf`,
    }));

    const details = await openDetails(user);

    expect(
      await details.findByRole('link', { name: 'plik-2.pdf' }),
    ).toBeVisible();
    expect(
      details.queryByRole('link', { name: 'plik-3.pdf' }),
    ).not.toBeInTheDocument();
    await user.click(details.getByRole('button', { name: 'Pokaż więcej (1)' }));
    expect(details.getByRole('link', { name: 'plik-3.pdf' })).toBeVisible();
  });
});
