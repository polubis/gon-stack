import { resolveLimits } from '@mermaid-js/core/limits';
import { parseAgentflow } from '@mermaid-js/diagram-agentflow/language';
import { parseArchitecture } from '@mermaid-js/diagram-architecture/language';
import { parseBlock } from '@mermaid-js/diagram-block/language';
import { language as c4 } from '@mermaid-js/diagram-c4/language';
import { parseClass } from '@mermaid-js/diagram-class/language';
import { parseCynefin } from '@mermaid-js/diagram-cynefin/language';
import { parseEr } from '@mermaid-js/diagram-er/language';
import { parseEventModel } from '@mermaid-js/diagram-eventmodeling/language';
import { parseFlowchart } from '@mermaid-js/diagram-flowchart/language';
import { parseGantt } from '@mermaid-js/diagram-gantt/language';
import { parseGitGraph } from '@mermaid-js/diagram-gitgraph/language';
import { parseInfo } from '@mermaid-js/diagram-info/language';
import { parseIshikawa } from '@mermaid-js/diagram-ishikawa/language';
import { parseJourney } from '@mermaid-js/diagram-journey/language';
import {
  detectYaml,
  parseJson,
  parseYamlDiagram,
} from '@mermaid-js/diagram-json/language';
import { parseKanban } from '@mermaid-js/diagram-kanban/language';
import { parseMindmap } from '@mermaid-js/diagram-mindmap/language';
import { parsePacket } from '@mermaid-js/diagram-packet/language';
import { parsePie } from '@mermaid-js/diagram-pie/language';
import { parseQuadrant } from '@mermaid-js/diagram-quadrant/language';
import { parseRadar } from '@mermaid-js/diagram-radar/language';
import { parseRailroad } from '@mermaid-js/diagram-railroad/language';
import { parseRequirement } from '@mermaid-js/diagram-requirement/language';
import { parseSankey } from '@mermaid-js/diagram-sankey/language';
import { parseSequence } from '@mermaid-js/diagram-sequence/language';
import { parseState } from '@mermaid-js/diagram-state/language';
import { parseTimeline } from '@mermaid-js/diagram-timeline/language';
import { parseTreemap } from '@mermaid-js/diagram-treemap/language';
import { parseTreeView } from '@mermaid-js/diagram-treeview/language';
import { parseUsecase } from '@mermaid-js/diagram-usecase/language';
import { parseVenn } from '@mermaid-js/diagram-venn/language';
import { parseWardley } from '@mermaid-js/diagram-wardley/language';
import { parseXyChart } from '@mermaid-js/diagram-xychart/language';
import { zenuml } from '@mermaid-js/diagram-zenuml';
import { createInstance, DETECTORS } from '@mermaid-js/mermaid-base/internal';

/**
 * `mermaid.parse` without the renderers: the library's own preprocessing,
 * detection and error reporting, with only the parsers plugged in. The whole
 * library would not fit in the Worker.
 */
type Context = Parameters<typeof zenuml.parse>[1];
type Options = Pick<Context, 'preprocessed' | 'claims'> &
  ReturnType<typeof resolveLimits>;
type Parse = (
  text: string,
  options: Options,
  context: Context,
) => ReturnType<typeof zenuml.parse> | object;

const PARSERS: Record<string, Parse> = {
  agentflow: (text, options, { config }) =>
    parseAgentflow(text, {
      ...options,
      inheritDir: config.flowchart?.inheritDir === true,
    }),
  architecture: parseArchitecture,
  block: parseBlock,
  c4: (text, options) => c4.parse(text, { ...options, keepTokens: true }),
  class: parseClass,
  cynefin: parseCynefin,
  er: parseEr,
  eventmodeling: parseEventModel,
  flowchart: (text, options, { config }) =>
    parseFlowchart(text, {
      ...options,
      inheritDir: config.flowchart?.inheritDir,
    }),
  gantt: parseGantt,
  // A diagram may rename the main branch, so its config has to reach the parser.
  gitGraph: (text, options, { config }) =>
    parseGitGraph(text, { ...options, ...config.gitGraph }),
  info: parseInfo,
  ishikawa: parseIshikawa,
  journey: parseJourney,
  json: (text, options) =>
    detectYaml(text, options.preprocessed)
      ? parseYamlDiagram(text, options)
      : parseJson(text, options),
  kanban: parseKanban,
  mindmap: parseMindmap,
  packet: (text, options, { config }) =>
    parsePacket(text, { ...options, config: config.packet }),
  pie: parsePie,
  quadrantChart: parseQuadrant,
  radar: parseRadar,
  railroad: parseRailroad,
  requirement: parseRequirement,
  sankey: parseSankey,
  sequence: parseSequence,
  state: parseState,
  timeline: parseTimeline,
  treeView: parseTreeView,
  treemap: parseTreemap,
  usecase: parseUsecase,
  venn: parseVenn,
  wardley: parseWardley,
  xychart: parseXyChart,
  zenuml: (text, options, ctx) => zenuml.parse(text, ctx),
};

const rows = DETECTORS.map((row) => ({
  ...row,
  load: async () => ({
    id: row.id,
    formats: row.formats,
    parse: (text: string, context: Context) =>
      PARSERS[row.id!]!(
        text,
        {
          ...(context.limits ?? resolveLimits(context.config)),
          preprocessed: context.preprocessed,
          claims: context.claims,
        },
        context,
      ),
  }),
}));

const mermaid = createInstance(rows as never);

/** Rejects with the library's `MermaidError` when the diagram is broken. */
export const parseDiagram = async (code: string): Promise<void> => {
  await mermaid.parse(code);
};
