import { act, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { SoundCard } from '../presentation/sound-card';
import { SoundEffects } from '../presentation/sound-effects';
import { useSoundPrefs } from '../presentation/use-sound-prefs';

const started: number[] = [];
const freqs: number[] = [];

class FakeAudio {
  state = 'running';
  currentTime = 0;
  destination = {};
  resume = () => Promise.resolve();
  createGain = () => ({
    gain: {
      setValueAtTime: () => {},
      exponentialRampToValueAtTime: () => {},
    },
    connect: (n: unknown) => n,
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
  server.resetHandlers();
  window.localStorage.clear();
  started.length = 0;
  window.history.replaceState(null, '', '/');
});
afterAll(() => server.close());

const send = async (method: string, url: string) => {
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
});
