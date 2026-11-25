# 3Es Solar Energy Solutions and Services

**Work in progress: not production ready.** This repository contains an initial Next.js implementation. It does not yet meet the security, administration, deployment, and testing acceptance criteria in the supplied brief. Do not expose it to the public or use it to collect real customer data until those gaps are resolved.

## Local development

Requires Node.js 22 and native build tools for better-sqlite3.

```sh
npm install
npm run dev
```

The SQLite database defaults to `./data/3esolar.db`; set `DATABASE_PATH` to change it. Five package records are inserted when the package table is empty. Prices are stored as integer centavos. No administrator is seeded.

For local development only, provision the first administrator with a unique password of at least 14 characters using `ADMIN_PASSWORD` in the environment, then run `npm run admin:create`. The script reads an email interactively. Avoid putting credentials in shell history or source control.

## Run locally with Docker Compose

Install and start Docker Desktop, then run:

```sh
docker compose up --build -d
docker compose ps
docker compose logs -f app
```

Open http://localhost:3000. If a development server already uses port 3000, stop it or use `APP_PORT=3001 docker compose up --build -d` and open http://localhost:3001. The container remains bound to localhost.

To stop the container without deleting stored data:

```sh
docker compose down
```

The database and uploads are stored in Docker volumes, which survive `docker compose down` and container recreation. Do not add `--volumes` unless you intend to delete those volumes and their data. To deploy a prebuilt image instead, set `IMAGE` to its versioned image reference and use `docker compose up -d --no-build`. Do not build on the resource-constrained production host.

## Docker development with hot reload

Run the development container separately from the production-style container:

```sh
docker compose -p 3esolarph-dev -f docker-compose.dev.yml up --build
```

Open http://localhost:3001. Changes under `src/` and `public/` are reflected without rebuilding; Next.js Fast Refresh updates the browser for supported changes. The dev database uses its own Docker volume. Set `DEV_PORT` to choose a different host port. Stop with `Ctrl+C`, or from another terminal run `docker compose -p 3esolarph-dev -f docker-compose.dev.yml down`.

Rebuild the development image after changing `package.json`, `package-lock.json`, or other files not mounted into the container. The production Compose setup is unchanged and still runs the optimized image.

## Production image

The production Compose file defaults to the version-tagged AMD64 image on Docker Hub. See [manual production instructions](docs/PRODUCTION_DOCKER.md) before deployment. The local development workflow remains separate.

## Implemented so far

Public informational pages, database-backed package list and details, a simplified estimator, an inquiry form that saves to SQLite, session-based administrator login, package price editing, inquiry viewing and status updates, and a health endpoint. Contact details are intentionally absent because none were supplied.

## Known critical gaps

- Login and inquiry rate limiting, duplicate submission prevention, robust spam protection, audit logging, CSRF review, status history, and notification delivery are incomplete.
- Admin CRUD, content and settings management, project publishing, secure media uploads, inquiry notes, search, filters and CSV export are incomplete.
- The estimator recommends published packages and provides illustrative package-based savings. It lacks backup inputs and payback calculation; its simplified self-consumption model needs domain review.
- Database schema uses initialization on startup, not versioned Drizzle migrations; there is no safe deployment or rollback procedure yet.
- Backup and restore, CI/CD, full accessibility and security review, integration and end-to-end tests, and production container verification remain outstanding.
- Privacy and terms text are placeholders requiring business and legal review. No actual project photography or verified contact information was supplied.

The Docker image and local health endpoint have been checked. This is not a production deployment recommendation; complete the missing work and verification before deployment.
