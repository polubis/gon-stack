import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrollBox } from '../scroll-box';

class Observer {
  observe() {}
  disconnect() {}
}

/** jsdom measures nothing: give every box this much content in a 100px frame. */
const measure = (content: number) => {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100);
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(
    content,
  );
};

const show = () =>
  render(
    <ScrollBox label="Lista">
      <ul>
        {['Raz', 'Dwa', 'Trzy'].map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </ScrollBox>,
  );

describe('scroll box', () => {
  beforeEach(() => vi.stubGlobal('ResizeObserver', Observer));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows the whole list with no button', () => {
    measure(300);
    show();

    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('takes keyboard focus while the list scrolls', () => {
    measure(300);
    show();

    expect(screen.getByRole('group', { name: 'Lista' })).toHaveAttribute(
      'tabindex',
      '0',
    );
  });

  it('stays out of the tab order while everything fits', () => {
    measure(100);
    show();

    expect(screen.getByRole('group', { name: 'Lista' })).not.toHaveAttribute(
      'tabindex',
    );
  });
});
