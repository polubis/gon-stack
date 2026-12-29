import {
  act,
  fireEvent,
  getConfig,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderKnowledge } from './render-knowledge';
import { reel, setupKnowledgeBackend, topic } from './knowledge-backend';
import { segments } from './segments';

const backend = setupKnowledgeBackend();

afterEach(() => vi.useRealTimers());

const VIEWER = `?modal=${encodeURIComponent('knowledge:reel-viewer?topic=t-1')}`;

const seed = () => {
  backend.state.topics = [
    topic({ reelCount: 3 }),
    topic({ id: 't-2', title: 'Idioms', position: 1, reelCount: 1 }),
  ];
  backend.state.reels = [
    reel({ id: 'r-1', body: 'Pierwsza', position: 0 }),
    reel({ id: 'r-2', body: 'Druga', position: 1 }),
    reel({ id: 'r-3', body: 'Trzecia', position: 2 }),
    reel({ id: 'r-4', topicId: 't-2', body: 'Idiom', position: 0 }),
  ];
};

/**
 * Opens the viewer and waits until the server answered the lesson's reels: an
 * event, so a loaded machine cannot run out a clock while the app starts up.
 * Queries after it only have to wait for the render.
 */
const openViewer = async () => {
  const served = new Promise<void>((resolve) => {
    const onAnswer = ({ request }: { request: Request }) => {
      if (new URL(request.url).pathname !== '/api/knowledge/topics/t-1/')
        return;
      backend.server.events.removeListener('response:mocked', onAnswer);
      resolve();
    };
    backend.server.events.on('response:mocked', onAnswer);
  });
  renderKnowledge(VIEWER);
  // Waits like `findBy*` does: outside `act`, so React renders as answers land.
  await getConfig().asyncWrapper(() => served);
};

/** Where the viewer stands, as read out for the lesson dialog. */
const expectStatus = async (text: string) => {
  const dialog = await screen.findByRole('dialog', { name: 'Phrasal verbs' });
  await waitFor(() => expect(dialog).toHaveAccessibleDescription(text));
};

