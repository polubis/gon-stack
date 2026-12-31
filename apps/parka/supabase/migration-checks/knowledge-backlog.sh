#!/usr/bin/env bash
# Migration compatibility check (VYB-1331): topics written the OLD way (backlog
# = no study day) must end up right once `knowledge_backlog_flag` runs.
# Steps: reset the local DB to the version before it, insert legacy rows, run
# the migration, assert. Destructive for the local DB (it is reset).
# Run: `pnpm db:test:migration` (needs `pnpm db:start`).
set -euo pipefail
cd "$(dirname "$0")/../.."
dir="supabase/migration-checks"
db="supabase_db_parka"
before="20261211090000"

pnpm exec supabase db reset --version "$before" >/dev/null
docker exec -i "$db" psql -U postgres -v ON_ERROR_STOP=1 -q <"$dir/knowledge-backlog.legacy.sql"
pnpm exec supabase migration up >/dev/null
docker exec -i "$db" psql -U postgres -v ON_ERROR_STOP=1 -q <"$dir/knowledge-backlog.verify.sql"
# Drop the seeded legacy rows: leave a clean, fully migrated local DB.
pnpm exec supabase db reset >/dev/null
echo "knowledge backlog migration: legacy rows migrated correctly"
