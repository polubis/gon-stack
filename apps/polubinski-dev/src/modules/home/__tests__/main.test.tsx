import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubBrowserApis } from '@/__tests__/browser-stubs';

import {
  scoreStatsFixture,
  testimonialFixtures,
} from '../integration/fixtures';
import { Main, type MainProps } from '../presentation/main';

const data: MainProps = {
  testimonials: testimonialFixtures,
  articles: [
    {
      id: 'first',
      name: 'First article',
      cdate: '2026-03-05T12:00:00.000Z',
      url: 'https://4markdown.com/first/',
    },
  ],
  scoreStats: scoreStatsFixture,
};

const offline: MainProps = {
  testimonials: [],
  articles: [],
  scoreStats: null,
};

const hrefs = () =>
  screen.getAllByRole('link').map((link) => link.getAttribute('href')!);

beforeEach(stubBrowserApis);
afterEach(() => vi.unstubAllGlobals());

describe('Home page', () => {
  it('has one title', () => {
    render(<Main {...data} />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('has a target for every in-page link', () => {
    render(<Main {...data} />);

    const anchors = hrefs().filter((href) => href.startsWith('#'));

    expect(anchors.length).toBeGreaterThan(0);
    for (const anchor of anchors) {
      // Anchors resolve by id: that is the behaviour under test.
      expect(document.getElementById(anchor.slice(1)), anchor).not.toBeNull();
    }
  });

  it('isolates every page opened in a new tab', () => {
    render(<Main {...data} />);

    const external = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('target') === '_blank');

    expect(external.length).toBeGreaterThan(0);
    for (const link of external) {
      expect(link.getAttribute('rel')).toMatch(/noopener|noreferrer/);
    }
  });

  it('keeps every link to another site in a new tab', () => {
    render(<Main {...data} />);

    const external = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('http'));

    for (const link of external) {
      expect(link, link.getAttribute('href')!).toHaveAttribute(
        'target',
        '_blank',
      );
    }
  });

  it.each([
    'Sprawdź program senior w rok',
    'Wybierz plan rozwoju',
    'Poznajmy się! Umów pierwsze spotkanie zapoznawcze (otwiera się w nowej karcie)',
    'Sprawdź moją wiedzę Pełna lista technologii i obszarów wsparcia (otwiera się w nowej karcie)',
    'Dowiedz się więcej (LinkedIn, otwiera się w nowej karcie)',
  ])('names a link by its visible text: "%s"', (name) => {
    render(<Main {...data} />);

    expect(screen.getByRole('link', { name })).toBeInTheDocument();
  });

  it('stays usable without third-party data', () => {
    render(<Main {...offline} />);

    const main = within(screen.getByRole('main'));

    expect(main.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(main.getByRole('region', { name: 'FAQ' })).toBeInTheDocument();
    expect(
      main.getByRole('link', { name: /^Dowiedz się więcej / }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Twórczość' }),
    ).not.toBeInTheDocument();
  });
});
