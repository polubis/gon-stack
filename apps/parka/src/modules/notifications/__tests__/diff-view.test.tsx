import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Notification, NotificationId } from '../domain/models';
import { DiffView } from '../presentation/diff-view';

const base = {
  id: 'n-1' as NotificationId,
  title: 'T',
  body: 'B',
  createdAt: '2026-10-12T10:00:00.000Z',
  read: false,
};

const category = (name: string) => ({ name, icon: 'coffee', color: '#aabbcc' });

describe('notification diff view', () => {
  it('lists each changed field with its label', () => {
    const n: Notification = {
      ...base,
      kind: 'category-updated',
      payload: { before: category('Kawa'), after: category('Herbata') },
    };

    render(<DiffView notification={n} aria-label="Zmiany: Kategoria" />);

    const group = screen.getByRole('group', { name: 'Zmiany: Kategoria' });
    expect(within(group).getByText('Nazwa')).toBeInTheDocument();
    expect(within(group).getByRole('deletion')).toHaveTextContent('Kawa');
    expect(within(group).getByRole('insertion')).toHaveTextContent('Herbata');
  });

  it('draws a new category look, printing neither icon id nor hex', () => {
    const n: Notification = {
      ...base,
      kind: 'category-created',
      payload: { category: category('Kawa') },
    };

    render(<DiffView notification={n} aria-label="Zmiany" />);

    expect(screen.getByRole('insertion')).toHaveTextContent('nowa ikona');
    expect(screen.queryByRole('deletion')).not.toBeInTheDocument();
    expect(screen.getByRole('group')).not.toHaveTextContent(/coffee|#|Kawa/);
  });

  it('shows only removed values for a deleted item', () => {
    const n: Notification = {
      ...base,
      kind: 'category-deleted',
      payload: { category: category('Kawa') },
    };

    render(<DiffView notification={n} aria-label="Zmiany" />);

    expect(screen.getByRole('deletion')).toHaveTextContent('poprzednia ikona');
    expect(screen.queryByRole('insertion')).not.toBeInTheDocument();
  });

  it('renders nothing when the notification has no payload', () => {
    render(
      <DiffView
        notification={{ ...base, kind: 'other', payload: null }}
        aria-label="Zmiany"
      />,
    );

    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });
});
