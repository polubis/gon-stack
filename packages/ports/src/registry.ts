/** Append-only: never reorder or reuse an index. New app = next free index. */
export const APP_INDEX = {
  'content-maker': 0,
  kdebek: 1,
  parka: 2,
  'polubinski-dev': 3,
  'romantic-app': 4,
  'talent-orbit': 5,
  'uih-docs': 6,
} as const;

export type App = keyof typeof APP_INDEX;

/** Apps on disk that never get ports. */
export const IGNORED_APPS = ['docs', 'web'] as const;

export const BANDS = {
  dev: 4400,
  e2e: 4500,
  inspector: 9300,
  supabase: 20000,
} as const;

export const SUPABASE_STRIDE = 10;

/** Fixed offsets inside the supabase block (stride 10). Inspector lives in its own band. */
export const SUPABASE_OFFSETS = {
  api: 0,
  db: 1,
  shadow: 2,
  studio: 3,
  inbucket: 4,
  analytics: 5,
  pooler: 6,
} as const;

export const SUPABASE_KEYS = [
  'api',
  'db',
  'shadow',
  'studio',
  'inbucket',
  'analytics',
  'pooler',
  'inspector',
] as const;

export type SupabaseKey = (typeof SUPABASE_KEYS)[number];

/** Linux ephemeral range starts at 32768. */
export const MAX_PORT = 32767;

/** Well-known tool ports a registered port must never collide with. */
export const RESERVED_PORTS = [
  3000, 3306, 4321, 5173, 5432, 6379, 8080, 8083, 8787, 9229, 54320, 54321,
  54322, 54323, 54324, 54325, 54326, 54327, 54328, 54329,
] as const;
