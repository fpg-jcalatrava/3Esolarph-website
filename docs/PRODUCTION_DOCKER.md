# Manual production image and operations

**Not ready for public deployment.** Authentication lacks rate limiting, inquiry protection and notification are incomplete, and legal content is placeholder. Review README security gaps and complete them before public use. These instructions do not authorize cutover.

## Production release image

The current release image is `fpgjcalatrava/3esolarph-website:release-20261201-135706`, built for **linux/amd64**. It was transferred directly to the server; a Docker Hub push failed because the local credentials lacked access. Compose defaults to this release tag. Check `uname -m` on the server before use; `x86_64` is compatible. This image must not be used on an ARM server.

Copy `docker-compose.prod.yml`, `.env.production.example`, and `scripts/production/` to the deployment directory through your reviewed process. After explicit approval for server changes, run from that directory:

```sh
cp .env.production.example .env.production
chmod 600 .env.production
# Load the image archive transferred from the build machine.
docker load -i /path/to/3esolar-release.tar.gz
```

The Compose file uses the release tag by default. To choose a different release, **export** `PRODUCTION_IMAGE` in the shell before running Compose; values in the service's `env_file` do not control Compose interpolation. Use the same image value for migration, startup, backup and rollback. `.env.production` is separate from development. `DATABASE_PATH` is fixed to `/app/data/3esolar.db` by Compose. Sessions are random opaque tokens stored as SHA-256 hashes; a session secret is not used. SMTP, configurable contact/Messenger information, app URL, and image uploads are **not implemented**; adding variables does not enable them. The uploads volume is reserved for future functionality.

## Before cutover, after explicit approval

Check free disk (`df -h`), RAM and swap (`free -h`), architecture, image tag, and the existing proxy configuration. Back up the running version and record its image ID. If there is an existing database, run `scripts/production/backup.sh` and verify its output. Never delete volumes. Plan downtime and test a restore. Do not run this on the 1 GB host:

```sh
# In the deployment directory; this step changes the production database.
docker compose -p 3esolarph-prod -f docker-compose.prod.yml run --rm --no-deps --entrypoint node app /app/scripts/production/migrate.cjs
# Start only after migration succeeds and after approval for traffic change.
docker compose -p 3esolarph-prod -f docker-compose.prod.yml up -d --no-build
docker compose -p 3esolarph-prod -f docker-compose.prod.yml ps
docker exec 3esolarph-prod-app node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>{console.log(r.status);if(!r.ok)process.exit(1)})"
```

The first migration creates a version ledger and the existing baseline tables with `IF NOT EXISTS`, verifies expected columns, and runs transactionally. It preserves existing rows. It does not convert incompatible schemas and fails on missing expected columns or changed migration checksums. The application still has its original startup schema creation and seed behavior; migrate an existing database only after a verified backup. Future schema changes need reviewed, forward-only versioned SQL and a compatibility plan. This is not a complete Drizzle migration system.

For first-admin provisioning, with the application stopped and after migration, use an interactive shell with a unique password supplied via a protected environment (avoid shell history), then run `docker compose -p 3esolarph-prod -f docker-compose.prod.yml run --rm --no-deps -e ADMIN_PASSWORD --entrypoint node app /app/scripts/production/create-admin.cjs`. The script prompts for the email and refuses to create a second administrator. Clear the environment variable afterwards.

## Backup and restore

Run `scripts/production/backup.sh /secure/backups/release-1` against the running container. The script uses SQLite online backup, including WAL state, and writes an unencrypted database and media archive. Restrict permissions and copy encrypted backups off-server. It excludes environment files and secrets; archive reviewed non-secret deployment configuration separately. Backups contain customer information.

To restore, stop traffic and the app, verify the backup and keep the current database backup. The following example replaces the production database and media and **must only be executed with explicit approval**. Use the same image, volumes and architecture; edit the backup path to an absolute path. The one-off container runs with root only to restore file ownership, and does not delete Docker volumes.

```sh
docker compose -p 3esolarph-prod -f docker-compose.prod.yml stop app
# BACKUP_DIR must contain 3esolar.db and uploads.tar from the same backup.
BACKUP_DIR=/absolute/path/to/backup
PRODUCTION_IMAGE=fpgjcalatrava/3esolarph-website:release-20261201-135706
# Verify database before touching production volume.
docker run --rm -v "$BACKUP_DIR:/backup:ro" --entrypoint node "$PRODUCTION_IMAGE" -e "const D=require('better-sqlite3');let d=new D('/backup/3esolar.db',{readonly:true});if(d.pragma('integrity_check',{simple:true})!=='ok')process.exit(1)"
docker run --rm -v 3esolarph-prod_prod_database:/data -v 3esolarph-prod_prod_uploads:/uploads -v "$BACKUP_DIR:/backup:ro" --entrypoint sh "$PRODUCTION_IMAGE" -c 'set -eu; cp /backup/3esolar.db /data/3esolar.db.new; chown 1000:1000 /data/3esolar.db.new; mv /data/3esolar.db.new /data/3esolar.db; rm -f /data/3esolar.db-wal /data/3esolar.db-shm; find /uploads -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +; tar -xf /backup/uploads.tar -C /uploads; chown -R 1000:1000 /uploads'
docker compose -p 3esolarph-prod -f docker-compose.prod.yml up -d --no-build
```

Restore overwrites database and uploaded media; those actions are irreversible without the pre-restore backup. Do not restore while any process has the database open. Validate integrity and health and compare package/inquiry records before resuming traffic.

## Rollback and Nginx

If a migration is backward-compatible, switch to the recorded previous image tag after approval. If not, stop all writers and restore the matching pre-upgrade database and media snapshot before starting the previous image. Rollback may discard changes made since that snapshot; preserve a current backup first. Confirm health before routing traffic.

`nginx-production-example.conf` is a location snippet for the existing TLS server block. It does not install or change certificates. Review client-IP trust and headers for the actual proxy chain. Do not apply automatically. After explicit authorization and a manual Nginx change, use `sudo nginx -t`, `sudo systemctl reload nginx`, and `curl -I https://3esolarph.com`; restore the saved configuration and reload if validation fails. Do not modify DNS or run Certbot as part of deployment.

A scripted equivalent for the production volume names is `PRODUCTION_IMAGE=fpgjcalatrava/3esolarph-website:release-20261201-135706 scripts/production/restore.sh --confirm-restore /absolute/path/to/backup`. It requires the app to be stopped and verifies the database before replacing data. The operator must independently ensure no other process is using the volumes. The script has not been exercised against a production database.

## Publishing a later release

Build on a separate machine using the server architecture. Docker Hub login and repository write permission are required. Use a new release tag; do not store Docker Hub credentials in the repository.

```sh
docker login
docker buildx build --platform linux/amd64 --target runtime --load \
  -t fpgjcalatrava/3esolarph-website:release-2 .
docker push fpgjcalatrava/3esolarph-website:release-2
```

After review and explicit deployment approval, update the Compose default tag or export `PRODUCTION_IMAGE` with the new tag, then follow the backup, migration and startup steps above. Do not build on the resource-constrained server.
