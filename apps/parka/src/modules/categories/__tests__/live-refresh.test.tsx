import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FOOD,
  TRAVEL,
  findRow,
  openScreen,
  rowNames,
  stubApi,
} from './categories-backend';

class FakeEventSource {
  static readonly CLOSED = 2;
  static last: FakeEventSource | undefined;
  onmessage: ((event: { data: string }) => void) | null = null;
  onopen: (() => void) | null = null;
  constructor() {
    FakeEventSource.last = this;
  }
  close() {}
}

afterEach(() => {
  vi.unstubAllGlobals();
  FakeEventSource.last = undefined;
});

const setup = async () => {
  vi.stubGlobal('EventSource', FakeEventSource);
  const view = await openScreen(undefined, stubApi([FOOD]));
  await findRow('Food');
  return view;
};

const changedElsewhere = (domain: 'time' | 'finance') =>
  act(() =>
    FakeEventSource.last?.onmessage?.({ data: JSON.stringify({ domain }) }),
  );

describe('categories changed on another device', () => {
  it('appear without a reload', async () => {
    const { api } = await setup();

    api.replaceStored([FOOD, TRAVEL]);
    changedElsewhere('finance');

    expect(await findRow('Travel')).toBeInTheDocument();
  });

  it('are ignored when only tasks changed', async () => {
    const { api } = await setup();

    api.replaceStored([FOOD, TRAVEL]);
    changedElsewhere('time');

    await expect(
      screen.findByRole('link', { name: /Travel/ }, { timeout: 200 }),
    ).rejects.toThrow();
  });

  it('are caught up with after the connection comes back', async () => {
    const { api } = await setup();
    act(() => FakeEventSource.last?.onopen?.());
    api.replaceStored([FOOD, TRAVEL]);

    act(() => FakeEventSource.last?.onopen?.());

    expect(await findRow('Travel')).toBeInTheDocument();
  });

  it('leave the list untouched, with no error, when the reload fails', async () => {
    const { api } = await setup();

    api.fail('GET');
    changedElsewhere('finance');

    await expect(
      screen.findByRole('alert', {}, { timeout: 200 }),
    ).rejects.toThrow();
    await waitFor(() => expect(rowNames()).toEqual(['Food']));
  });
});
