import { parseTimeline } from './media-source';
import { Markdown } from './markdown';

/**
 * ```timeline``` block: stages split by a `---` line. First line of a stage is
 * its title, the rest is Markdown shown in smaller type.
 */
export const Timeline = ({ source }: { source: string }) => {
  const stages = parseTimeline(source);
  if (stages.length === 0) return null;
  return (
    <ol
      aria-label="Oś czasu"
      className="flex flex-col border-l-2 border-line-strong pl-5"
    >
      {stages.map((stage, at) => (
        <li
          key={at}
          style={{ animationDelay: `${Math.min(at, 8) * 80}ms` }}
          className="relative flex animate-timeline-in flex-col gap-1 pb-5 last:pb-0 motion-reduce:animate-none"
        >
          <span
            aria-hidden="true"
            className="absolute -left-timeline-dot top-1.5 size-3 rounded-full border-2 border-surface bg-brand"
          />
          <h4 className="text-base font-semibold">{stage.title}</h4>
          {stage.body ? (
            <div className="text-sm text-ink-soft [&_h2]:text-base [&_h3]:text-sm [&_h4]:text-sm">
              <Markdown source={stage.body} />
            </div>
          ) : null}
        </li>
      ))}
    </ol>
  );
};
