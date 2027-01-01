import { defer, finalize, from, map } from 'rxjs';
import type { Store } from '../store';
import type { Category, CategoryId } from '../../domain/models';
import { fetchCategories } from '../../integration/repository';

/**
 * The stored categories, except those changed here while the read was in
 * flight: its answer may be older than them, so the local state wins.
 */
export const readCategories = (store: Store, signal: AbortSignal) =>
  defer(() => {
    const changed = new Set<CategoryId>();
    const stop = store.$categories.listen((next, previous) => {
      const before = new Set<Category>(previous);
      const after = new Set<Category>(next);
      for (const c of next) if (!before.has(c)) changed.add(c.id);
      for (const c of previous ?? []) if (!after.has(c)) changed.add(c.id);
    });

    return from(fetchCategories(signal)).pipe(
      map((read) => [
        ...read.filter((c) => !changed.has(c.id)),
        ...store.$categories.get().filter((c) => changed.has(c.id)),
      ]),
      finalize(stop),
    );
  });
