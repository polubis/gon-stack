import { useMemo, useState } from 'react';
import { ChevronRight, LoaderCircle } from 'lucide-react';
import { cn } from '@repo/react-kit/cn';
import {
  catalogCheck,
  reelChecked,
  toggleCatalog,
  toggleReel,
  toggleTopic,
  topicCheck,
  type Check,
  type Selection,
  type Tree,
} from '../domain/share-selection';
import type { Reel, TopicId } from '../domain/models';
import { fetchTopic } from '../integration/repository';
import { useContext } from './context';

type Loaded = Record<
  string,
  { status: 'loading' | 'error' } | { status: 'ready'; reels: Reel[] }
>;

const snippet = (body: string): string =>
  body
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[`*_>~|-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'Pusta rolka';

const Box = ({
  check,
  label,
  onChange,
  'data-e2e': e2e,
  children,
}: {
  check: Check | boolean;
  label: string;
  onChange: () => void;
  'data-e2e': `knowledge:share-pick:${string}`;
  children: React.ReactNode;
}) => {
  const state = check === true ? 'all' : check === false ? 'none' : check;
  return (
    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg py-1.5 pr-1 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand">
      <input
        type="checkbox"
        data-e2e={e2e}
        aria-label={label}
        checked={state === 'all'}
        ref={(el) => {
          if (el) el.indeterminate = state === 'some';
        }}
        onChange={onChange}
        className="size-4.5 shrink-0 focus-visible:outline-none"
      />
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </label>
  );
};

const Expander = ({
  open,
  label,
  onToggle,
  'data-e2e': e2e,
}: {
  open: boolean;
  label: string;
  onToggle: () => void;
  'data-e2e': `knowledge:share-expand:${string}`;
}) => (
  <button
    type="button"
    data-e2e={e2e}
    aria-expanded={open}
    aria-label={label}
    onClick={onToggle}
    className="grid size-7 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
  >
    <ChevronRight
      className={cn(
        'size-4 transition-transform motion-reduce:transition-none',
        open && 'rotate-90',
      )}
      aria-hidden="true"
    />
  </button>
);

/**
 * Nested access tree: catalogs, their lessons, their reels. Nothing is picked
 * by default. A pick covers what is under it; reels load when a lesson opens.
 */
export const ShareTreePicker = ({
  selection,
  knownReelTopics,
  onChange,
}: {
  selection: Selection;
  /** Lessons of reels already picked (edit), before their lessons were opened. */
  knownReelTopics: Readonly<Record<string, string>>;
  onChange: (selection: Selection) => void;
}) => {
  const { catalogs, allTopics } = useContext();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [loaded, setLoaded] = useState<Loaded>({});

  const tree: Tree = useMemo(() => {
    const reelsOf = (topicId: string): string[] => {
      const entry = loaded[topicId];
      return entry?.status === 'ready' ? entry.reels.map((r) => r.id) : [];
    };
    return {
      topicsOf: (catalogId) =>
        allTopics.filter((t) => t.catalogId === catalogId).map((t) => t.id),
      catalogOf: (topicId) =>
        allTopics.find((t) => t.id === topicId)?.catalogId ?? '',
      reelsOf,
      topicOf: (reelId) =>
        Object.entries(loaded).find(
          ([, entry]) =>
            entry.status === 'ready' &&
            entry.reels.some((r) => r.id === reelId),
        )?.[0] ?? knownReelTopics[reelId],
    };
  }, [allTopics, loaded, knownReelTopics]);

  const toggleOpen = (key: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  const loadReels = (topicId: TopicId) => {
    setLoaded((current) => ({ ...current, [topicId]: { status: 'loading' } }));
    fetchTopic(topicId).then(
      ({ reels }) =>
        setLoaded((current) => ({
          ...current,
          [topicId]: { status: 'ready', reels },
        })),
      () =>
        setLoaded((current) => ({
          ...current,
          [topicId]: { status: 'error' },
        })),
    );
  };

  const openTopic = (topicId: TopicId) => {
    toggleOpen(topicId);
    if (!loaded[topicId] || loaded[topicId].status === 'error')
      loadReels(topicId);
  };

  if (catalogs.length === 0)
    return (
      <p className="rounded-xl border border-dashed border-line-strong px-3 py-4 text-center text-sm text-ink-soft">
        Najpierw dodaj katalog i lekcje, które chcesz udostępnić.
      </p>
    );

  return (
    <ul
      data-e2e="knowledge:share-tree"
      aria-label="Zawartość linku"
      className="flex max-h-72 flex-col gap-1 overflow-y-auto overflow-x-hidden rounded-2xl border border-line bg-card py-2 pl-2 pr-3"
    >
      {catalogs.map((catalog) => {
        const topics = allTopics.filter((t) => t.catalogId === catalog.id);
        const catalogOpen = open.has(catalog.id);
        return (
          <li key={catalog.id} className="flex flex-col">
            <div className="flex items-center gap-1">
              <Expander
                data-e2e={`knowledge:share-expand:${catalog.id}`}
                open={catalogOpen}
                label={`Rozwiń katalog: ${catalog.name}`}
                onToggle={() => toggleOpen(catalog.id)}
              />
              <Box
                data-e2e={`knowledge:share-pick:${catalog.id}`}
                label={`Katalog: ${catalog.name}`}
                check={catalogCheck(selection, tree, catalog.id)}
                onChange={() =>
                  onChange(toggleCatalog(selection, tree, catalog.id))
                }
              >
                <span className="font-medium">{catalog.name}</span>
                <span className="ml-2 text-xs text-ink-soft">
                  {topics.length} lekcji
                </span>
              </Box>
            </div>
            {catalogOpen ? (
              <ul className="ml-4 flex flex-col border-l border-line pl-2">
                {topics.length === 0 ? (
                  <li className="py-1.5 pl-2 text-xs text-ink-soft">
                    Ten katalog nie ma jeszcze lekcji.
                  </li>
                ) : null}
                {topics.map((topic) => {
                  const topicOpen = open.has(topic.id);
                  const entry = loaded[topic.id];
                  return (
                    <li key={topic.id} className="flex flex-col">
                      <div className="flex items-center gap-1">
                        <Expander
                          data-e2e={`knowledge:share-expand:${topic.id}`}
                          open={topicOpen}
                          label={`Rozwiń lekcję: ${topic.title}`}
                          onToggle={() => openTopic(topic.id)}
                        />
                        <Box
                          data-e2e={`knowledge:share-pick:${topic.id}`}
                          label={`Lekcja: ${topic.title}`}
                          check={topicCheck(selection, tree, topic.id)}
                          onChange={() =>
                            onChange(toggleTopic(selection, tree, topic.id))
                          }
                        >
                          {topic.title}
                          <span className="ml-2 text-xs text-ink-soft">
                            {topic.reelCount} rolek
                          </span>
                        </Box>
                      </div>
                      {topicOpen ? (
                        <ul className="ml-4 flex flex-col border-l border-line pl-2">
                          {entry?.status === 'loading' || !entry ? (
                            <li
                              role="status"
                              className="flex items-center gap-2 py-1.5 pl-2 text-xs text-ink-soft"
                            >
                              <LoaderCircle
                                className="size-3.5 animate-spin motion-reduce:animate-none"
                                aria-hidden="true"
                              />
                              Ładowanie rolek…
                            </li>
                          ) : null}
                          {entry?.status === 'error' ? (
                            <li
                              role="alert"
                              className="flex items-center gap-2 py-1.5 pl-2 text-xs text-danger"
                            >
                              Nie udało się wczytać rolek.
                              <button
                                type="button"
                                onClick={() => loadReels(topic.id)}
                                className="underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                              >
                                Spróbuj ponownie
                              </button>
                            </li>
                          ) : null}
                          {entry?.status === 'ready' &&
                          entry.reels.length === 0 ? (
                            <li className="py-1.5 pl-2 text-xs text-ink-soft">
                              Ta lekcja nie ma jeszcze rolek.
                            </li>
                          ) : null}
                          {entry?.status === 'ready'
                            ? entry.reels.map((reel, at) => (
                                <li
                                  key={reel.id}
                                  className="flex items-center pl-8"
                                >
                                  <Box
                                    data-e2e={`knowledge:share-pick:${reel.id}`}
                                    label={`Rolka ${at + 1}: ${snippet(reel.body)}`}
                                    check={reelChecked(
                                      selection,
                                      tree,
                                      reel.id,
                                    )}
                                    onChange={() =>
                                      onChange(
                                        toggleReel(selection, tree, reel.id),
                                      )
                                    }
                                  >
                                    <span className="mr-2 text-xs text-ink-soft">
                                      {at + 1}.
                                    </span>
                                    {snippet(reel.body)}
                                  </Box>
                                </li>
                              ))
                            : null}
                        </ul>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
};
