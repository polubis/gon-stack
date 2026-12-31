import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubBrowserApis } from '@/__tests__/browser-stubs';
import { renderInHome } from '@/__tests__/render-home';

import { appConfig } from '../configuration/constraints';
import type { Article } from '../domain/models';
import { ArticlesSection } from '../presentation/articles-section';

const articles: Article[] = [
  {
    id: 'first',
    name: 'First article',
    cdate: '2026-03-05T12:00:00.000Z',
    url: 'https://4markdown.com/first/',
  },
  {
    id: 'second',
    name: 'Second article',
    cdate: '2025-11-20T12:00:00.000Z',
    url: 'https://4markdown.com/second/',
  },
];

beforeEach(stubBrowserApis);
afterEach(() => vi.unstubAllGlobals());

const renderSection = () => renderInHome(<ArticlesSection />, { articles });

describe('Articles', () => {
  it('are not shown when there are none', () => {
    renderInHome(<ArticlesSection />);

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('are listed in a named carousel', () => {
    renderSection();

    const carousel = within(
      screen.getByRole('region', { name: 'Lista opublikowanych artykułów' }),
    );

    expect(carousel.getAllByRole('group')).toHaveLength(articles.length);
    expect(
      carousel.getByRole('article', {
        name: 'Przeczytaj publikację: First article',
      }),
    ).toBeInTheDocument();
  });

  it('can be paused by the visitor', () => {
    renderSection();

    fireEvent.click(
      screen.getByRole('button', { name: 'Zatrzymaj przewijanie artykułów' }),
    );

    expect(
      screen.getByRole('button', { name: 'Wznów przewijanie artykułów' }),
    ).toBeVisible();
  });

  it('offer no pause when there is nothing to scroll', () => {
    renderInHome(<ArticlesSection />, { articles: articles.slice(0, 1) });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('open in a new tab', () => {
    renderSection();

    const link = screen.getByRole('link', { name: /Second article/ });

    expect(link).toHaveAttribute('href', 'https://4markdown.com/second/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('show publication date in Polish format', () => {
    renderSection();

    expect(screen.getByText('05.03.2026')).toHaveAttribute(
      'datetime',
      '2026-03-05T12:00:00.000Z',
    );
  });

  it('lead to the full list', () => {
    renderSection();

    expect(
      screen.getByRole('link', { name: 'Zobacz wszystko' }),
    ).toHaveAttribute('href', appConfig.articlesSection.link);
  });
});
