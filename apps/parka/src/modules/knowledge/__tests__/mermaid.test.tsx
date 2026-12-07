import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Markdown } from '../presentation/markdown';

const mermaid = vi.hoisted(() => ({
  initialize: vi.fn(),
  render: vi.fn(),
}));
vi.mock('mermaid', () => ({ default: mermaid }));

const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><text>A</text></svg>';
const decode = (src: string) =>
  decodeURIComponent(src.replace(/^data:image\/svg\+xml;charset=utf-8,/, ''));

describe('Mermaid diagrams', () => {
  beforeEach(() => {
    mermaid.initialize.mockReset();
    mermaid.render.mockReset();
    mermaid.render.mockResolvedValue({ svg: SVG });
  });

  it('draws a mermaid fence as a diagram', async () => {
    render(<Markdown source={'```mermaid\ngraph TD; A-->B\n```'} />);

    const img = await screen.findByRole('img', { name: 'Diagram Mermaid' });
    expect(decode(img.getAttribute('src')!)).toContain('<text>A</text>');
    expect(mermaid.render).toHaveBeenCalledWith(
      expect.any(String),
      'graph TD; A-->B',
    );
  });

  it('draws GitHub style tilde fences and longer fences', async () => {
    render(
      <Markdown
        source={'~~~mermaid\ngraph LR; A-->B\n~~~\n\n````Mermaid\npie\n````'}
      />,
    );

    await waitFor(() =>
      expect(
        screen.getAllByRole('img', { name: 'Diagram Mermaid' }),
      ).toHaveLength(2),
    );
  });

  it('keeps other languages as code', async () => {
    render(<Markdown source={'```js\nconst a = 1;\n```'} />);

    expect(await screen.findByText('JavaScript')).toBeVisible();
    expect(screen.queryByRole('img')).toBeNull();
    expect(mermaid.render).not.toHaveBeenCalled();
  });

  it('runs mermaid in strict mode without html labels', async () => {
    render(<Markdown source={'```mermaid\ngraph TD; A-->B\n```'} />);

    await screen.findByRole('img');
    expect(mermaid.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        securityLevel: 'strict',
        startOnLoad: false,
        htmlLabels: false,
      }),
    );
  });

  it('strips scripts, handlers and foreign objects from the svg', async () => {
    mermaid.render.mockResolvedValue({
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)">' +
        '<script>alert(2)</script>' +
        '<foreignObject><iframe src="https://evil.test"></iframe></foreignObject>' +
        '<a href="javascript:alert(3)"><text onclick="alert(4)">ok</text></a>' +
        '</svg>',
    });
    render(<Markdown source={'```mermaid\ngraph TD; A-->B\n```'} />);

    const svg = decode(
      (await screen.findByRole('img')).getAttribute('src')!,
    ).toLowerCase();
    expect(svg).toContain('ok');
    for (const bad of [
      'script',
      'onload',
      'onclick',
      'foreignobject',
      'iframe',
      'javascript:',
    ])
      expect(svg).not.toContain(bad);
  });

  it('shows the source as code when the diagram is invalid', async () => {
    mermaid.render.mockRejectedValue(new Error('Parse error'));
    const { container } = render(
      <Markdown source={'```mermaid\nnot a diagram\n```'} />,
    );

    await waitFor(() => expect(container.querySelector('pre')).not.toBeNull());
    expect(container.querySelector('pre')).toHaveTextContent('not a diagram');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('shows a loading state until the diagram is ready', async () => {
    render(<Markdown source={'```mermaid\ngraph TD; A-->B\n```'} />);

    expect(
      screen.getByRole('status', { name: 'Ładowanie diagramu' }),
    ).toBeVisible();
    await screen.findByRole('img');
    expect(screen.queryByRole('status')).toBeNull();
  });
});
