import { useId, useState } from 'react';
import { Markdown } from '@/modules/knowledge/presentation/markdown';
import { Segmented, segmentedIds } from '@/shared/ui/controls';

type View = 'preview' | 'markdown';

const VIEWS = [
  {
    value: 'preview',
    label: 'Podgląd',
    'data-e2e': 'time:description-view:preview',
  },
  {
    value: 'markdown',
    label: 'Markdown',
    'data-e2e': 'time:description-view:markdown',
  },
] as const;

/** A task's notes, rendered from Markdown or shown as the text they are. */
export const TaskDescription = ({ description }: { description: string }) => {
  const [view, setView] = useState<View>('preview');
  const id = useId();
  const ids = segmentedIds(id, view);

  return (
    <section aria-label="Opis" className="flex flex-col gap-2">
      <div className="self-end">
        <Segmented
          size="sm"
          label="Widok opisu"
          panel={id}
          options={[...VIEWS]}
          value={view}
          onChange={setView}
        />
      </div>
      <div
        role="tabpanel"
        id={ids.panel}
        aria-labelledby={ids.tab}
        tabIndex={0}
        data-e2e="time:description-full"
        className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        {view === 'preview' ? (
          <Markdown source={description} className="text-sm" />
        ) : (
          <p className="whitespace-pre-wrap break-words font-mono text-sm">
            {description}
          </p>
        )}
      </div>
    </section>
  );
};
