import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { appConfig } from '../configuration/constraints';
import { FaqSection } from '../presentation/faq-section';

const firstQuestion =
  'Na jakim etapie kariery programisty najlepiej rozpocząć mentoring?';
const secondQuestion =
  'Jak długo trwa typowy proces mentoringowy, aby osiągnąć konkretne cele?';

describe('FAQ section', () => {
  it('is a landmark named FAQ', () => {
    render(<FaqSection />);

    expect(screen.getByRole('region', { name: 'FAQ' })).toBeInTheDocument();
  });

  it('lists all questions collapsed at start', () => {
    render(<FaqSection />);

    const questions = screen.getAllByRole('button', { expanded: false });

    expect(questions).toHaveLength(5);
    expect(screen.queryByText(/Mentoring można rozpocząć/)).toBeNull();
  });

  it('shows an answer after picking its question', async () => {
    const user = userEvent.setup();
    render(<FaqSection />);

    await user.click(screen.getByRole('button', { name: firstQuestion }));

    expect(screen.getByText(/Mentoring można rozpocząć/)).toBeVisible();
    expect(screen.getByRole('button', { name: firstQuestion })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('keeps only one answer open at a time', async () => {
    const user = userEvent.setup();
    render(<FaqSection />);

    await user.click(screen.getByRole('button', { name: firstQuestion }));
    await user.click(screen.getByRole('button', { name: secondQuestion }));

    expect(screen.getByText(/Czas trwania procesu/)).toBeVisible();
    expect(screen.queryByText(/Mentoring można rozpocząć/)).toBeNull();
  });

  it('closes an answer after picking its question again', async () => {
    const user = userEvent.setup();
    render(<FaqSection />);
    const question = screen.getByRole('button', { name: firstQuestion });

    await user.click(question);
    await user.click(question);

    expect(question).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens an answer with the keyboard', async () => {
    const user = userEvent.setup();
    render(<FaqSection />);

    screen.getByRole('button', { name: firstQuestion }).focus();
    await user.keyboard('{Enter}');

    expect(screen.getByText(/Mentoring można rozpocząć/)).toBeVisible();
  });

  it('links to the mentor profile in a new tab', () => {
    render(<FaqSection />);

    const link = screen.getByRole('link', { name: 'Skontaktuj się ze mną' });

    expect(link).toHaveAttribute('href', appConfig.contactSection.linkedInLink);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
  });

  it('links to the full question list', () => {
    render(<FaqSection />);

    expect(
      screen.getByRole('link', { name: 'Zobacz wszystkie pytania' }),
    ).toHaveAttribute('href', expect.stringContaining('4markdown.com'));
  });
});
