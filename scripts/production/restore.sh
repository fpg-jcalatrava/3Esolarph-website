#!/bin/sh
set -eu
# Destructive: replaces production database and media. Take a current backup first.
if [ "${1:-}" != "--confirm-restore" ] || [ -z "${2:-}" ]; then
  echo "Usage: $0 --confirm-restore /absolute/path/to/backup" >&2
  exit 2
fi
backup_dir=$2
case "$backup_dir" in /*) ;; *) echo 'Use an absolute backup path.' >&2; exit 2;; esac
[ -f "$backup_dir/3esolar.db" ] && [ -f "$backup_dir/uploads.tar" ] || { echo 'Backup files missing.' >&2; exit 1; }
container=${PROD_CONTAINER:-3esolarph-prod-app}
image=${PRODUCTION_IMAGE:?Set PRODUCTION_IMAGE to the compatible image tag}
state=$(docker inspect --format '{{.State.Running}}' "$container" 2>/dev/null || printf 'false')
[ "$state" = false ] || { echo 'Stop the application and every database writer before restoring.' >&2; exit 1; }
database_volume=${DATABASE_VOLUME:-3esolarph-prod_prod_database}
uploads_volume=${UPLOADS_VOLUME:-3esolarph-prod_prod_uploads}
docker volume inspect "$database_volume" "$uploads_volume" >/dev/null
docker run --rm -v "$backup_dir:/backup:ro" --entrypoint node "$image" -e "const D=require('better-sqlite3');const d=new D('/backup/3esolar.db',{readonly:true,fileMustExist:true});if(d.pragma('integrity_check',{simple:true})!=='ok')process.exit(1)"
docker run --rm -v "$database_volume:/data" -v "$uploads_volume:/uploads" -v "$backup_dir:/backup:ro" --entrypoint sh "$image" -c 'set -eu; tar -tf /backup/uploads.tar >/dev/null; cp /backup/3esolar.db /data/3esolar.db.new; chown 1000:1000 /data/3esolar.db.new; mv /data/3esolar.db.new /data/3esolar.db; rm -f /data/3esolar.db-wal /data/3esolar.db-shm; find /uploads -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +; tar -xf /backup/uploads.tar -C /uploads; chown -R 1000:1000 /uploads'
echo 'Restore complete. Start the compatible application version and verify it before routing traffic.'
