import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Markdown } from '../presentation/markdown';

const fence = (lang: string, body: string) => `\`\`\`${lang}\n${body}\n\`\`\``;

describe('slideshow block', () => {
  const source = fence(
    'slideshow',
    '![Kot](https://example.com/cat.png)\n---\n## Drugi\nTekst **ważny**\n---\nTrzeci',
  );

  it('shows the first slide with an image and moves with buttons', async () => {
    const user = userEvent.setup();
    render(<Markdown source={source} />);

    expect(screen.getByRole('img', { name: 'Kot' })).toHaveAttribute(
      'src',
      'https://example.com/cat.png',
    );
    expect(screen.getByRole('group', { name: 'Slajd 1 z 3' })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Poprzedni slajd' }),
    ).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Następny slajd' }));

    expect(screen.getByRole('heading', { name: 'Drugi' })).toBeVisible();
    expect(screen.getByText('ważny').tagName).toBe('STRONG');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('moves with arrow keys and stops at the last slide', async () => {
    const user = userEvent.setup();
    render(<Markdown source={source} />);

    screen.getByRole('group', { name: 'Slajd 1 z 3' }).focus();
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');

    expect(screen.getByText('Trzeci')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Następny slajd' }),
    ).toBeDisabled();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('heading', { name: 'Drugi' })).toBeVisible();
  });

  it('drops images with unsafe urls and never renders raw html', () => {
    render(
      <Markdown
        source={fence(
          'slideshow',
          '![x](javascript:alert(1))\n![y](data:image/png;base64,AAAA)\n<img src=x onerror=alert(1)>\n![z](/relative.png)',
        )}
      />,
    );

    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText(/<img src=x/)).toBeVisible();
  });
});

describe('timeline block', () => {
  it('renders stages as an ordered list with titles and markdown', () => {
    render(
      <Markdown
        source={fence(
          'timeline',
          '2020\nStart **firmy**\n---\n## 2022\n- jeden\n- dwa\n---\n2024',
        )}
      />,
    );

    const list = screen.getByRole('list', { name: 'Oś czasu' });
    const stages = within(list).getAllByRole('listitem', { name: '' });
    expect(within(list).getByRole('heading', { name: '2020' })).toBeVisible();
    expect(within(list).getByText('firmy').tagName).toBe('STRONG');
    expect(within(list).getByRole('heading', { name: '2022' })).toBeVisible();
    expect(within(list).getByText('dwa')).toBeVisible();
    expect(within(list).getByRole('heading', { name: '2024' })).toBeVisible();
    expect(stages.length).toBeGreaterThanOrEqual(3);
  });

  it('shows raw tags as text', () => {
    render(<Markdown source={fence('timeline', 'Etap\n<script>x</script>')} />);

    expect(screen.getByText('<script>x</script>')).toBeVisible();
  });
});
