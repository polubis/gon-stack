import {
  APP_INDEX,
  BANDS,
  SUPABASE_KEYS,
  SUPABASE_OFFSETS,
  SUPABASE_STRIDE,
} from './registry.js';
import type { App, SupabaseKey } from './registry.js';

export type Band = 'dev' | 'e2e';

export type SupabasePorts = Record<SupabaseKey, number>;

const HOST = '127.0.0.1';

/** Env names for `env(...)` in supabase config.toml. */
export const SUPABASE_ENV_NAMES: Record<SupabaseKey, string> = {
  api: 'PORTS_SUPABASE_API',
  db: 'PORTS_SUPABASE_DB',
  shadow: 'PORTS_SUPABASE_SHADOW',
  studio: 'PORTS_SUPABASE_STUDIO',
  inbucket: 'PORTS_SUPABASE_INBUCKET',
  analytics: 'PORTS_SUPABASE_ANALYTICS',
  pooler: 'PORTS_SUPABASE_POOLER',
  inspector: 'PORTS_SUPABASE_INSPECTOR',
};

export const isApp = (value: string): value is App =>
  Object.hasOwn(APP_INDEX, value);

export const portFor = (app: App, band: Band): number =>
  BANDS[band] + APP_INDEX[app];

export const urlFor = (app: App, band: Band): string =>
  `http://${HOST}:${portFor(app, band)}`;

export const supabasePorts = (app: App): SupabasePorts => {
  const base = BANDS.supabase + SUPABASE_STRIDE * APP_INDEX[app];
  return {
    api: base + SUPABASE_OFFSETS.api,
    db: base + SUPABASE_OFFSETS.db,
    shadow: base + SUPABASE_OFFSETS.shadow,
    studio: base + SUPABASE_OFFSETS.studio,
    inbucket: base + SUPABASE_OFFSETS.inbucket,
    analytics: base + SUPABASE_OFFSETS.analytics,
    pooler: base + SUPABASE_OFFSETS.pooler,
    inspector: BANDS.inspector + APP_INDEX[app],
  };
};

export const supabaseUrl = (app: App): string =>
  `http://${HOST}:${supabasePorts(app).api}`;

export const supabaseEnv = (app: App): Record<string, string> => {
  const ports = supabasePorts(app);
  return Object.fromEntries(
    SUPABASE_KEYS.map((key) => [SUPABASE_ENV_NAMES[key], String(ports[key])]),
  );
};

export const ownerOf = (port: number): { app: App; role: string } | null => {
  for (const app of Object.keys(APP_INDEX) as App[]) {
    if (portFor(app, 'dev') === port) return { app, role: 'dev' };
    if (portFor(app, 'e2e') === port) return { app, role: 'e2e' };
    const ports = supabasePorts(app);
    for (const key of SUPABASE_KEYS) {
      if (ports[key] === port) return { app, role: `supabase.${key}` };
    }
  }
  return null;
};
