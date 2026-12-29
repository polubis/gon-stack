import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Markdown } from '../presentation/markdown';

describe('Markdown', () => {
  it('renders headings, emphasis and inline code', () => {
    render(
      <Markdown source={'# Tytuł\n\nTo jest **ważne**, *kursywa* i `code`.'} />,
    );

    expect(screen.getByRole('heading', { name: 'Tytuł' })).toBeVisible();
    expect(screen.getByText('ważne').tagName).toBe('STRONG');
    expect(screen.getByText('kursywa').tagName).toBe('EM');
    expect(screen.getByText('code').tagName).toBe('CODE');
  });

  it('renders bullet and numbered lists', () => {
    render(<Markdown source={'- a\n- b\n\n1. jeden\n2. dwa'} />);

    const [bullets, numbers] = screen.getAllByRole('list');
    expect(within(bullets!).getAllByRole('listitem')).toHaveLength(2);
    expect(within(numbers!).getByText('dwa')).toBeVisible();
  });

  // `ul(a, b ol(x))`: the list structure the reader gets.
  const outline = (list: Element): string =>
    `${list.tagName.toLowerCase()}(${[...list.children]
      .map((item) =>
        [...item.childNodes]
          .map((node) =>
            node instanceof Element && node.matches('ul, ol')
              ? ` ${outline(node)}`
              : node.textContent,
          )
          .join(''),
      )
      .join(', ')})`;
  const outlines = () =>
    screen
      .getAllByRole('list')
      .filter((list) => !list.parentElement?.closest('ul, ol'))
      .map(outline);

  it.each([
    ['three levels of bullets', '- a\n  - b\n    - c', ['ul(a ul(b ul(c)))']],
    [
      'mixed numbered and bullet lists',
      '1. a\n   - b\n     1. c\n2. d',
      ['ol(a ul(b ol(c)), d)'],
    ],
    [
      'items returning to an outer level',
      '- a\n  - b\n    - c\n  - d\n- e',
      ['ul(a ul(b ul(c), d), e)'],
    ],
    ['tab indentation', '- a\n\t- b\n\t\t- c\n\t- d', ['ul(a ul(b ul(c), d))']],
    ['tabs mixed with spaces', '- a\n    - b\n\t- c', ['ul(a ul(b, c))']],
    [
      'a different marker at the same nested level',
      '- a\n  1. b\n  - c\n- d',
      ['ul(a ol(b) ul(c), d)'],
    ],
    ['a one-space slip as the same level', '- a\n - b', ['ul(a, b)']],
    [
      'uneven indentation',
      '- a\n    - b\n  - c\n    - d\n - e',
      ['ul(a ul(b, c ul(d)), e)'],
    ],
    ['an indented first item', '    - a\n  - b\n- c', ['ul(a, b, c)']],
    [
      'a marker change between flat lists',
      '1. a\n- b\n1. c',
      ['ol(a)', 'ul(b)', 'ol(c)'],
    ],
    ['a list right after a paragraph', 'Intro:\n- a\n  - b', ['ul(a ul(b))']],
  ])('renders %s', (_name, source, expected) => {
    render(<Markdown source={source} />);

    expect(outlines()).toEqual(expected);
  });

  it('numbers every ordered list from one, as flat lists do', () => {
    render(<Markdown source={'3. a\n   7. b'} />);

    for (const list of screen.getAllByRole('list'))
      expect(list).not.toHaveAttribute('start');
  });

  it('formats text inside nested items and keeps raw tags as text', () => {
    render(<Markdown source={'- a\n  - **bold** <img src=x>'} />);

    expect(screen.getByText('bold').tagName).toBe('STRONG');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText(/<img src=x>/)).toBeVisible();
  });

  it('stops indenting very deep lists but keeps every item', () => {
    const source = Array.from(
      { length: 500 },
      (_, at) => `${' '.repeat(at * 2)}- item ${at}`,
    ).join('\n');

    render(<Markdown source={source} />);

    expect(screen.getAllByRole('listitem')).toHaveLength(500);
    expect(screen.getAllByRole('list')).toHaveLength(5);
  });

  it.each([
    ['a slide', '```slideshow\n  - a\n  - b\n    - c\n```'],
    ['a later slide', '```slideshow\n\n  - a\n  - b\n    - c\n\n---\nx\n```'],
    ['a timeline stage', '```timeline\n2015\n  - a\n  - b\n    - c\n```'],
  ])('nests an indented list inside %s', (_name, source) => {
    render(<Markdown source={source} />);

    const list = screen.getByText('a').closest('ul')!;
    expect(outline(list)).toBe('ul(a, b ul(c))');
  });

  it('keeps the text of a fenced code block', async () => {
    const { container } = render(
      <Markdown source={'```ts\nconst a = **1**;\n```'} />,
    );

    expect(await screen.findByText('TypeScript')).toBeVisible();
    expect(container).toHaveTextContent('const a = **1**;');
  });

  it('highlights syntax of a tagged language', async () => {
    render(<Markdown source={'```js\nconst a = "x";\n```'} />);

    expect(await screen.findByText('const')).toHaveClass('text-syn-keyword');
    expect(screen.getByText('"x"')).toHaveClass('text-syn-string');
    expect(screen.getByText('JavaScript')).toBeVisible();
  });

  it('detects the language of an untagged block', async () => {
    render(<Markdown source={'```\ndef hello():\n    return 1\n```'} />);

    expect(await screen.findByText('Python (wykryty)')).toBeVisible();
    expect(screen.getByText('def')).toHaveClass('text-syn-keyword');
  });

  it('detects JSON in an untagged block', async () => {
    render(<Markdown source={'```\n{"a": 1}\n```'} />);

    expect(await screen.findByText('JSON (wykryty)')).toBeVisible();
  });

  it('leaves plain text of an unknown block unhighlighted', async () => {
    render(<Markdown source={'```\nhello there, plain words\n```'} />);

    expect(await screen.findByText('hello there, plain words')).toBeVisible();
    expect(screen.queryByText(/wykryty/)).toBeNull();
  });

  it('renders a blockquote and a table', () => {
    render(<Markdown source={'> cytat\n\n| A | B |\n| - | - |\n| 1 | 2 |'} />);

    expect(screen.getByText('cytat')).toBeVisible();
    expect(screen.getByRole('columnheader', { name: 'A' })).toBeVisible();
    expect(screen.getByRole('cell', { name: '2' })).toBeVisible();
  });

  it('opens safe links in a new tab without opener', () => {
    render(<Markdown source="[Docs](https://example.com/a)" />);

    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('href', 'https://example.com/a');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
  });

  it('drops links with unsafe protocols', () => {
    const { container } = render(
      <Markdown source="[Klik](javascript:alert(1))" />,
    );

    expect(screen.queryByRole('link')).toBeNull();
    expect(container).toHaveTextContent('Klik');
  });

  it('shows raw HTML as text instead of running it', () => {
    render(
      <Markdown source={'<img src=x onerror="alert(1)"> <script>x</script>'} />,
    );

    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText(/<script>x<\/script>/)).toBeVisible();
  });

  it('drops links with mixed-case or data schemes', () => {
    render(
      <Markdown source="[A](JaVaScRiPt:alert(1)) [B](data:text/html,x) [C](https://ok.dev/a)" />,
    );

    expect(screen.queryByRole('link', { name: 'A' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'B' })).toBeNull();
    expect(screen.getByRole('link', { name: 'C' })).toHaveAttribute(
      'href',
      'https://ok.dev/a',
    );
  });
  describe('underscores', () => {
    const text = (source: string) =>
      render(<Markdown source={source} />).container;

    it.each([
      'max_output_tokens',
      'snake_case_names',
      'a__b__c',
      '__a__b',
      'zażółć_gęślą_jaźń',
      'zaż_ó_x',
      'wersja_2_1',
      '_private',
      'type_ and _id',
      'fill ____ and ____',
      '_ spaced _ and __ spaced __',
    ])('keeps %s as written', (source) => {
      const container = text(source);

      expect(container).toHaveTextContent(source);
      expect(screen.queryByRole('emphasis')).toBeNull();
      expect(screen.queryByRole('strong')).toBeNull();
    });

    it('keeps names in lists, tables, headings and quotes', () => {
      text(
        '# max_output_tokens\n\n- snake_case_names\n\n1. top_p_value\n\n| a_b_c |\n| - |\n| d_e_f |\n\n> g_h_i',
      );

      expect(
        screen.getByRole('heading', { name: 'max_output_tokens' }),
      ).toBeVisible();
      expect(screen.getByText('snake_case_names')).toBeVisible();
      expect(screen.getByText('top_p_value')).toBeVisible();
      expect(screen.getByRole('columnheader', { name: 'a_b_c' })).toBeVisible();
      expect(screen.getByRole('cell', { name: 'd_e_f' })).toBeVisible();
      expect(screen.getByText('g_h_i')).toBeVisible();
    });

    it.each([
      ['_italic_', 'EM', 'italic'],
      ['__bold__', 'STRONG', 'bold'],
      ['(_nawias_), dalej', 'EM', 'nawias'],
      ['Uwaga: __ważne__!', 'STRONG', 'ważne'],
      ['"_cytat_".', 'EM', 'cytat'],
      ['_łódź_', 'EM', 'łódź'],
      ['_max_output_tokens_', 'EM', 'max_output_tokens'],
      ['__snake_case__', 'STRONG', 'snake_case'],
      ['__init__', 'STRONG', 'init'],
      ['obj.__init__()', 'STRONG', 'init'],
      ['**a**_b_', 'EM', 'b'],
      ['___both___', 'STRONG', 'both'],
      ['_a lone ` tick_', 'EM', 'a lone ` tick'],
    ])('emphasises whole words in %s', (source, tag, word) => {
      text(source);

      expect(screen.getByText(word).closest(tag.toLowerCase())).not.toBeNull();
    });

    it('leaves an unclosed emphasis with many links without hanging', () => {
      text(`_start ${'[a](https://a.dev) '.repeat(40)}end`);

      expect(screen.getAllByRole('link')).toHaveLength(40);
      expect(screen.queryByRole('emphasis')).toBeNull();
    });

    it('does not take a letter next to other formatting as a boundary', () => {
      const container = text('`kod`x_y_ and **b**c_d_');

      expect(container).toHaveTextContent('kodx_y_ and bc_d_');
      expect(screen.queryByRole('emphasis')).toBeNull();
    });

    it('keeps underscores in code spans and link addresses', () => {
      text('_zob. `__init__` i [docs](https://example.com/a_/_b_c) tu_ `x_y`');

      expect(screen.getByText('__init__').tagName).toBe('CODE');
      expect(screen.getByText('x_y').tagName).toBe('CODE');
      expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute(
        'href',
        'https://example.com/a_/_b_c',
      );
      expect(screen.getByRole('emphasis')).toHaveTextContent(
        'zob. __init__ i docs tu',
      );
    });
  });
  describe('quiz', () => {
    const quiz = (body: string) => '```quiz\n' + body + '\n```';

    it('checks an open text answer ignoring case and spaces', async () => {
      const user = userEvent.setup();
      render(
        <Markdown
          source={quiz(
            'type: text\nquestion: Stolica?\nanswer: Warszawa | Warsaw',
          )}
        />,
      );

      await user.type(
        screen.getByRole('textbox', { name: 'Odpowiedź 1' }),
        '  warsaw ',
      );
      await user.click(screen.getByRole('button', { name: 'Sprawdź' }));

      expect(screen.getByRole('status')).toHaveTextContent(
        'Poprawna odpowiedź',
      );
    });

    it('reports a wrong single choice and a right one', async () => {
      const user = userEvent.setup();
      render(
        <Markdown
          source={quiz('type: single\nquestion: 2+2?\n- [ ] 3\n- [x] 4')}
        />,
      );

      await user.click(screen.getByRole('radio', { name: '3' }));
      await user.click(screen.getByRole('button', { name: 'Sprawdź' }));
      expect(screen.getByRole('status')).toHaveTextContent(
        'Niepoprawna odpowiedź',
      );

      await user.click(screen.getByRole('radio', { name: '4' }));
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      await user.click(screen.getByRole('button', { name: 'Sprawdź' }));
      expect(screen.getByRole('status')).toHaveTextContent(
        'Poprawna odpowiedź',
      );
    });

    it('needs every correct option in multiple choice', async () => {
      const user = userEvent.setup();
      render(
        <Markdown
          source={quiz(
            'type: multiple\nquestion: Parzyste?\n- [x] 2\n- [ ] 3\n- [x] 4',
          )}
        />,
      );

      await user.click(screen.getByRole('checkbox', { name: '2' }));
      await user.click(screen.getByRole('button', { name: 'Sprawdź' }));
      expect(screen.getByRole('status')).toHaveTextContent(
        'Niepoprawna odpowiedź',
      );

      await user.click(screen.getByRole('checkbox', { name: '4' }));
      await user.click(screen.getByRole('button', { name: 'Sprawdź' }));
      expect(screen.getByRole('status')).toHaveTextContent(
        'Poprawna odpowiedź',
      );
    });

    describe('shuffled options', () => {
      const source = quiz(
        'type: multiple\nquestion: Parzyste?\n- [x] 2\n- [ ] 3\n- [x] 4',
      );
      // 0 rotates the three options by one, just under 1 keeps the source order.
      const draw = (value: number) =>
        vi.spyOn(Math, 'random').mockReturnValue(value);
      const shown = () =>
        screen
          .getAllByRole('checkbox')
          .map((box) => box.closest('label')!.textContent);

      afterEach(() => vi.restoreAllMocks());

      it('shows the options in a random order and grades the picked texts', async () => {
        draw(0);
        const user = userEvent.setup();
        render(<Markdown source={source} />);
        expect(shown()).toEqual(['3', '4', '2']);

        await user.click(screen.getByRole('checkbox', { name: '2' }));
        await user.click(screen.getByRole('checkbox', { name: '4' }));
        await user.click(screen.getByRole('button', { name: 'Sprawdź' }));

        expect(screen.getByRole('status')).toHaveTextContent(
          'Poprawna odpowiedź',
        );
        await user.click(screen.getByRole('checkbox', { name: '3' }));
        await user.click(screen.getByRole('button', { name: 'Sprawdź' }));
        expect(screen.getByRole('status')).toHaveTextContent(
          'Niepoprawna odpowiedź',
        );
      });

      it('keeps the order while answering and draws a new one next time', async () => {
        draw(0);
        const user = userEvent.setup();
        const { rerender, unmount } = render(<Markdown source={source} />);

        draw(0.99);
        await user.click(screen.getByRole('checkbox', { name: '2' }));
        await user.click(screen.getByRole('button', { name: 'Sprawdź' }));
        rerender(<Markdown source={source} />);
        expect(shown()).toEqual(['3', '4', '2']);

        unmount();
        render(<Markdown source={source} />);
        expect(shown()).toEqual(['2', '3', '4']);
      });

      it('follows the keyboard in the order on screen', async () => {
        draw(0);
        const user = userEvent.setup();
        render(<Markdown source={source} />);

        await user.tab();
        expect(screen.getByRole('checkbox', { name: '3' })).toHaveFocus();
        await user.tab();
        await user.keyboard(' ');

        expect(screen.getByRole('checkbox', { name: '4' })).toBeChecked();
      });

      it('shows the new options when the quiz text changes', () => {
        const { rerender } = render(<Markdown source={source} />);

        rerender(
          <Markdown
            source={quiz(
              'type: multiple\nquestion: Parzyste?\n- [x] 6\n- [ ] 7',
            )}
          />,
        );

        expect(shown().sort()).toEqual(['6', '7']);
      });
    });

    it('does not keep answers after remount', async () => {
      const user = userEvent.setup();
      const source = quiz('type: single\nquestion: Q?\n- [x] a\n- [ ] b');
      const { unmount } = render(<Markdown source={source} />);
      await user.click(screen.getByRole('radio', { name: 'a' }));
      unmount();

      render(<Markdown source={source} />);

      expect(screen.getByRole('radio', { name: 'a' })).not.toBeChecked();
    });

    it('clears the text answer with the x button', async () => {
      const user = userEvent.setup();
      render(<Markdown source={quiz('type: text\nquestion: Q?\nanswer: a')} />);
      const input = screen.getByRole('textbox', { name: 'Odpowiedź 1' });

      await user.type(input, 'abc');
      await user.click(
        screen.getByRole('button', { name: 'Wyczyść: Odpowiedź 1' }),
      );

      expect(input).toHaveValue('');
      expect(input).toHaveFocus();
    });

    it('checks the text answer with Enter', async () => {
      const user = userEvent.setup();
      render(<Markdown source={quiz('type: text\nquestion: Q?\nanswer: a')} />);

      await user.type(
        screen.getByRole('textbox', { name: 'Odpowiedź 1' }),
        'a{Enter}',
      );

      expect(screen.getByRole('status')).toHaveTextContent(
        'Poprawna odpowiedź',
      );
    });

    it('keeps the text answer unchecked when empty on Enter', async () => {
      const user = userEvent.setup();
      render(<Markdown source={quiz('type: text\nquestion: Q?\nanswer: a')} />);

      await user.type(
        screen.getByRole('textbox', { name: 'Odpowiedź 1' }),
        '{Enter}',
      );

      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('shows an invalid quiz as plain code', () => {
      render(
        <Markdown
          source={quiz('type: single\nquestion: Q?\n- [ ] a\n- [ ] b')}
        />,
      );

      expect(screen.queryByRole('button', { name: 'Sprawdź' })).toBeNull();
      expect(screen.getByText(/type: single/)).toBeVisible();
    });
  });
});
