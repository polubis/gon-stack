import { useLayoutEffect, useState } from 'react';
import { context } from '@repo/react-kit/context';
import { useDataChanges } from '@/shared/data-sync/presentation/use-data-changes';
import { createMediator } from '../core/mediator';
import { FEATURE_NAME } from '../configuration/constraints';

export const [Provider, useContext] = context(FEATURE_NAME, () => {
  const [{ facade, register }] = useState(createMediator);

  useLayoutEffect(() => {
    const unsub = register();
    return () => unsub();
  }, [register]);

  // MCP changed data: reload only that widget, quietly.
  useDataChanges('finance', () => facade.refresh('finance'));
  useDataChanges('time', () => facade.refresh('time'));
  useDataChanges('knowledge', () => facade.refresh('knowledge'));

  return facade;
});
