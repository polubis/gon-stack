import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InlineDiff } from '../presentation/inline-diff';

describe('inline diff of a value', () => {
  it('marks the replaced word as removed and added for screen readers', () => {
    render(<InlineDiff before="kupiono chleb" after="kupiono masło" />);

    expect(screen.getByText('chleb').closest('del')).toHaveTextContent(
      'usunięto: chleb',
    );
    expect(screen.getByText('masło').closest('ins')).toHaveTextContent(
      'dodano: masło',
    );
    expect(screen.getByText('kupiono')).toBeInTheDocument();
  });

  it('shows a brand new value only as added', () => {
    render(<InlineDiff before={null} after="Lidl" />);

    expect(screen.getByText('Lidl').closest('ins')).toBeInTheDocument();
    expect(document.querySelector('del')).toBeNull();
  });

  it('shows a dropped value only as removed', () => {
    render(<InlineDiff before="Lidl" after={null} />);

    expect(screen.getByText('Lidl').closest('del')).toBeInTheDocument();
    expect(document.querySelector('ins')).toBeNull();
  });

  it('shows equal values without any marks', () => {
    render(<InlineDiff before="Lidl" after="Lidl" />);

    expect(screen.getByText('Lidl')).toBeInTheDocument();
    expect(document.querySelector('ins, del')).toBeNull();
  });

  it('renders nothing when both sides are empty', () => {
    const { container } = render(<InlineDiff before={null} after={null} />);

    expect(container).toHaveTextContent('');
  });
});
