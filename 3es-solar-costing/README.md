# 3ES Solar Costing — development preview

This separate application is **not production ready**. It currently provides a single-admin local sign-in, a preliminary server-calculated BOM, draft project snapshots, master-price updates, and preliminary internal and supplier XLSX exports. It includes an initial single-inverter costing review and customer PDF workflow, but does not yet provide user roles, rate limiting, supplier response management, multi-inverter proposal support, or production deployment. Do not expose it publicly or use its totals as final quotations.

## Run locally

Requires Node.js 22 and Docker Compose. All commands below run from this directory. The database is bound to `127.0.0.1:5433`, separate from the public website.

1. Run `npm ci`.
2. Copy `.env.example` to `.env`. Change `POSTGRES_PASSWORD` and update the password inside `DATABASE_URL` to match. Generate a random session secret with `openssl rand -base64 32` and set `SESSION_SECRET`. Set `ADMIN_EMAIL`.
3. Set up the PDF generator: `python3 -m venv .venv`, then `.venv/bin/pip install -r requirements-proposal.txt`. Set `PROPOSAL_PYTHON` in `.env` to the absolute path of `.venv/bin/python` in this directory.
4. Generate a bcrypt password hash (when prompted, enter your password; it is not echoed):

   ```sh
   read -rs COSTING_PASSWORD
   export COSTING_PASSWORD
   node -e 'console.log(require("bcryptjs").hashSync(process.env.COSTING_PASSWORD, 12))'
   unset COSTING_PASSWORD
   ```

   Put the resulting hash in `.env` as `ADMIN_PASSWORD_HASH='...'`, escaping each dollar sign as `\$` because Next.js expands dollar signs even in single-quoted environment values.
5. Start the database with `docker compose up -d db`, then run `npm run db:generate`, `npm run db:migrate` and `npm run db:seed`.
6. Run `npm run dev` and open http://127.0.0.1:3100. Stop the app with Ctrl+C. Stop the database with `docker compose stop db`; do not remove the database volume if you need its data.

`npm test` runs the unit tests. The seed inserts missing baseline records without overwriting existing price history. Historical workbooks and supplier references must be reconciled before use; the catalog and technical assumptions remain estimates.

## Scope and safety

The full requested scope is in `docs/REQUIREMENTS.md`. Review `docs/SOURCE_REFERENCES.md` for unlocated references. Current sign-in is an environment-configured single admin account and is suitable only for local development: proper database-backed accounts, roles, audit logging, rate limiting, session revocation, and security review are outstanding. The initial costing review and proposal workflow is a development preview only, limited to one inverter group; it is not approved for issuing customer quotations.

### Sending a client quotation

Calculate the system, choose **Create Quotation**, complete the costing review, then download and review the 3Es PDF. The quotation page can send that approved PDF using the admin's own SMTP settings. The sender is fixed to `sales@3esolarph.com`. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURITY` (`starttls` or `tls`), `SMTP_USER`, and `SMTP_PASSWORD` in the admin environment; restart the service after changing them. Use an app password or SMTP credential supplied by the mail provider, not a committed secret. For implicit TLS typically use port 465; for STARTTLS typically use port 587. A send confirmation means the SMTP server accepted the message, not that the recipient received it. The recipient and successful send event are recorded in the audit log. The PDF generator requires the Python environment described above.
