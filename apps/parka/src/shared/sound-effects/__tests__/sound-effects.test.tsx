import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { clearCustomSound } from '../integration/custom-sounds';
import { awaitEffect, queueEffect } from '../integration/cue';
import { SoundCard } from '../presentation/sound-card';
import { SoundEffects } from '../presentation/sound-effects';
import { useSoundPrefs } from '../presentation/use-sound-prefs';

const started: number[] = [];
const freqs: number[] = [];
const buffersPlayed: unknown[] = [];

class FakeAudio {
  state = 'running';
  currentTime = 0;
  destination = {};
  resume = () => Promise.resolve();
  createBiquadFilter = () => ({
    type: '',
    frequency: { value: 0 },
    connect: (n: unknown) => n,
  });
  createDynamicsCompressor = () => ({ connect: (n: unknown) => n });
  createGain = () => ({
    gain: {
      setValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
    },
    connect: (n: unknown) => n,
  });
  decodeAudioData = (data: ArrayBuffer) =>
    new Uint8Array(data)[0] === 0
      ? Promise.reject(new Error('bad data'))
      : Promise.resolve({ id: data.byteLength });
  createBufferSource = () => ({
    buffer: undefined as unknown,
    connect: (n: unknown) => n,
    start() {
      started.push(1);
      buffersPlayed.push(this.buffer);
    },
  });
  createOscillator = () => ({
    type: '',
    set frequency(_: unknown) {},
    get frequency() {
      return {
        set value(v: number) {
          freqs.push(v);
        },
      };
    },
    connect: (n: unknown) => n,
    start: () => started.push(1),
    stop: () => {},
  });
}

const server = setupServer(
  http.post('/api/time/tasks/', () => HttpResponse.json({ code: 200 })),
  http.put('/api/time/tasks/t-1/', () => HttpResponse.json({ code: 200 })),
  http.delete('/api/time/tasks/t-1/', () => HttpResponse.json({ code: 200 })),
  http.post('/api/auth/login/', () => HttpResponse.json({ code: 200 })),
  http.post('/api/time/fail/', () => new HttpResponse(null, { status: 500 })),
);

