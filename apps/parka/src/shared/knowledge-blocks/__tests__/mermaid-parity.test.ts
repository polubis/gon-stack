import mermaid from 'mermaid';
import { describe, expect, it } from 'vitest';
import { mermaidError } from '../mermaid-parse';

// The server check runs without the renderers: it must not drift from the
// library the reader draws with, above all after a Mermaid upgrade.
const DIAGRAMS = [
  'agentflow\n a --> b',
  'architecture-beta\n service a(server)[A]',
  'block-beta\n a b',
  'C4Context\n Person(a, "A")',
  'c4-beta\n person a "A"',
  'classDiagram\n A <|-- B',
  'classDiagram\n class A {',
  'cynefin-beta\n clear\n  "a"',
  'erDiagram\n A ||--o{ B : has',
  'eventmodeling\n tf 01 ui A',
  'flowchart LR\n A-->B',
  'graph TD\n A--',
  'flowchart-elk LR\n A-->B',
  'swimlane\n A-->B',
  'gantt\n title x\n section s\n a :a1, 2024-01-01, 3d',
  'gitGraph\n commit\n branch x',
  'gitGraph\n checkout nope',
  '---\nconfig:\n  gitGraph:\n    mainBranchName: trunk\n---\ngitGraph\n commit\n checkout trunk',
  'info',
  'ishikawa-beta\n P\n  c',
  'journey\n title t\n section s\n a: 5: me',
  'json\n {"a":1}',
  'json\n {"a":',
  'yaml\n a: 1',
  'kanban\n todo\n  t1[x]',
  'mindmap\n root\n  a',
  'packet-beta\n 0-7: "a"',
  'packet-beta\n 5-1: "a"',
  'pie\n "a" : 1',
  'quadrantChart\n A: [0.1, 0.2]',
  'radar-beta\n axis a,b\n curve c{1,2}',
  'railroad-beta\n a = "x" ;',
  'requirementDiagram\n requirement r {\n id: 1\n }',
  'sankey-beta\na,b,1',
  'sequenceDiagram\n A->>B: hi',
  'sequenceDiagram\n loop x\n A->>B: hi',
  'stateDiagram-v2\n [*] --> A',
  'timeline\n 2000 : a',
  'treemap-beta\n "a": 1',
  'treeView-beta\n a\n  b',
  'usecase\n actor A',
  'venn-beta\n set A\n set B',
  'wardley-beta\n component a [0.5, 0.5]',
  'xychart-beta\n x-axis [a]\n bar [1]',
  'zenuml\n A.b()',
  '---\ntitle: [\n---\nflowchart LR\n A-->B',
  'not a diagram',
];

const libraryAccepts = (code: string): Promise<boolean> =>
  mermaid.parse(code).then(
    () => true,
    () => false,
  );

describe('diagram check', () => {
  it.each(DIAGRAMS)('agrees with the library on %j', async (code) => {
    const found = await mermaidError(`\`\`\`mermaid\n${code}\n\`\`\``);

    expect(found === null).toBe(await libraryAccepts(code));
  });
});
