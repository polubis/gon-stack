import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@/__tests__/mock-server';
import { Module } from '@/core/modules/user-profile-setup';
import type { Config } from './fixtures';

export const serveConfig = (body: Config) => {
  server.use(
    http.get('/api/config/user-profile', () => HttpResponse.json(body)),
  );
};

export const openSetup = () => {
  const user = userEvent.setup();
  render(<Module />);

  return user;
};

export const startSetup = async (body: Config) => {
  serveConfig(body);
  const user = openSetup();
  const start = screen.getByRole('button', { name: "Let's go" });
  await waitFor(() => expect(start).toBeEnabled());
  await user.click(start);

  return user;
};

export const continueButton = () =>
  screen.getByRole('button', { name: 'Continue' });
