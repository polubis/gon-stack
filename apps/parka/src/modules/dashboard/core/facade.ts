import type { WidgetKey } from '../domain/models';
import type { Registry } from './registry';
import type { Store } from './store';

const WIDGETS: WidgetKey[] = ['finance', 'time', 'knowledge', 'notifications'];

export const createFacade = (store: Store, trigger: Registry['trigger']) => ({
  loadAll: () =>
    WIDGETS.forEach((widget) => trigger('[TRIGGER]_LOAD', { widget })),
  load: (widget: WidgetKey) => trigger('[TRIGGER]_LOAD', { widget }),
  refresh: (widget: WidgetKey) => trigger('[TRIGGER]_REFRESH', { widget }),
  useFinance: () => store.finance.use(),
  useTime: () => store.time.use(),
  useKnowledge: () => store.knowledge.use(),
  useNotifications: () => store.notifications.use(),
});

export type Facade = ReturnType<typeof createFacade>;
