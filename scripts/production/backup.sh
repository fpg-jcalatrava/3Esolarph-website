#!/bin/sh
set -eu
# Back up the live database with SQLite's online backup API and archive media.
container=${PROD_CONTAINER:-3esolarph-prod-app}
out=${1:-./backups/$(date -u +%Y%m%dT%H%M%SZ)}
umask 077
mkdir -p "$out"
case "$out" in /*) ;; *) out="$(pwd)/$out" ;; esac
tmp="/tmp/3esolar-backup-$(date +%s)-$$.db"
cleanup() { docker exec "$container" rm -f "$tmp" >/dev/null 2>&1 || true; }
trap cleanup EXIT HUP INT TERM
docker exec "$container" node /app/scripts/production/backup-db.cjs "$tmp"
docker cp "$container:$tmp" "$out/3esolar.db"
docker exec "$container" tar -C /app/uploads -cf - . > "$out/uploads.tar"
printf '%s\n' "Backup written to $out (contains private customer data)."
