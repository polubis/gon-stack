import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Content } from '../presentation/content';
import { copy } from '../presentation/copy';

describe('Privacy policy', () => {
  it('names controller with NIP and e-mail', () => {
    render(<Content />);

    expect(screen.getByText(/NIP: 7393979495/)).toBeInTheDocument();
    expect(
      screen.getAllByText(/biuro\.masazdebek@gmail\.com/).length,
    ).toBeGreaterThan(0);
  });

  it('lists data subject rights and UODO complaint', () => {
    render(<Content />);

    expect(screen.getByText(/art\. 15\), sprostowania/)).toBeInTheDocument();
    expect(
      screen.getByText(/ul\. Stawki 2, 00-193 Warszawa/),
    ).toBeInTheDocument();
  });

  it('explains how to withdraw consent', () => {
    render(<Content />);

    expect(
      screen.getByText(/równie łatwo, jak ją wyrazić/),
    ).toBeInTheDocument();
  });

  it('gives every section its own heading', () => {
    render(<Content />);

    const headings = screen.getAllByRole('heading', { level: 2 });

    expect(headings.map((heading) => heading.textContent)).toEqual(
      copy.sections.map((section) => section.title),
    );
  });

  it('lets other pages link to each section by anchor', () => {
    const { container } = render(<Content />);

    const anchors = copy.sections.map((section) => section.id);

    expect(new Set(anchors).size).toBe(anchors.length);
    expect(
      anchors.every((id) => container.ownerDocument.getElementById(id)),
    ).toBe(true);
  });

  it('opens external references in a new tab safely', () => {
    render(<Content />);

    const external = screen
      .queryAllByRole('link')
      .filter((link) => link.getAttribute('target') === '_blank');

    expect(
      external.every((link) => link.getAttribute('rel')?.includes('noopener')),
    ).toBe(true);
  });

  it('keeps each section readable as paragraphs', () => {
    render(<Content />);
    const [first] = copy.sections;
    const heading = screen.getByRole('heading', { name: first!.title });

    expect(
      within(heading.parentElement!).getAllByText(/.+/).length,
    ).toBeGreaterThan(1);
  });
});
