# Engineering handover ("if I get hit by a bus")

Everything a new engineer needs to keep Pipeline running and keep shipping, with no one to ask. It describes the
hosted setup **as it actually runs today**, which differs from older pages in this folder (see
[Stale docs](#stale-docs)). Last checked against the live system: 2026-12-11.

This repository is public. This page says **where** every secret lives and how to copy or replace it. It never
contains a secret value, a database host name or a personal login, and it must stay that way.

Items marked 👤 could not be confirmed from the repository and need a person to fill in or check.

## 1. The system at a glance

| Piece | Runs on | What deploys it |
| --- | --- | --- |
| Web app (`apps/web`, Next.js) | Vercel, team `christex-foundation`, project `pipeline-platform` | Every merge to `main` (production) and every PR (preview) |
| Worker (`apps/worker`, BullMQ) | Railway, one service built from `apps/worker/Dockerfile` | Every merge to `main` |
| Redis (job queue) | Railway, same project as the worker, **private network only** | Railway's Redis template; no deploys |
| Postgres | Neon, project `pipeline`, branch `production`, database `neondb`, US East (Ohio) | Migrations are run **by hand** (section 6) |
| Email | Resend (`EMAIL_PROVIDER=resend`) | — |
| File storage | Cloudinary (`STORAGE_PROVIDER=cloudinary`) | — |
| AI | Anthropic API | — |
| Sign-in | GitHub OAuth app "Pipeline"; Google OAuth 👤 | — |
| Repository access | GitHub App `pipelineplatform` (github.com/apps/pipelineplatform) | — |
| Code | github.com/christex-foundation/pipeline-platform (public) | — |

Live site: https://pipeline-platform-rosy.vercel.app (a temporary Vercel address; there is no custom domain yet).

How the pieces talk: the web app writes to Postgres only. Anything slow or asynchronous is written to the
`OutboxEvent` table in the same transaction. The worker polls that table, puts jobs on Redis, and runs them (email,
AI agents, GitHub sync). The web app does not connect to Redis, so Redis has no public address. If the worker is down,
nothing is lost: events wait in the outbox.

## 2. Accounts you need

Ask an owner of the `christex-foundation` GitHub organisation first: GitHub access unlocks most of the rest.

| Service | What you need | Who can grant it |
| --- | --- | --- |
| GitHub | Write access to the repository; for app settings, organisation owner or "GitHub App manager" | An organisation owner |
| Vercel | Membership of the `christex-foundation` team | A team owner |
| Railway | Access to the project holding the worker and Redis | 👤 the account that owns the project |
| Neon | Access to the `pipeline` project | 👤 the organisation's engineering account |
| Resend, Cloudinary, Anthropic | A login or an invited seat | 👤 |

👤 **To do now, while the current maintainer is available:** record the login (or the owning account) for every row
above in the organisation's password manager, and make sure at least two people can sign in to each service. Services
owned by one person's account are the largest single risk on this page.

Vercel only deploys commits whose author can access the team. If every deploy fails within a second of a push, check
that the pusher is a team member before looking at the code.

## 3. Secrets: where they live and how to copy them

### The working copies

The values the running system uses are stored in two places, and those are the source of truth:

- **Vercel** → project → Settings → Environment Variables (web app).
- **Railway** → worker service → Variables (worker).

Anyone with access to those dashboards can reveal and copy every value. That is the supported way to recover a key.

### The local copy

The current maintainer also keeps the hosted values in a file called `.env.neon` in the repository root on their own
machine. Git ignores it (`.env.*`). It exists so values can be copied to the clipboard without showing them on screen.
**It is on one laptop and is not a backup.** 👤 Copy its contents into the organisation's password manager.

Copying a value from that file without printing it (macOS):

```bash
# one value, to paste into a form field
grep '^AUTH_SECRET=' .env.neon | cut -d= -f2- | pbcopy

# several KEY=value lines, to paste into Vercel's or Railway's bulk editor
grep -E '^(APP_URL|AUTH_SECRET)=' .env.neon | pbcopy
```

In Vercel, click into the first **Key** box and paste: it splits the lines into rows. In Railway, use **Variables →
Raw Editor**. Both need a redeploy before new values take effect.

### Which variable goes where

| Variable | Vercel (web) | Railway (worker) | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | ✓ | ✓ | Role `pipeline_app`, Neon **pooled** address (host contains `-pooler`) |
| `MIGRATE_DATABASE_URL` | | | Role `pipeline_migrator`, Neon **direct** address. Used only from a developer machine to run migrations. Never put it on Vercel or Railway |
| `REDIS_URL` | | ✓ | Set to the reference `${{Redis.REDIS_URL}}`, not a pasted value |
| `RAILWAY_DOCKERFILE_PATH` | | ✓ | `apps/worker/Dockerfile`. Not a secret; tells Railway what to build |
| `APP_URL` | ✓ | ✓ | The live site address. The worker uses it for links in emails |
| `AUTH_SECRET` | ✓ | ✓ | Must be **identical** on both: the worker signs unsubscribe links and the web app verifies them |
| `ENCRYPTION_KEY` | ✓ | | Encrypts authenticator (TOTP) secrets. **Never change it once admins have enrolled**: they would be locked out |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | ✓ | | The "Pipeline" OAuth app (sign in with GitHub) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | ✓ 👤 | | Sign in with Google |
| `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` | ✓ | ✓ | Same app on both sides. The key is one line with `\n` for line breaks |
| `GITHUB_APP_SLUG`, `GITHUB_APP_CLIENT_ID`, `GITHUB_APP_CLIENT_SECRET`, `GITHUB_WEBHOOK_SECRET` | ✓ | | The webhook secret must equal the one in the GitHub App's settings |
| `EMAIL_PROVIDER`, `EMAIL_FROM`, `RESEND_API_KEY` | ✓ | ✓ | `EMAIL_PROVIDER=resend`. The web app sends sign-in links; the worker sends everything else |
| `RESEND_WEBHOOK_SECRET` | ✓ | | Bounce and complaint events, `POST /api/webhooks/email` |
| `STORAGE_PROVIDER`, `CLOUDINARY_URL` | ✓ | ✓ 👤 | `STORAGE_PROVIDER=cloudinary`. Confirm whether any worker job reads files before relying on the worker having it |
| `AI_PROVIDER`, `ANTHROPIC_API_KEY` | | ✓ | `AI_PROVIDER=anthropic`. Without them the agents return mock answers |
| `ADMIN_STEP_UP` | ✓ (optional) | | `off` skips the authenticator check for admins. Not for real use |

`.env.example` lists every variable the code reads, with comments.

**An empty value is not the same as an unset one.** `EMAIL_PROVIDER=` or `STORAGE_PROVIDER=` with nothing after the
`=` stops the app at startup. If you do not have a value yet, leave the variable out entirely.

### If the local copy and the maintainer are both gone

Nothing is unrecoverable. In order of preference:

1. Read the value from Vercel or Railway.
2. If that is not possible, replace it:

| Secret | How to replace it |
| --- | --- |
| Database passwords | In Neon's SQL Editor (which runs as the owner): `ALTER ROLE pipeline_app PASSWORD '<new>';` and the same for `pipeline_migrator`. Update `DATABASE_URL` on Vercel and Railway, redeploy both |
| `AUTH_SECRET` | `openssl rand -base64 32`. Set it on Vercel and Railway together. Pending sign-in links and old unsubscribe links stop working; signed-in users stay signed in. For a gap-free change see `secrets.md` |
| `ENCRYPTION_KEY` | Cannot be replaced without every admin re-enrolling their authenticator. Recover it from Vercel |
| OAuth client secret | GitHub → the OAuth app → **Generate a new client secret**; update Vercel; delete the old one |
| GitHub App private key | App settings → **Private keys → Generate**. Convert it (below), update Vercel and Railway, redeploy, then delete the old key |
| GitHub App client secret, webhook secret | Generate a new one in the App's settings; update Vercel in the same sitting |
| Resend, Cloudinary, Anthropic keys | Create a new key in the provider's dashboard, update the stores, redeploy, revoke the old key |

Converting a downloaded GitHub App key to the one-line form and copying it:

```bash
printf 'GITHUB_APP_PRIVATE_KEY="%s"\n' \
  "$(awk 'NF {printf "%s\\n", $0}' ~/Downloads/<slug>.<date>.private-key.pem)" | pbcopy
```

Delete the downloaded `.pem` afterwards.

Scheduled rotation and what to do after a leak: [`secrets.md`](secrets.md). Its table of stores still names AWS SSM
for the worker; read "Railway variables" wherever it says SSM.

## 4. Working on the code

Full local setup, with troubleshooting: [`../development/setup.md`](../development/setup.md). In short:

```bash
nvm use                      # Node 26 (.nvmrc); pnpm 12
pnpm install
docker compose up -d postgres redis s3 mailpit
cp .env.example .env         # then copy it to apps/web/.env.local and packages/db/.env
pnpm db:migrate && pnpm --filter @pipeline/agents mastra:migrate && pnpm db:seed
pnpm dev
```

Local development uses local stand-ins for everything (Postgres, Redis, mail, storage, a mock AI model) and needs no
real secrets. **Never point the root `.env` at the Neon database**: local testing would then write into production.

Rules that are enforced, not just suggested ([`../../CONTRIBUTING.md`](../../CONTRIBUTING.md),
[`../architecture/layers.md`](../architecture/layers.md)):

- Only `packages/db` imports Prisma. `packages/domain` has no framework code and no `process.env`. Routes call services.
- Schema changes need a Prisma migration and must be backward compatible with the version that is live (add first,
  deploy, remove later), because the web app, the worker and the migration are deployed separately.
- Before pushing: `pnpm lint && pnpm exec prettier --check . && pnpm typecheck && pnpm test`. Tests need Docker.

### From change to live

1. Branch from `main`, commit in small pieces (one concern each), push, open a pull request.
2. Wait for the checks. What each one means when it is red:

   | Check | Meaning |
   | --- | --- |
   | `check` | Lint, formatting, type errors or unit tests |
   | `smoke` | Browser tests. Includes a **page weight budget**: the landing page must stay under 320,000 bytes in total. A slightly larger image is enough to fail it |
   | `compose` | The self-hosted Docker setup no longer starts or passes its journeys |
   | `gitleaks`, `codeql` | A secret in the diff, or a code-scanning finding |
   | `dependency audit + SBOM` | A known vulnerability in a dependency. Reviewed exceptions, each with an expiry date, live in `osv-scanner.toml` |
   | `Vercel` | The preview build failed. Open the link for the build log |

3. Merge. Vercel deploys the web app and Railway deploys the worker, both automatically, within a few minutes.
4. If the change includes a migration, run it (section 6). Do this **before** merging when the new code needs the new
   columns.

## 5. Checking that production is healthy

- **Web:** open the live site and sign in.
- **Worker:** Railway → worker service → Deployments → **Deploy Logs** should be quiet, not restarting in a loop. The
  worker refuses to start unless both Postgres and Redis answer, so "online" means both connections work.
- **Jobs:** on the site, Admin → Jobs lists jobs whose last attempt failed, with the error, and offers Retry and
  Discard. Email jobs fail here when email is not configured.
- **End to end:** sign in, then look at the newest rows of `OutboxEvent` in Neon's Tables view. A filled `publishedAt`
  a second or two after `createdAt` means the worker picked the event up.

## 6. Routine tasks

### Run database migrations on production

Nothing does this automatically. (The older EC2 setup ran migrations on each worker deploy; Railway does not.)

```bash
# in a fresh terminal, from the repository root, on the commit you are deploying
export MIGRATE_DATABASE_URL="$(grep '^MIGRATE_DATABASE_URL=' .env.neon | cut -d= -f2-)"
pnpm db:migrate \
  && pnpm --filter @pipeline/agents exec tsx src/migrate.ts \
  && pnpm db:seed
# then close the terminal, so the production address does not stay set
```

The three steps apply the Prisma migrations, create or update the workflow tables in the `mastra` schema, and load
reference data (the 17 SDGs). All three are safe to run again. Without `.env.neon`, build the address from Neon's
**Connect** dialog with connection pooling **off**, using the `pipeline_migrator` role.

### Make someone an admin

They sign in on the site once, then:

```bash
export MIGRATE_DATABASE_URL="$(grep '^MIGRATE_DATABASE_URL=' .env.neon | cut -d= -f2-)"
pnpm db:seed:admin person@example.org --reason "Why they are an admin"
# --role MODERATOR for a moderator; --revoke to remove the role
```

Every grant and revoke is written to the audit log. This is a deliberate, human decision: do not script it.

### Add or change an environment variable

1. Decide which side needs it (table in section 3). Many are needed on both.
2. Set it in Vercel and/or Railway.
3. Redeploy: Vercel → Deployments → ⋯ → **Redeploy**; Railway → **Deploy** on the banner.
4. Add it to `.env.example` with a comment if it is new, and to the table in section 3.

### Roll back

- **Web:** Vercel → Deployments → pick the last good one → **Promote to Production**.
- **Worker:** Railway → Deployments → pick the last good one → **Redeploy**.
- **Database:** migrations are forward-only. An older web or worker version works against a newer schema as long as
  the backward-compatibility rule in section 4 was followed. For data loss, restore from Neon (branch → restore to a
  point in time) into a new branch and point the two addresses at it.

### Incidents

[`runbooks.md`](runbooks.md) covers a stuck worker, webhook failures, an AI outage or cost spike, database
saturation, replaying failed jobs and a leaked key. Where it says "on the host, `docker compose logs worker`", use
Railway's Deploy Logs; where it says SSM, use Railway variables.

## 7. Rebuilding the hosted setup from nothing

In this order. Each step is a few minutes.

### 7.1 Database (Neon)

1. Create a project and note the database name (`neondb` by default).
2. Generate two passwords: `openssl rand -hex 24`, twice. Hex needs no escaping inside an address.
3. In Neon's **SQL Editor**, run the following with the passwords filled in. Do not create these roles with the
   console's **Add role** button: roles made there get wide access, which defeats the point of a write-limited app role.

   ```sql
   CREATE ROLE pipeline_migrator LOGIN PASSWORD '<migrator password>';
   CREATE ROLE pipeline_app LOGIN PASSWORD '<app password>';
   GRANT pipeline_migrator TO CURRENT_USER;
   GRANT ALL ON DATABASE neondb TO pipeline_migrator;
   GRANT CONNECT ON DATABASE neondb TO pipeline_app;

   ALTER SCHEMA public OWNER TO pipeline_migrator;
   GRANT USAGE ON SCHEMA public TO pipeline_app;
   ALTER DEFAULT PRIVILEGES FOR ROLE pipeline_migrator IN SCHEMA public
     GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO pipeline_app;
   ALTER DEFAULT PRIVILEGES FOR ROLE pipeline_migrator IN SCHEMA public
     GRANT USAGE, SELECT ON SEQUENCES TO pipeline_app;

   CREATE SCHEMA mastra AUTHORIZATION pipeline_migrator;
   GRANT USAGE ON SCHEMA mastra TO pipeline_app;
   ALTER DEFAULT PRIVILEGES FOR ROLE pipeline_migrator IN SCHEMA mastra
     GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO pipeline_app;
   ```

   This is `docker/postgres/init.sql` adapted for Neon. `GRANT pipeline_migrator TO CURRENT_USER` is the Neon-specific
   line: the default user is not a superuser and needs it to hand the schema over. Run it on an **empty** database.
4. Build the two addresses from the **Connect** dialog by replacing the user and password:
   `MIGRATE_DATABASE_URL` = pooling **off**, user `pipeline_migrator`; `DATABASE_URL` = pooling **on**, user
   `pipeline_app`. Keep `?sslmode=require`.
5. Run the migration commands from section 6.
6. Check: as `pipeline_app`, `SELECT has_table_privilege('"AuditEvent"', 'UPDATE');` must return false. The audit log
   is append-only for the app.

Why two roles: [`database.md`](database.md).

### 7.2 Redis and worker (Railway)

1. New project → **Database → Add Redis**. Do **not** add public access.
2. **Create → GitHub Repo** → the repository. The first build fails until the variables are set; that is expected.
3. On the new service, **Variables → Raw Editor**. The minimum that boots:

   ```
   RAILWAY_DOCKERFILE_PATH=apps/worker/Dockerfile
   REDIS_URL=${{Redis.REDIS_URL}}
   DATABASE_URL=<the pooled pipeline_app address>
   ```

   Then add the rest of the worker column from section 3.
4. Put the worker and Redis in a US East region, next to the database.
5. Set a hard spending limit under Workspace settings → Usage. 👤 Current limit and plan: confirm.

The worker checks at startup that Redis is set to `noeviction` (BullMQ loses jobs otherwise) and stops if it is not.
Railway's Redis template uses that setting by default.

### 7.3 Web app (Vercel)

1. **Add New → Project**, import the repository, set **Root Directory** to `apps/web`. Leave the build settings on
   their Next.js defaults. Node 26.
2. Add the web column from section 3 and deploy.
3. Once the address is known, set `APP_URL` to it on Vercel **and** Railway and redeploy both.

### 7.4 Sign in with GitHub (OAuth app)

GitHub → Settings → Developer settings → OAuth Apps → New. Homepage: the site address. Callback:
`<site address>/api/auth/callback/github`. Put the client ID and a new client secret in `AUTH_GITHUB_ID` and
`AUTH_GITHUB_SECRET` on Vercel. An OAuth app has one callback address, so local development needs its own app.

### 7.5 GitHub App (repository access)

Follow [`github-app.md`](github-app.md) with the live site address as `<app-host>`. Create it under the organisation
(organisation Settings → Developer settings → GitHub Apps), which needs an owner or a GitHub App manager. A GitHub App
has one webhook address, so production and each developer have separate apps.

### 7.6 First admin

Section 6, "Make someone an admin".

## 8. Known gaps and traps

- **Migrations are manual.** Merging a pull request with a migration does not apply it. The fix is to run them in
  Railway's pre-deploy step, which needs `MIGRATE_DATABASE_URL` on Railway; not done yet.
- **The site address is temporary.** Moving to a real domain means changing `APP_URL` on both sides, the OAuth app's
  callback, the GitHub App's three addresses, and the provider webhooks, in one sitting.
- **Hosted secrets have one offline copy**, on one laptop (section 3).
- **`dependency audit + SBOM` has been red on `main`** since an advisory on `glob`, a development-only dependency
  (through testcontainers). It needs either an upgrade or a reviewed, dated exception in `osv-scanner.toml`. 👤
- **The page weight budget is tight.** The landing page sits within about 1.5 KB of its limit.
- **Railway's plan and credit.** 👤 Confirm the plan and who gets the bill; a worker that stops because the credit
  ran out looks like a stuck queue.
- **Anthropic credit** was running low in December 2026. When it runs out, agent jobs fail; see the AI runbook.

### Stale docs

These pages describe an earlier plan and are wrong about today's hosting. The code they describe still exists, so
they are kept, but do not follow them for production:

| Page | What no longer matches |
| --- | --- |
| [`deployment.md`](deployment.md) | The worker section (EC2, the `deploy-worker` workflow, `deploy/ec2/`, cosign, SSM). The worker runs on Railway. The Vercel and admin-host sections are correct |
| [`secrets.md`](secrets.md) | AWS SSM as the worker's secret store. Rotation steps are otherwise correct |
| [`database.md`](database.md) | Names Supabase as the host. It is Neon. Roles and commands are correct |
| `.env.example` comments | Mention Supabase and Upstash for hosted environments |
| [`runbooks.md`](runbooks.md) | "On the host" commands and "Deploy → `deploy-worker`" |

The workflows `worker-image.yml` and `deploy-worker.yml` belong to the EC2 path and are not part of today's deploys.

## 9. Keeping this page true

Update it in the same pull request as any change to hosting, providers, environment variables or the deploy
process, and change the "last checked" date at the top when you verify it against the dashboards.
