import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { appConfig } from '../configuration/constraints';
import { MaterialsSection } from '../presentation/materials-section';

const materials = () =>
  within(
    screen.getByRole('list', { name: 'Lista dostępnych materiałów' }),
  ).getAllByRole('listitem');

describe('Materials', () => {
  it('is a section linkable from navigation', () => {
    render(<MaterialsSection />);

    expect(screen.getByRole('region', { name: 'Materiały' })).toHaveAttribute(
      'id',
      appConfig.materialsSection.id,
    );
  });

  it('shows a title and price for every material', () => {
    render(<MaterialsSection />);

    for (const material of materials()) {
      const tile = within(material);

      expect(tile.getByRole('heading', { level: 3 })).not.toBeEmptyDOMElement();
      expect(tile.getByText(/^(FREE|PREMIUM \(DEMO\))$/)).toBeInTheDocument();
    }
  });

  it('opens every material in a new tab with its description', () => {
    render(<MaterialsSection />);

    for (const material of materials()) {
      const link = within(material).getByRole('link');

      expect(link).toHaveAttribute('href', expect.stringMatching(/^https:/));
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
      expect(link).toHaveAccessibleDescription();
    }
  });

  it('puts the premium mind map first', () => {
    render(<MaterialsSection />);

    expect(materials()[0]).toHaveTextContent('Senior w Rok - Mindmapa');
    expect(materials()[0]).toHaveTextContent('PREMIUM (DEMO)');
  });

  it('leads to all materials', () => {
    render(<MaterialsSection />);

    expect(
      screen.getByRole('link', { name: 'Wszystkie materiały' }),
    ).toHaveAttribute('href', appConfig.materialsSection.link);
  });
});
