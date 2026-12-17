import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InlineDiff } from '../presentation/inline-diff';

describe('inline diff of a value', () => {
  it('marks the replaced word as removed and added for screen readers', () => {
    render(<InlineDiff before="kupiono chleb" after="kupiono masło" />);

    expect(screen.getByRole('deletion')).toHaveTextContent('usunięto: chleb');
    expect(screen.getByRole('insertion')).toHaveTextContent('dodano: masło');
    expect(screen.getByText('kupiono')).toBeInTheDocument();
  });

  it('shows a brand new value only as added', () => {
    render(<InlineDiff before={null} after="Lidl" />);

    expect(screen.getByRole('insertion')).toHaveTextContent('dodano: Lidl');
    expect(screen.queryByRole('deletion')).not.toBeInTheDocument();
  });

  it('shows a dropped value only as removed', () => {
    render(<InlineDiff before="Lidl" after={null} />);

    expect(screen.getByRole('deletion')).toHaveTextContent('usunięto: Lidl');
    expect(screen.queryByRole('insertion')).not.toBeInTheDocument();
  });

  it('shows equal values without any marks', () => {
    render(<InlineDiff before="Lidl" after="Lidl" />);

    expect(screen.getByText('Lidl')).toBeInTheDocument();
    expect(screen.queryByRole('insertion')).not.toBeInTheDocument();
    expect(screen.queryByRole('deletion')).not.toBeInTheDocument();
  });

  it('keeps the unchanged part of a value outside the marks', () => {
    render(<InlineDiff before="kupiono chleb" after="kupiono masło" />);

    expect(screen.getByText('kupiono')).not.toHaveAccessibleName(/usunięto/);
    expect(screen.queryByRole('deletion', { name: /kupiono/ })).toBeNull();
  });

  it('renders nothing when both sides are empty', () => {
    const { container } = render(<InlineDiff before={null} after={null} />);

    expect(container).toHaveTextContent('');
  });
});
