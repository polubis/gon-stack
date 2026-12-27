import { useEffect, useEffectEvent, useState } from 'react';
import {
  filtersFromParams,
  filtersToParams,
  type KnowledgeFilters,
} from '@/modules/knowledge/domain/filters';
import { writeQueryParams } from '@/shared/router/navigation';

/** Filters and the picked catalog of the visitor, mirrored in the query params. */
export const useShareFilters = () => {
  const [filters, setState] = useState(() =>
    filtersFromParams(new URLSearchParams(window.location.search)),
  );
  // Closing a popup goes back to an address written before the latest choice:
  // put the choice in it again.
  const restore = useEffectEvent(() =>
    writeQueryParams(filtersToParams(filters)),
  );
  useEffect(() => {
    const onPop = () => restore();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const setFilters = (next: KnowledgeFilters) => {
    setState(next);
    writeQueryParams(filtersToParams(next));
  };
  return [filters, setFilters] as const;
};
