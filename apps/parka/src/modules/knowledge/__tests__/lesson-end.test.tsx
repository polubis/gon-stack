import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { OutlineLesson } from '../domain/lessons';
import type { TopicId } from '../domain/models';
import { LessonEnd } from '../presentation/lesson-end';

const lesson = (
  id: string,
  title: string,
  reelCount: number,
  doneCount = 0,
): OutlineLesson => ({
  id: id as TopicId,
  title,
  reelCount,
  doneCount,
  catalog: { id: 'c-1', name: 'Kurs' },
});

const PREV = lesson('t-1', 'Pierwsza', 1);
const NEXT = lesson('t-3', 'Trzecia', 5);

const show = ({
  total = 6,
  seen = 2 as number | null,
  next = NEXT as OutlineLesson | null,
} = {}) =>
  render(
    <LessonEnd
      lessons={[
        PREV,
        lesson('t-2', 'Druga', total, seen ?? 0),
        ...(next ? [next] : []),
      ]}
      lessonId={'t-2' as TopicId}
      total={total}
      seen={seen}
      prev={PREV}
      next={next}
      onGo={vi.fn()}
      onRepeat={vi.fn()}
      onCompleteAll={seen !== null && seen < total ? vi.fn() : undefined}
    />,
  );

/** Actions above the lesson list, in reading order. */
const actions = () => {
  const list = screen.getByRole('region', { name: /^Katalog:/ });
  return screen
    .getAllByRole('button')
    .filter((button) => !list.contains(button))
    .map((button) => button.textContent);
};

describe('lesson end screen', () => {
  it('says the reels ended and offers marking all first while some are unread', () => {
    show();

    expect(screen.getByRole('heading', { name: 'Koniec rolek' })).toBeVisible();
    expect(screen.getByText('Zostały 4 rolki do przeczytania.')).toBeVisible();
    expect(
      screen.getByRole('progressbar', { name: 'Przeczytane: 2 z 6' }),
    ).toHaveTextContent('2 z 6');
    expect(actions()).toEqual([
      'Oznacz wszystkie jako przeczytane',
      'Poprzednia lekcja',
      'Następna lekcja',
      'Powtórz lekcję',
    ]);
  });

  it('celebrates a finished lesson and leads with the next one', () => {
    show({ seen: 6 });

    expect(
      screen.getByRole('heading', { name: 'Lekcja ukończona' }),
    ).toBeVisible();
    expect(actions()).toEqual([
      'Następna lekcja',
      'Poprzednia lekcja',
      'Powtórz lekcję',
    ]);
    expect(screen.queryByText(/ostatnia lekcja/)).toBeNull();
  });

  it('closes the plan on the last lesson', () => {
    show({ seen: 6, next: null });

    expect(screen.getByText('To była ostatnia lekcja w planie.')).toBeVisible();
    expect(actions()).toEqual(['Poprzednia lekcja', 'Powtórz lekcję']);
  });

  it('counts nothing as read where no progress is kept', () => {
    show({ seen: null });

    expect(screen.getByRole('heading', { name: 'Koniec rolek' })).toBeVisible();
    expect(screen.getByText('Ta lekcja ma 6 rolek.')).toBeVisible();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.queryByText(/\d z \d/)).toBeNull();
    expect(actions()[0]).toBe('Następna lekcja');
  });

  it.each([
    [1, 'Została 1 rolka do przeczytania.'],
    [3, 'Zostały 3 rolki do przeczytania.'],
    [5, 'Zostało 5 rolek do przeczytania.'],
    [22, 'Zostały 22 rolki do przeczytania.'],
  ])('words %i unread reels in Polish', (total, text) => {
    show({ total, seen: 0 });

    expect(screen.getByText(text)).toBeVisible();
  });

  it.each([
    [1, 'Ta lekcja ma 1 rolkę.'],
    [3, 'Ta lekcja ma 3 rolki.'],
    [5, 'Ta lekcja ma 5 rolek.'],
  ])('words the length of a %i reel lesson', (total, text) => {
    show({ total, seen: null });

    expect(screen.getByText(text)).toBeVisible();
  });

  it('words the reel counts in the lesson list', () => {
    show();

    const rows = within(
      screen.getByRole('region', { name: 'Katalog: Kurs' }),
    ).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('1 rolka');
    expect(rows[1]).toHaveTextContent('2 z 6 rolek');
    expect(rows[2]).toHaveTextContent('5 rolek');
  });
});
