# Environments and deployment

| Environment | Web | Worker | Postgres / Redis | Trigger |
| --- | --- | --- | --- | --- |
| `local` | `pnpm dev` or Compose `app` profile | Compose or `pnpm --filter @pipeline/worker dev` | Compose | — |
| `preview` | Vercel preview per PR | none (jobs wait in the outbox) | preview database (Neon branch optional) | every PR |
| `production` | Vercel, production domain | Railway (`apps/worker/Dockerfile`) | Neon Postgres + managed Redis | merge to `main` (both deploy automatically) |

Keep web, worker, Postgres and Redis in the same region (or adjacent ones). Everything goes over TLS: `sslmode=require` on
Postgres URLs, `rediss://` for Redis, HTTPS only for the web app (which also enables the `__Host-` session cookie).

## Web (Vercel)

- Vercel's Git integration builds every PR (preview) and `main` (production). All API routes use the Node runtime
  (`export const runtime = 'nodejs'`) because they use Prisma.
- Root directory `apps/web`, install `pnpm install --frozen-lockfile`. The build uses `transpilePackages`, so no
  separate package build step is needed.
- Migrations are **not** run by Vercel (see Migrations below). They must be backward compatible with the web
  version that is live (expand/contract), so the order of web and worker deploys does not matter.

## Worker (Railway)

Railway's GitHub integration builds `apps/worker/Dockerfile` and deploys it on every push to `main` (GitHub shows
these as the `believable-light / production` deployment). Worker secrets live in the Railway service's variables.

The container health check passes while the worker's heartbeat file is under 30s old; the worker writes it only after
Postgres and Redis both answer.

## Migrations

The worker service's **pre-deploy command** in Railway is `pnpm db:deploy`: Prisma migrations, Mastra's storage tables
and the reference-data seed (an upsert), all as the migrator role. Railway runs it in the new image before switching
traffic; if it fails, the deploy stops and the previous worker keeps running. The Compose `migrate` service runs the
same script.

The command is set in the Railway dashboard (service → Settings → Deploy → Pre-deploy Command), not in the repo.
Railway has deprecated config files, and a service that never used one before 2026-08-28 cannot opt in, so a
`railway.json` here would be ignored.

The Railway worker service needs `MIGRATE_DATABASE_URL` next to `DATABASE_URL`:

- the user is `pipeline_migrator`, with that role's own password (not `pipeline_app`'s);
- the host is Neon's direct connection (no `-pooler`);
- it points at the production Neon database that Vercel's `DATABASE_URL` uses. If it points anywhere else, the
  pre-deploy step migrates that database, the deploy still succeeds, and the web app fails on the missing tables.

After a merge with a migration, open the Railway deployment and check the pre-deploy step passed, then load a page
that reads the new column or table. Keep migrations expand/contract so the live web and worker keep working during
the change.

### When the pre-deploy step fails

The previous worker keeps running, but Vercel has already deployed the web app, so pages that read the new columns
return 500 until the migration is applied. Read the deployment's Deploy Logs:

| Log line | Cause | Fix |
|---|---|---|
| `must be owner of table …` (42501) | `MIGRATE_DATABASE_URL` signs in as a role other than `pipeline_migrator` | Use the migrator role and its password |
| `P1000` or `P1001` right after the `Datasource` line | The password is not the one the role has in Neon | Set it: `alter role pipeline_migrator password '…';` in Neon's SQL editor, then redeploy |
| `P3009`, or a migration listed as failed | An earlier attempt left an unfinished row in `_prisma_migrations` | If nothing from it was applied, mark it rolled back (below), then redeploy |

```sql
update _prisma_migrations set rolled_back_at = now()
where migration_name = '<migration>' and finished_at is null;
```

To restore the site without waiting on Railway, run `pnpm db:migrate` locally with `MIGRATE_DATABASE_URL` set to the
production migrator URL.

## Supply chain

`security` runs gitleaks (full history), `pnpm audit --prod`, OSV-Scanner against the lockfile, CodeQL
(`security-extended`) and produces a CycloneDX SBOM artifact, on every PR and weekly. Reviewed OSV exceptions live
in `osv-scanner.toml` with an expiry date. Dependabot groups related packages; `ci` enforces the lockfile with
`--frozen-lockfile`.

## Main site and admin host

| Variable | Example | Meaning |
| --- | --- | --- |
| `APP_URL` | `https://pipeline.example` | Public URL of the main site: links in emails, secure cookies on https |
| `EXTRA_HOSTS` | `pipeline.example.org` | Optional, comma-separated. More hosts the main site answers on (another domain, a dev tunnel); email links use the host the request came in on |
| `ADMIN_HOST` | `admin.pipeline.example` | Optional. The admin area and admin API answer only on this host, with their own sign-in |
| `ADMIN_STEP_UP` | `off` | Optional. `off` stops asking admins for an authenticator code before sensitive actions. Leave unset in real use: with it off, a stolen admin session can do everything |

- With `ADMIN_HOST`, `/admin/*` on the main site redirects to the admin host, `/api/v1/admin/*` on the main site
  returns 404, and the admin host serves only `/admin`, `/api` and `/account`. Its `/` opens the console overview and
  its `/signin` redirects to the console's own sign-in at `/admin/signin`. Session cookies are host-only, so an admin
  signs in separately on the admin host.
- **Don't set `AUTH_URL`** (the app refuses to start with both): Auth.js must build sign-in links from each request's
  host. To make that safe, the app answers only on `APP_URL`'s host and `ADMIN_HOST` (others get 421) and refuses to
  email a sign-in link for any other host. Point both DNS names at the web app (on Vercel: add both domains).
- Vercel preview deployments have their own hostnames: set `APP_URL` to the preview URL in the Preview environment, or
  set `AUTH_URL` there instead (and no `ADMIN_HOST`).
- Admins are granted with `pnpm db:seed:admin <email>` (records who, when and why in `PlatformAdmin`, audited).
