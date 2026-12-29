import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import guide from '@/server/mcp/course-authoring-guide.md?raw';
import { Markdown } from '../presentation/markdown';

// The real library, unlike `mermaid.test.tsx`: the alt text depends on its output.
const show = (code: string) =>
  render(<Markdown source={`\`\`\`mermaid\n${code}\n\`\`\``} />);

const altText = async () =>
  (await screen.findByRole('img', undefined, { timeout: 20_000 })).getAttribute(
    'alt',
  );

describe('Mermaid diagram alt text', () => {
  beforeEach(() => {
    // jsdom has no canvas; Mermaid falls back to estimating text sizes.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  it.each([
    [
      'the title and the description',
      'flowchart LR\n  accTitle: Login\n  accDescr: User sends a password\n  A-->B',
      'Login: User sends a password',
    ],
    [
      'the title alone',
      'sequenceDiagram\n  accTitle: Handshake\n  A->>B: hi',
      'Handshake',
    ],
    [
      'a multiline description',
      'erDiagram\n  accDescr {\n    An author\n    writes books\n  }\n  A ||--o{ B : writes',
      'An author writes books',
    ],
    [
      'special characters as typed',
      'flowchart LR\n  accTitle: Q&A "live" <beta>\n  A-->B',
      'Q&A "live" <beta>',
    ],
  ])('names the diagram with %s', async (_, code, name) => {
    show(code);

    expect(await altText()).toBe(name);
  });

  it.each([
    ['has no description', 'flowchart LR\n  A-->B'],
    [
      'only has a node tooltip',
      'flowchart LR\n  A-->B\n  click A "https://example.com" "Tooltip"',
    ],
  ])('keeps the generic name when the diagram %s', async (_, code) => {
    show(code);

    expect(await altText()).toBe('Diagram Mermaid');
  });

  it('names the example of the authoring guide as the guide describes it', async () => {
    const example = /^```mermaid\n([\s\S]*?)\n```$/m.exec(guide)![1]!;
    show(example);

    expect(await altText()).toBe(
      'Row Level Security check: A request passes the RLS policy. Allowed requests get rows, denied ones get nothing.',
    );
  });
});
