import { screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { server } from '@/__tests__/mock-server';
import { config, nickname } from './fixtures';
import { openSetup, serveConfig } from './render-setup';

const startButton = () => screen.getByRole('button', { name: "Let's go" });

describe('profile setup welcome', () => {
  it('introduces the setup before any question', async () => {
    serveConfig(config({ label: 'Basics', questions: [nickname] }));

    openSetup();

    await waitFor(() => expect(startButton()).toBeEnabled());
    screen.getByRole('heading', {
      name: "Let's set up your relationship profile",
    });
    expect(screen.queryByText('Nickname')).not.toBeInTheDocument();
  });

  it('cannot be started while questions load', () => {
    server.use(
      http.get('/api/config/user-profile', async () => {
        await delay('infinite');
      }),
    );

    openSetup();

    expect(startButton()).toBeDisabled();
  });

  it('cannot be started when there are no questions', async () => {
    let served = false;
    server.use(
      http.get('/api/config/user-profile', () => {
        served = true;
        return HttpResponse.json(config());
      }),
    );

    openSetup();
    await waitFor(() => expect(served).toBe(true));
    await delay(20);

    expect(startButton()).toBeDisabled();
  });

  it('explains a failed load in an alert', async () => {
    server.use(
      http.get(
        '/api/config/user-profile',
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    openSetup();

    await screen.findByRole('heading', {
      name: "We couldn't load your profile setup",
    });
    screen.getByText('Failed to fetch config');
    expect(
      screen.queryByRole('button', { name: "Let's go" }),
    ).not.toBeInTheDocument();
  });

  it('recovers after a retry by keyboard', async () => {
    server.use(
      http.get(
        '/api/config/user-profile',
        () => new HttpResponse(null, { status: 503 }),
        { once: true },
      ),
      http.get('/api/config/user-profile', () =>
        HttpResponse.json(config({ label: 'Basics', questions: [nickname] })),
      ),
    );
    const user = openSetup();
    const retry = await screen.findByRole('button', { name: 'Retry' });

    await user.tab();
    expect(retry).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(startButton()).toBeEnabled());
  });
});