beforeAll(() => {
  vi.stubGlobal('AudioContext', FakeAudio);
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => {
  vi.useRealTimers();
  server.resetHandlers();
  window.localStorage.clear();
  started.length = 0;
  buffersPlayed.length = 0;
  window.history.replaceState(null, '', '/');
});
afterAll(() => server.close());

let clock = Date.parse('2026-01-01T00:00:00Z');

const send = async (method: string, url: string) => {
  clock += 5000;
  vi.spyOn(Date, 'now').mockReturnValue(clock);
  await act(async () => {
    await fetch(url, { method });
    await Promise.resolve();
  });
};

describe('sound effects', () => {
  it('plays a sound after a task is created', async () => {
    render(<SoundEffects />);
    await send('POST', '/api/time/tasks/');
    expect(started.length).toBeGreaterThan(0);
  });

  it('uses a different sound for create, edit and delete', async () => {
    render(<SoundEffects />);
    const sounds: string[] = [];
    for (const [m, u] of [
      ['POST', '/api/time/tasks/'],
      ['PUT', '/api/time/tasks/t-1/'],
      ['DELETE', '/api/time/tasks/t-1/'],
    ]) {
      freqs.length = 0;
      await send(m, u);
      sounds.push(freqs.join(','));
    }
    expect(new Set(sounds).size).toBe(3);
  });

  it('stays silent for non-data requests and failures', async () => {
    render(<SoundEffects />);
    await send('POST', '/api/auth/login/');
    await send('POST', '/api/time/fail/');
    expect(started).toHaveLength(0);
  });

  it('stays silent for a kind the user switched off', async () => {
    render(
      <>
        <SoundEffects />
        <SoundCard />
      </>,
    );
    await userEvent.click(screen.getByRole('switch', { name: 'Dodawanie' }));
    started.length = 0;
    await send('POST', '/api/time/tasks/');
    expect(started).toHaveLength(0);
    await send('DELETE', '/api/time/tasks/t-1/');
    expect(started.length).toBeGreaterThan(0);
  });

  it('stays silent for everything when all effects are off', async () => {
    render(
      <>
        <SoundEffects />
        <SoundCard />
      </>,
    );
    await userEvent.click(
      screen.getByRole('switch', { name: 'Wszystkie efekty dźwiękowe' }),
    );
    await send('DELETE', '/api/time/tasks/t-1/');
    expect(started).toHaveLength(0);
  });

  it('stays silent during dictation when that is switched off', async () => {
    const { result } = renderHook(() => useSoundPrefs());
    render(<SoundEffects />);
    act(() => result.current.setDuringDictation(false));
    window.history.replaceState(null, '', '/?modal=dictation:Notes');
    await send('POST', '/api/time/tasks/');
    expect(started).toHaveLength(0);
    window.history.replaceState(null, '', '/');
    await send('POST', '/api/time/tasks/');
    expect(started.length).toBeGreaterThan(0);
  });

  it('skips an effect that starts within a second of another', async () => {
    render(<SoundEffects />);
    await send('POST', '/api/time/tasks/');
    const first = started.length;
    vi.spyOn(Date, 'now').mockReturnValue(clock + 500);
    await act(async () => {
      await fetch('/api/time/tasks/t-1/', { method: 'DELETE' });
    });
    expect(started).toHaveLength(first);
    vi.spyOn(Date, 'now').mockReturnValue(clock + 1500);
    await act(async () => {
      await fetch('/api/time/tasks/t-1/', { method: 'DELETE' });
    });
    expect(started.length).toBeGreaterThan(first);
  });

  it('plays a sound from the speaker button even when the kind is off', async () => {
    render(<SoundCard />);
    await userEvent.click(screen.getByRole('switch', { name: 'Edycja' }));
    started.length = 0;
    await userEvent.click(
      screen.getByRole('button', { name: 'Odtwórz dźwięk: Edycja' }),
    );
    expect(started.length).toBeGreaterThan(0);
  });

  it('plays a sample sound from the dictation row even when switched off', async () => {
    render(<SoundCard />);
    await userEvent.click(
      screen.getByRole('switch', {
        name: 'Dźwięki podczas dyktowania głosowego',
      }),
    );
    started.length = 0;
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Odtwórz dźwięk: Dźwięki podczas dyktowania głosowego',
      }),
    );
    expect(started.length).toBeGreaterThan(0);
  });

  it('has every effect on by default', () => {
    render(<SoundCard />);
    for (const name of [
      'Wszystkie efekty dźwiękowe',
      'Dodawanie',
      'Edycja',
      'Usuwanie',
      'Zmiany z zewnątrz (asystent)',
      'Dźwięki podczas dyktowania głosowego',
    ])
      expect(screen.getByRole('switch', { name })).toBeChecked();
  });

  describe('synced with list flash', () => {
    beforeEach(() => {
      clock += 5000;
      vi.spyOn(Date, 'now').mockReturnValue(clock);
    });
    it('holds a create sound until a settled row asks for it', async () => {
      vi.stubGlobal('matchMedia', () => ({ matches: false }));
      queueEffect('create');
      expect(started).toHaveLength(0);

      await awaitEffect();

      expect(started.length).toBeGreaterThan(0);
      vi.unstubAllGlobals();
      vi.stubGlobal('AudioContext', FakeAudio);
    });

    it('plays alone when no row flashes', async () => {
      vi.useFakeTimers();
      vi.stubGlobal('matchMedia', () => ({ matches: false }));
      queueEffect('edit');

      await vi.advanceTimersByTimeAsync(2000);

      expect(started.length).toBeGreaterThan(0);
      vi.unstubAllGlobals();
      vi.stubGlobal('AudioContext', FakeAudio);
    });

    it('lets a row flash without sound when no write is behind it', async () => {
      vi.useFakeTimers();
      vi.stubGlobal('matchMedia', () => ({ matches: false }));
      const done = vi.fn();

      void awaitEffect().then(done);
      await vi.advanceTimersByTimeAsync(2000);

      expect(done).toHaveBeenCalled();
      expect(started).toHaveLength(0);
      vi.unstubAllGlobals();
      vi.stubGlobal('AudioContext', FakeAudio);
    });
  });

  describe('custom sounds', () => {
    const file = (name: string, bytes: number, first = 1) => {
      const data = new Uint8Array(bytes).fill(first);
      return new File([data], name, { type: 'audio/mpeg' });
    };
    const toast = () => screen.queryByRole('alert');

    afterEach(async () => {
      for (const kind of ['create', 'edit', 'delete', 'external'] as const)
        await clearCustomSound(kind);
    });

    it('plays an uploaded file at once instead of the default sound', async () => {
      render(
        <>
          <SoundEffects />
          <SoundCard />
        </>,
      );

      await userEvent.upload(
        screen.getByLabelText('Plik dźwięku: Dodawanie'),
        file('ding.mp3', 2048),
      );

      expect(
        await screen.findByText(/Własny dźwięk: ding\.mp3/),
      ).toBeInTheDocument();
      expect(buffersPlayed).toHaveLength(1);
      freqs.length = 0;
      await send('POST', '/api/time/tasks/');
      expect(buffersPlayed).toHaveLength(2);
      expect(freqs).toHaveLength(0);
    });

    it('keeps the default sound for kinds without an upload', async () => {
      render(
        <>
          <SoundEffects />
          <SoundCard />
        </>,
      );
      await userEvent.upload(
        screen.getByLabelText('Plik dźwięku: Dodawanie'),
        file('ding.mp3', 2048),
      );
      await screen.findByText(/ding\.mp3/);
      buffersPlayed.length = 0;

      await send('DELETE', '/api/time/tasks/t-1/');

      expect(buffersPlayed).toHaveLength(0);
      expect(freqs.length).toBeGreaterThan(0);
    });

    it.each([
      ['a wrong format', file('voice.wav', 100), 'Nieobsługiwany plik'],
      ['too big a file', file('big.mp3', 300 * 1024), 'Plik jest za duży'],
      ['an empty file', file('none.mp3', 0), 'Plik jest pusty'],
      [
        'a broken file',
        file('broken.mp3', 100, 0),
        'Nie można odczytać dźwięku',
      ],
    ])('rejects %s with a toast', async (_, upload, title) => {
      render(<SoundCard />);

      await userEvent.upload(
        screen.getByLabelText('Plik dźwięku: Edycja'),
        upload,
        { applyAccept: false },
      );

      expect(await screen.findByText(title)).toBeInTheDocument();
      expect(toast()).toBeInTheDocument();
      expect(screen.queryByText(/Własny dźwięk:/)).not.toBeInTheDocument();
    });

    it('asks before removing and then falls back to the default sound', async () => {
      render(
        <>
          <SoundEffects />
          <SoundCard />
        </>,
      );
      await userEvent.upload(
        screen.getByLabelText('Plik dźwięku: Usuwanie'),
        file('bye.mp3', 1024),
      );
      await screen.findByText(/bye\.mp3/);

      await userEvent.click(
        screen.getByRole('button', { name: 'Usuń własny dźwięk: Usuwanie' }),
      );
      const dialog = await screen.findByRole('dialog');
      expect(dialog).toHaveTextContent('domyślny dźwięk');
      expect(screen.getByText(/bye\.mp3/)).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Usuń' }));

      await waitFor(() =>
        expect(screen.queryByText(/bye\.mp3/)).not.toBeInTheDocument(),
      );
      buffersPlayed.length = 0;
      freqs.length = 0;
      await send('DELETE', '/api/time/tasks/t-1/');
      expect(buffersPlayed).toHaveLength(0);
      expect(freqs.length).toBeGreaterThan(0);
    });

    it('keeps the file when the removal is cancelled', async () => {
      render(<SoundCard />);
      await userEvent.upload(
        screen.getByLabelText('Plik dźwięku: Usuwanie'),
        file('stay.mp3', 1024),
      );
      await screen.findByText(/stay\.mp3/);
      await userEvent.click(
        screen.getByRole('button', { name: 'Usuń własny dźwięk: Usuwanie' }),
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Anuluj' }),
      );

      expect(screen.getByText(/stay\.mp3/)).toBeInTheDocument();
    });
  });
});
