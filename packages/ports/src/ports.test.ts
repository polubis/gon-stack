import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ownerOf,
  portFor,
  SUPABASE_ENV_NAMES,
  supabaseEnv,
  supabasePorts,
  supabaseUrl,
  urlFor,
} from './ports.js';
import {
  APP_INDEX,
  IGNORED_APPS,
  MAX_PORT,
  RESERVED_PORTS,
  SUPABASE_KEYS,
} from './registry.js';
import type { App } from './registry.js';

const apps = Object.keys(APP_INDEX) as App[];

const allPorts = (): number[] =>
  apps.flatMap((app) => [
    portFor(app, 'dev'),
    portFor(app, 'e2e'),
    ...Object.values(supabasePorts(app)),
  ]);

describe('registry', () => {
  it('gives every port to exactly one owner', () => {
    const ports = allPorts();
    expect(new Set(ports).size).toBe(ports.length);
  });

  it('keeps every port below the ephemeral range', () => {
    expect(Math.max(...allPorts())).toBeLessThanOrEqual(MAX_PORT);
  });

  it('avoids reserved tool ports', () => {
    const ports = new Set(allPorts());
    expect(RESERVED_PORTS.filter((port) => ports.has(port))).toEqual([]);
  });

  it('lists the same apps as the apps folder', () => {
    const onDisk = readdirSync(join(import.meta.dirname, '../../../apps'), {
      withFileTypes: true,
    })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .filter((name) => !(IGNORED_APPS as readonly string[]).includes(name));
    expect(onDisk.sort()).toEqual([...apps].sort());
  });

  it('uses unique, gapless indices', () => {
    const indices = Object.values(APP_INDEX).sort((a, b) => a - b);
    expect(indices).toEqual(indices.map((_, i) => i));
  });

  it('keeps supabase blocks disjoint', () => {
    const flat = apps.flatMap((app) => {
      return Object.entries(supabasePorts(app))
        .filter(([name]) => name !== 'inspector')
        .map(([, port]) => port);
    });
    expect(new Set(flat).size).toBe(flat.length);
  });
});

describe('api', () => {
  it('builds dev and e2e ports and urls', () => {
    expect(portFor('parka', 'dev')).toBe(4402);
    expect(portFor('parka', 'e2e')).toBe(4502);
    expect(urlFor('parka', 'e2e')).toBe('http://127.0.0.1:4502');
  });

  it('builds supabase ports and url', () => {
    expect(supabasePorts('parka')).toMatchObject({
      api: 20020,
      db: 20021,
      inspector: 9302,
    });
    expect(supabaseUrl('parka')).toBe('http://127.0.0.1:20020');
  });

  it('exports an env name for every supabase key', () => {
    const env = supabaseEnv('parka');
    expect(Object.keys(env).sort()).toEqual(
      SUPABASE_KEYS.map((key) => SUPABASE_ENV_NAMES[key]).sort(),
    );
    expect(Object.values(env).every((v) => /^\d+$/.test(v))).toBe(true);
  });

  it('finds the owner of a port', () => {
    expect(ownerOf(4502)).toEqual({ app: 'parka', role: 'e2e' });
    expect(ownerOf(20021)).toEqual({ app: 'parka', role: 'supabase.db' });
    expect(ownerOf(1)).toBeNull();
  });
});
