import { screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { server } from '@/__tests__/mock-server';
import { config, nickname } from './fixtures';
import { continueButton, startSetup } from './render-setup';

const saveButton = () =>
  screen.getByRole('button', { name: 'Save profile & start playing' });

const reachSummary = async () => {
  const user = await startSetup(
    config({ label: 'Basics', questions: [nickname] }),
  );
  await user.type(screen.getByRole('textbox'), 'Sam');
  await waitFor(() => expect(continueButton()).toBeEnabled());
  await user.click(continueButton());
  await screen.findByRole('heading', { name: "Here's your romantic vibe" });

  return user;
};

const saved = 'Profile saved. You are ready to start playing.';

describe('saving the profile', () => {
  it('confirms a saved profile', async () => {
    server.use(
      http.post('/api/user-profile/save-answers', () =>
        HttpResponse.json({ code: 200, ok: true }),
      ),
    );
    const user = await reachSummary();

    await user.click(saveButton());

    await screen.findByText(saved);
  });

  it('blocks a second save while saving', async () => {
    server.use(
      http.post('/api/user-profile/save-answers', async () => {
        await delay('infinite');
      }),
    );
    const user = await reachSummary();

    await user.click(saveButton());

    expect(saveButton()).toBeDisabled();
  });

  it('shows the server reason when saving fails', async () => {
    server.use(
      http.post('/api/user-profile/save-answers', () =>
        HttpResponse.json(
          { code: 401, type: 'unauthorized', message: 'Please log in again' },
          { status: 401 },
        ),
      ),
    );
    const user = await reachSummary();

    await user.click(saveButton());

    await screen.findByText('Please log in again');
    expect(screen.queryByText(saved)).not.toBeInTheDocument();
    expect(saveButton()).toBeEnabled();
  });

  it('can save again after a failure', async () => {
    server.use(
      http.post(
        '/api/user-profile/save-answers',
        () => HttpResponse.json({ code: 500 }, { status: 500 }),
        { once: true },
      ),
      http.post('/api/user-profile/save-answers', () =>
        HttpResponse.json({ code: 200, ok: true }),
      ),
    );
    const user = await reachSummary();
    await user.click(saveButton());
    await screen.findByText('Failed to save profile answers.');

    await user.click(saveButton());

    await screen.findByText(saved);
    expect(
      screen.queryByText('Failed to save profile answers.'),
    ).not.toBeInTheDocument();
  });

  it('returns to the first step to edit answers', async () => {
    const user = await reachSummary();

    await user.click(screen.getByRole('button', { name: 'Edit answers' }));

    await screen.findByRole('heading', { name: 'Basics' });
    expect(screen.getByRole('textbox')).toHaveValue('Sam');
  });
});
