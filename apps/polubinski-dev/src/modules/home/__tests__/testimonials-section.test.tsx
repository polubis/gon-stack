import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubBrowserApis } from '@/__tests__/browser-stubs';
import { renderInHome } from '@/__tests__/render-home';

import {
  scoreStatsFixture,
  testimonialFixtures,
} from '../integration/fixtures';
import { HeroSection } from '../presentation/hero-section';
import { TestimonialsSection } from '../presentation/testimonials-section';

const sectionName = 'Opinie osób, które osiągnęły swój cel z moją pomocą';
const statsName = 'Statystyki opinii użytkowników';

beforeEach(stubBrowserApis);
afterEach(() => vi.unstubAllGlobals());

describe('Opinions', () => {
  it('are not shown when there are none', () => {
    renderInHome(<TestimonialsSection />);

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('are all listed as slides with their authors', () => {
    renderInHome(<TestimonialsSection />, {
      testimonials: testimonialFixtures,
    });

    const section = within(screen.getByRole('region', { name: sectionName }));
    const opinions = section.getAllByRole('figure');

    expect(section.getAllByRole('group')).toHaveLength(
      testimonialFixtures.length,
    );
    testimonialFixtures.forEach(({ name, content }, index) => {
      expect(opinions[index]).toHaveTextContent(name);
      expect(opinions[index]).toHaveTextContent(content);
    });
  });

  it('can be paused and resumed by the visitor', () => {
    renderInHome(<TestimonialsSection />, {
      testimonials: testimonialFixtures,
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Zatrzymaj przewijanie opinii' }),
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Wznów przewijanie opinii' }),
    );

    expect(
      screen.getByRole('button', { name: 'Zatrzymaj przewijanie opinii' }),
    ).toBeVisible();
  });

  it('show author photo when there is one', () => {
    renderInHome(<TestimonialsSection />, {
      testimonials: [
        {
          content: 'Great',
          name: 'Ada',
          position: 'Frontend dev',
          avatar: { url: 'https://img.test/ada.png', alt: 'Ada', title: 'Ada' },
        },
      ],
    });

    expect(screen.getByRole('img', { name: 'Ada' })).toHaveAttribute(
      'src',
      'https://img.test/ada.png',
    );
    expect(screen.getByRole('figure')).toHaveTextContent('Frontend dev');
  });

  it('show author initial when the photo fails to load', () => {
    renderInHome(<TestimonialsSection />, {
      testimonials: [
        {
          content: 'Great',
          name: 'Ada',
          avatar: { url: '/avatars/gone.webp', alt: 'Ada', title: 'Ada' },
        },
      ],
    });

    fireEvent.error(screen.getByRole('img', { name: 'Ada' }));

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(within(screen.getByRole('figure')).getByText('A')).toBeVisible();
  });

  it('show author initial without a photo', () => {
    renderInHome(<TestimonialsSection />, {
      testimonials: [{ content: 'Great', name: 'ada' }],
    });

    const opinion = within(screen.getByRole('figure'));

    expect(opinion.queryByRole('img')).not.toBeInTheDocument();
    expect(opinion.getByText('A')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Rating summary', () => {
  const renderStats = () => {
    renderInHome(<HeroSection />, {
      testimonials: testimonialFixtures,
      scoreStats: scoreStatsFixture,
    });

    return within(screen.getByRole('region', { name: statsName }));
  };

  it('is not shown without ratings', () => {
    renderInHome(<HeroSection />, { testimonials: testimonialFixtures });

    expect(
      screen.queryByRole('region', { name: statsName }),
    ).not.toBeInTheDocument();
  });

  it.each([
    ['Średnia ocena na 4markdown.com', '9,6/10'],
    ['Liczba opinii na 4markdown.com', `${testimonialFixtures.length} opinii`],
    ['Świetnie', '98'],
    ['Dobrze', '18'],
    ['Neutralnie', '3'],
    ['Słabo', '1'],
    ['Bardzo słabo', '0'],
  ])('shows "%s" with its value', (label, value) => {
    const stats = renderStats();

    expect(
      stats.getByRole('link', { name: new RegExp(`^${value} ?${label}$`) }),
    ).toHaveAttribute('target', '_blank');
  });

  it('leads visitor from the top of the page to the plans', () => {
    renderStats();

    expect(
      screen.getByRole('link', { name: 'Wybierz plan rozwoju' }),
    ).toHaveAttribute('href', '#plans');
  });
});
