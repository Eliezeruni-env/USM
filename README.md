# CuadreEnv USM

USM provides the user-management UI and API that integrate with the CuadreEnv
business system. The repository contains a React/Vite frontend, an Express API,
SQL Server migrations, and .NET integration code.

## Runtime components

- **Frontend:** React 18 + TypeScript + Vite (`frontend-react`, port `5173` in
  development).
- **API:** Express + TypeScript (`express-api`, port `3000` by default).
- **CuadreEnv business data:** SQL Server. User, company, project, payment,
  support-ticket, and operational data use `SQL_SERVER_HOST`, `SQL_SERVER_DB`,
  `SQL_SERVER_USER`, and `SQL_SERVER_PASSWORD`. `SQL_SERVER_DB` defaults to
  `CuadreEnv`.
- **Prospect leads:** PostgreSQL, configured separately through
  `DATABASE_URL` (or `SUPABASE_DB_URL`). This connection is used only by the
  `/api/tickets` lead intake/listing endpoints; it is not the source of truth
  for CuadreEnv users or companies.
- **.NET API:** The proxy uses `DOTNET_API_URL` and compatible JWT issuer,
  audience, and signing-key settings when .NET forwarding is enabled.

## Local development

Configure `express-api/.env` with the SQL Server connection and required JWT
settings. Configure `DATABASE_URL` if the lead endpoints are needed.

```powershell
npm install
npm --prefix express-api install
npm --prefix frontend-react install
npm run dev
```

The frontend is served at `http://localhost:5173` and proxies `/api` requests to
`http://localhost:3000`. To build both applications:

```powershell
npm run build
```

`npm test` runs only database-independent unit checks. The existing
`test:alignment` script exercises live POS endpoints and writes business
transactions; run it only against a disposable test environment, never against
production.

## Database migrations

The SQL scripts are SQL Server/T-SQL migrations. With a reachable SQL Server
and valid credentials configured, run:

```powershell
npm run db:deploy
```

The runner splits scripts on `GO`, honors standalone `USE [database]` batches,
and stops with an error if a batch fails. Several migrations intentionally
target `sqldb_usm_prod`, while later integration migrations target `CuadreEnv`;
review the scripts and the configured SQL Server permissions before deployment.

For Docker, set strong, unique values for `JWT_SECRET`, `REFRESH_SECRET`,
`USER_MANAGEMENT_PASSWORD`, and `SAAS_ENTITLEMENTS_API_KEY`, plus reachable
SQL Server and PostgreSQL connection settings. The Compose file intentionally
does not supply production credentials.

## Integration status

Some screens are still demonstrations rather than persistent CuadreEnv
features. In particular, `mockAnalyticsService` stores plans, simulated
analytics, roles, and project add-ons in browser `localStorage`; backend RBAC
roles are also currently held in process memory. Do not treat those screens as
authoritative billing or access-control data until they are connected to
persistent API endpoints.
