#!/usr/bin/env bash
# Tests the coach portal migration on a throwaway local Postgres 16: applies it twice (it must be re-runnable),
# then runs the security tests as the coach, two clients, an uninvited user and a visitor who is not signed in.
# The operations migration (20261222170000) is applied twice after it and has its own test file and summary line.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"
DIR="$(mktemp -d)"
PORT="${PG_PORT:-55432}"
cleanup() { "$BIN/pg_ctl" -D "$DIR/data" -m fast stop >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap cleanup EXIT
if [ "$(id -u)" = 0 ]; then RUN="runuser -u postgres --"; chown postgres "$DIR"; else RUN=""; fi
$RUN "$BIN/initdb" -D "$DIR/data" -A trust -U postgres >/dev/null
$RUN "$BIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR -c listen_addresses=''" -l "$DIR/log" start >/dev/null
export PGOPTIONS="-c client_min_messages=warning"
PSQL="psql -h $DIR -p $PORT -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
$PSQL -f "$ROOT/supabase/tests/supabase_stub.sql" >/dev/null
$PSQL -f "$ROOT/supabase/migrations/20261222160000_coach_portal.sql" >/dev/null
$PSQL -f "$ROOT/supabase/migrations/20261222160000_coach_portal.sql" >/dev/null
$PSQL -f "$ROOT/supabase/migrations/20261222170000_coach_portal_ops.sql" >/dev/null
$PSQL -f "$ROOT/supabase/migrations/20261222170000_coach_portal_ops.sql" >/dev/null
OUT="$(psql -h "$DIR" -p "$PORT" -U postgres -d postgres -q -f "$ROOT/supabase/tests/coach_portal_test.sql" 2>&1 | grep -E '^(ok|FAIL)' || true)"
echo "$OUT"
OKS=$(grep -c '^ok' <<<"$OUT" || true); FAILS=$(grep -c '^FAIL' <<<"$OUT" || true)
# The operations layer (roster, Today, reminder email, upload cleanup): same database, after the base tests.
OPS="$(psql -h "$DIR" -p "$PORT" -U postgres -d postgres -q -f "$ROOT/supabase/tests/coach_portal_ops_test.sql" 2>&1 | grep -E '^(ok|FAIL)' || true)"
echo "$OPS"
OPS_OKS=$(grep -c '^ok' <<<"$OPS" || true); OPS_FAILS=$(grep -c '^FAIL' <<<"$OPS" || true)
echo "coach portal: $OKS ok, $FAILS fail"
echo "coach portal ops: $OPS_OKS ok, $OPS_FAILS fail"
[ "$FAILS" = 0 ] && [ "$OKS" -gt 0 ] && [ "$OPS_FAILS" = 0 ] && [ "$OPS_OKS" -gt 0 ]