describe('reel viewer', () => {
  it('shows a skeleton and then the first reel', async () => {
    seed();
    backend.state.delayMs = 50;
    await openViewer();

    await screen.findByRole('dialog', { name: 'Phrasal verbs' });
    expect(await screen.findByText('Pierwsza')).toBeVisible();
    await expectStatus('Rolka 1 z 3');
  });

  it('moves between reels with the arrow keys and the buttons', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();

    await screen.findByText('Pierwsza');
    await user.keyboard('{ArrowRight}');
    expect(await screen.findByText('Druga')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Następna rolka' }));
    expect(await screen.findByText('Trzecia')).toBeVisible();
    await user.keyboard('{ArrowLeft}');
    expect(await screen.findByText('Druga')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Poprzednia rolka' }));
    expect(await screen.findByText('Pierwsza')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Poprzednia rolka' }),
    ).toBeDisabled();
  });

  it('jumps to a picked reel and closes the picker', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();

    await screen.findByText('Pierwsza');
    await user.click(
      screen.getByRole('button', {
        name: 'Przejdź do rolki (Rolka 1 z 3 · przeczytane 0)',
      }),
    );
    const picker = await screen.findByRole('dialog', {
      name: 'Przejdź do rolki',
    });
    expect(within(picker).getByText('Trzecia')).toBeVisible();
    await user.click(within(picker).getByRole('button', { name: /Trzecia/ }));

    expect(await screen.findByText('Trzecia')).toBeVisible();
    await expectStatus('Rolka 3 z 3');
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Przejdź do rolki' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('swipes with a drag', async () => {
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    const stage = screen.getByRole('region', { name: 'Rolki: Phrasal verbs' });
    stage.setPointerCapture = vi.fn();
    stage.hasPointerCapture = () => false;

    const swipe = (dx: number) => {
      fireEvent.pointerDown(stage, {
        clientX: 200,
        clientY: 100,
        pointerId: 1,
        pointerType: 'touch',
        isPrimary: true,
        button: 0,
      });
      fireEvent.pointerMove(stage, {
        clientX: 200 + dx / 2,
        clientY: 100,
        pointerId: 1,
        isPrimary: true,
      });
      fireEvent.pointerMove(stage, {
        clientX: 200 + dx,
        clientY: 100,
        pointerId: 1,
        isPrimary: true,
      });
      fireEvent.pointerUp(stage, {
        clientX: 200 + dx,
        clientY: 100,
        pointerId: 1,
        isPrimary: true,
      });
    };
    swipe(-120);
    expect(await screen.findByText('Druga')).toBeVisible();
    swipe(120);
    expect(await screen.findByText('Pierwsza')).toBeVisible();
  });

  it('ignores a mouse drag on desktop', async () => {
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    const stage = screen.getByRole('region', { name: 'Rolki: Phrasal verbs' });
    stage.setPointerCapture = vi.fn();
    stage.hasPointerCapture = () => false;
    const mouse = { pointerId: 1, pointerType: 'mouse', isPrimary: true };

    fireEvent.pointerDown(stage, {
      ...mouse,
      clientX: 200,
      clientY: 100,
      button: 0,
    });
    fireEvent.pointerMove(stage, { ...mouse, clientX: 80, clientY: 100 });
    fireEvent.pointerUp(stage, { ...mouse, clientX: 80, clientY: 100 });

    expect(screen.getByText('Pierwsza')).toBeVisible();
    expect(screen.queryByText('Druga')).not.toBeInTheDocument();
  });

  it('does not mark a reel done when it is only scrolled past', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();

    await screen.findByText('Pierwsza');
    await user.keyboard('{ArrowRight}{ArrowRight}');
    await screen.findByText('Trzecia');

    expect(backend.writes()).toHaveLength(0);
    expect(backend.state.reels.some((r) => r.done)).toBe(false);
  });

  it('resumes at the first reel that is not done', async () => {
    seed();
    backend.state.reels[0] = reel({ id: 'r-1', body: 'Pierwsza', done: true });
    await openViewer();

    expect(await screen.findByText('Druga')).toBeVisible();
    await expectStatus('Rolka 2 z 3');
  });

  it('ends the reels of an unread lesson and goes on to the next lesson', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();

    await screen.findByText('Pierwsza');
    await user.keyboard('{ArrowRight}{ArrowRight}');
    await screen.findByText('Trzecia');
    await user.keyboard('{ArrowRight}');
    expect(
      await screen.findByRole('heading', { name: 'Koniec rolek' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Następna lekcja' }));
    expect(await screen.findByText('Idiom')).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Idioms' })).toBeVisible();
  });

  it('keeps lesson buttons off the reel screen and offers them on the end screen', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();

    await screen.findByText('Pierwsza');
    expect(screen.queryByRole('button', { name: /lekcja/i })).toBeNull();
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(
      await screen.findByRole('button', { name: 'Następna lekcja' }),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Następna lekcja' }));
    await screen.findByText('Idiom');
    await user.keyboard('{ArrowRight}');
    await user.click(
      await screen.findByRole('button', {
        name: 'Poprzednia lekcja',
      }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'Phrasal verbs' }),
    ).toBeVisible();
  });

  it('leaves text selectable and captures the pointer only once it is a swipe', async () => {
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    const stage = screen.getByRole('region', { name: 'Rolki: Phrasal verbs' });
    const capture = vi.fn();
    stage.setPointerCapture = capture;
    stage.hasPointerCapture = () => false;
    const touch = { pointerId: 1, pointerType: 'touch', isPrimary: true };

    expect(stage).not.toHaveClass('select-none');
    fireEvent.pointerDown(stage, {
      ...touch,
      clientX: 200,
      clientY: 100,
      button: 0,
    });
    expect(capture).not.toHaveBeenCalled();
    fireEvent.pointerMove(stage, { ...touch, clientX: 120, clientY: 100 });
    expect(capture).toHaveBeenCalledTimes(1);
    fireEvent.pointerUp(stage, { ...touch, clientX: 120, clientY: 100 });
    expect(await screen.findByText('Druga')).toBeVisible();
  });

  it('leaves a slanted vertical scroll to the reel instead of moving it sideways', async () => {
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    const stage = screen.getByRole('region', { name: 'Rolki: Phrasal verbs' });
    const capture = vi.fn();
    stage.setPointerCapture = capture;
    stage.hasPointerCapture = () => false;
    const touch = { pointerId: 1, pointerType: 'touch', isPrimary: true };

    fireEvent.pointerDown(stage, {
      ...touch,
      clientX: 200,
      clientY: 300,
      button: 0,
    });
    fireEvent.pointerMove(stage, { ...touch, clientX: 185, clientY: 220 });
    fireEvent.pointerMove(stage, { ...touch, clientX: 150, clientY: 120 });
    fireEvent.pointerUp(stage, { ...touch, clientX: 150, clientY: 120 });

    expect(capture).not.toHaveBeenCalled();
    await expectStatus('Rolka 1 z 3');
    expect(screen.getByText('Pierwsza')).toBeVisible();
  });

  it('keeps sideways scroll of a code snippet from swiping the reel', async () => {
    seed();
    backend.state.reels[0] = reel({
      id: 'r-1',
      body: 'Pierwsza\n\n```ts\nconst a = 1;\n```',
    });
    await openViewer();
    await screen.findByText('Pierwsza');
    const code = document.querySelector('pre')!;

    fireEvent.pointerDown(code, {
      pointerId: 1,
      isPrimary: true,
      button: 0,
      clientX: 300,
      clientY: 100,
    });
    fireEvent.pointerMove(code, {
      pointerId: 1,
      isPrimary: true,
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerUp(code, {
      pointerId: 1,
      isPrimary: true,
      clientX: 100,
      clientY: 100,
    });

    await expectStatus('Rolka 1 z 3');
    expect(code).toHaveClass('overscroll-x-contain');
  });

  it('keeps vertical keys and pulls on the reel instead of changing the lesson', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.topics = [
      topic({ reelCount: 1 }),
      ...backend.state.topics.slice(1),
    ];
    backend.state.reels = backend.state.reels.filter(
      (r) => r.id !== 'r-2' && r.id !== 'r-3',
    );
    await openViewer();

    await screen.findByText('Pierwsza');
    const stage = screen.getByRole('region', { name: 'Rolki: Phrasal verbs' });
    const touch = { pointerId: 1, pointerType: 'touch', isPrimary: true };
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowUp}');
    fireEvent.pointerDown(stage, {
      ...touch,
      clientX: 100,
      clientY: 400,
      button: 0,
    });
    fireEvent.pointerMove(stage, { ...touch, clientX: 100, clientY: 200 });
    fireEvent.pointerUp(stage, { ...touch, clientX: 100, clientY: 200 });

    expect(screen.getByText('Pierwsza')).toBeVisible();
    expect(screen.queryByText('Idiom')).not.toBeInTheDocument();
  });

  it('closes only the viewer with Escape', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();

    await screen.findByText('Pierwsza');
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Phrasal verbs' }),
      ).toBeNull(),
    );
    expect(window.location.search).not.toContain('reel-viewer');
  });

  it('announces the position for assistive tech', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();

    await screen.findByText('Pierwsza');
    await user.keyboard('{ArrowRight}');
    await act(async () => undefined);
    expect(await screen.findAllByText('Rolka 2 z 3')).not.toHaveLength(0);
  });

  it('shows the error pattern with retry when reels do not load', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.failReelReads = true;
    await openViewer();

    const alert = within(
      await screen.findByRole('dialog', { name: 'Phrasal verbs' }),
    );
    expect(await alert.findByRole('alert')).toHaveTextContent(
      'KNOWLEDGE_REELS_LOAD_FAILED',
    );
    backend.state.failReelReads = false;
    await user.click(alert.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(await screen.findByText('Pierwsza')).toBeVisible();
  });

  it('shows the empty state with a way back when the lesson has no reels', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.reels = [];
    await openViewer();

    const dialog = within(
      await screen.findByRole('dialog', { name: 'Phrasal verbs' }),
    );
    expect(await dialog.findByRole('status')).toHaveTextContent('Brak rolek');
    await user.click(dialog.getByRole('button', { name: 'Wróć do tematów' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Phrasal verbs' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('shows the picture of a reel with a text alternative', async () => {
    seed();
    backend.state.reels[0] = reel({
      id: 'r-1',
      body: 'Pierwsza',
      media: { kind: 'image', url: 'https://cdn.test/a.png' },
    });
    await openViewer();

    const image = await screen.findByRole('img', {
      name: 'Ilustracja do rolki 1',
    });
    expect(image).toHaveAttribute('src', 'https://cdn.test/a.png');
  });

  it('marks the reel on screen as read and un-marks it again', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    const toggle = screen.getByRole('button', { name: 'Rolka przeczytana' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggle);

    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'true'));
    await waitFor(() =>
      expect(backend.state.reels.find((r) => r.id === 'r-1')?.done).toBe(true),
    );

    await user.click(toggle);

    await waitFor(() =>
      expect(toggle).toHaveAttribute('aria-pressed', 'false'),
    );
    await waitFor(() =>
      expect(backend.state.reels.find((r) => r.id === 'r-1')?.done).toBe(false),
    );
  });

  it('keeps a reel that was only passed unread', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    const dialog = screen.getByRole('dialog', { name: 'Phrasal verbs' });

    await user.keyboard('{ArrowRight}');

    expect(segments(dialog)).toEqual([
      'unread',
      'current unread, outlined',
      'unread',
    ]);
    expect(
      screen.getByRole('button', { name: /przeczytane 0\)$/ }),
    ).toHaveTextContent('Rolka 2 z 3 · przeczytane 0');
  });

  it('updates the current reel and the counter when it is marked and unmarked', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    const dialog = screen.getByRole('dialog', { name: 'Phrasal verbs' });
    const toggle = screen.getByRole('button', { name: 'Rolka przeczytana' });
    const jump = screen.getByRole('button', { name: /^Przejdź do rolki/ });

    await user.click(toggle);

    expect(segments(dialog)).toEqual(['current read', 'unread', 'unread']);
    expect(jump).toHaveTextContent('Rolka 1 z 3 · przeczytane 1');

    await user.click(toggle);

    await waitFor(() =>
      expect(segments(dialog)[0]).toBe('current unread, outlined'),
    );
    expect(jump).toHaveTextContent('Rolka 1 z 3 · przeczytane 0');
  });

  it('shows no current reel on the end screen', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.reels[0] = reel({ id: 'r-1', body: 'Pierwsza', done: true });
    await openViewer();
    await screen.findByText('Druga');
    const dialog = screen.getByRole('dialog', { name: 'Phrasal verbs' });

    await user.keyboard('{ArrowRight}{ArrowRight}');
    await screen.findByRole('heading', { name: 'Koniec rolek' });

    expect(segments(dialog)).toEqual(['read', 'unread', 'unread']);
    expect(
      screen.getByRole('button', {
        name: 'Przejdź do rolki',
      }),
    ).toBeVisible();
  });

  it('names the read reels in the jump list and keeps the current one', async () => {
    const user = userEvent.setup();
    seed();
    backend.state.reels[0] = reel({ id: 'r-1', body: 'Pierwsza', done: true });
    await openViewer();
    await screen.findByText('Druga');

    await user.click(screen.getByRole('button', { name: /^Przejdź do rolki/ }));

    const picker = within(
      await screen.findByRole('dialog', { name: 'Przejdź do rolki' }),
    );
    expect(
      picker.getByRole('button', { name: /Pierwsza.*przeczytana/ }),
    ).not.toHaveAttribute('aria-current');
    const current = picker.getByRole('button', { name: /Druga/ });
    expect(current).toHaveAttribute('aria-current', 'true');
    expect(current).not.toHaveAccessibleName(/przeczytana/);
  });

  it('keeps a reel that was already read marked as read', async () => {
    seed();
    backend.state.reels[0] = reel({ id: 'r-1', body: 'Pierwsza', done: true });
    backend.state.reels[1] = reel({ id: 'r-2', body: 'Druga', done: false });
    await openViewer();

    await screen.findByText('Druga');
    await userEvent.setup().keyboard('{ArrowLeft}');

    await screen.findByText('Pierwsza');
    expect(
      screen.getByRole('button', { name: 'Rolka przeczytana' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('starts the lesson over after resetting it from the end screen', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    await screen.findByRole('heading', { name: 'Koniec rolek' });

    await user.click(
      screen.getByRole('button', { name: 'Resetuj postęp lekcji' }),
    );
    const confirm = within(
      await screen.findByRole('dialog', { name: 'Zresetować postęp?' }),
    );
    await user.click(confirm.getByRole('button', { name: 'Resetuj' }));

    expect(await screen.findByText('Pierwsza')).toBeVisible();
    await expectStatus('Rolka 1 z 3');
  });

  it('copies the reel text and briefly shows a check mark', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');

    await user.click(screen.getByRole('button', { name: 'Kopiuj rolkę' }));

    expect(writeText).toHaveBeenCalledWith('Pierwsza');
    expect(
      screen.getByRole('button', { name: 'Kopiuj rolkę' }).querySelector('svg'),
    ).toHaveClass('animate-copy-pop');
    await waitFor(
      () =>
        expect(
          screen
            .getByRole('button', { name: 'Kopiuj rolkę' })
            .querySelector('svg'),
        ).not.toHaveClass('animate-copy-pop'),
      { timeout: 3000 },
    );
  });

  it('disables copying on the lesson end screen', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    await screen.findByRole('heading', { name: 'Koniec rolek' });

    expect(screen.getByRole('button', { name: 'Kopiuj rolkę' })).toBeDisabled();
  });

  it('marks every reel of the lesson read from its last reel', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    const markAll = { name: 'Oznacz wszystkie jako przeczytane' };
    expect(screen.queryByRole('button', markAll)).toBeNull();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    await screen.findByText('Trzecia');

    await user.click(screen.getByRole('button', markAll));

    expect(
      await screen.findByRole('heading', { name: 'Lekcja ukończona' }),
    ).toBeVisible();
    expect(screen.getByText('Cała lekcja za Tobą.')).toBeVisible();
    // Said once: the header does not repeat the heading.
    await expectStatus('Podsumowanie');
    expect(screen.queryByRole('button', markAll)).toBeNull();
    await waitFor(() =>
      expect(backend.state.reels.filter((r) => r.done)).toHaveLength(3),
    );
  });

  it('takes the marks back when marking all fails on the end screen', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    await screen.findByText('Zostały 3 rolki do przeczytania.');
    backend.state.failWrites = true;

    await user.click(
      screen.getByRole('button', { name: 'Oznacz wszystkie jako przeczytane' }),
    );

    expect(
      await screen.findByText('KNOWLEDGE_PROGRESS_COMPLETE_FAILED'),
    ).toBeVisible();
    expect(screen.getByText('Zostały 3 rolki do przeczytania.')).toBeVisible();
  });

  it('shows the plan of the catalog and opens a lesson from it', async () => {
    const user = userEvent.setup();
    seed();
    await openViewer();
    await screen.findByText('Pierwsza');
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');

    const plan = within(
      await screen.findByRole('region', { name: /^Katalog:/ }),
    );
    const rows = plan.getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('Ta lekcja');
    expect(rows[1]).toHaveTextContent('Następna');
    await user.click(plan.getByRole('button', { name: /Idioms/ }));

    expect(await screen.findByText('Idiom')).toBeVisible();
  });
});
