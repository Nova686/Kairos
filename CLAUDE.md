# CLAUDE.md

Kairos (kairos.novawa.fr): stock management and price tracking for collectible
resale. Part of the Novawa ecosystem; signs in through the Novawa portal
(OpenID Connect) as well as with local email accounts. Personal project: no
employer references, nothing paid.

## Stack

- Nuxt 4, Vue 3, Vuetify, TypeScript, Node 22.
- `nuxt-auth-utils` sessions, local passwords hashed with `@adonisjs/hash`
  (scrypt); Novawa SSO with `openid-client`.
- drizzle-orm on Postgres in production, PGlite (`pglite://.data/kairos`) by
  default in local dev. Migrations in `server/database/migrations`.
- Server code by domain under `server/domain/`, shared logic in `shared/`,
  price and identification sources in `src/`.

## Commands

```bash
npm ci
npm run dev                  # http://localhost:3000
npm run lint
npm run typecheck
npm test                     # unit then e2e (vitest projects)
npm run test:slow            # slow suite, run on demand
npm run create-admin         # first administrator account
```

CI runs typecheck and `npm test` on every pull request.

## Novawa sign-in

Enabled only when `NUXT_NOVAWA_ISSUER`, `NUXT_NOVAWA_CLIENT_ID` and
`NUXT_NOVAWA_CLIENT_SECRET` are all set. Accounts are linked through the
`novawa_identities` table by `sub`, never by email. Code lives in
`server/routes/auth/novawa/`, `server/api/auth/novawa/` and
`shared/accounts/novawa-sign-in.ts`.

## Deploy

Self-hosted on the shared OVH VPS: see
`docs/hebergement/installer-kairos-sur-un-vps-ovh.md`. `deploy/compose.yml`
(project `kairos`) owns the Caddy container that terminates TLS for every
Novawa domain and the `kairos_default` network the other apps join.
`deploy/deploy.sh` deploys `origin/main` and rolls back if unhealthy.
Migrations stay additive. Secrets live only in `deploy/.env` on the VPS.

## Git

- Branch from `main` (`feature/…`, `fix/…`, `docs/…`), open a PR to `main`;
  never push to `main`.
- Commit message: one English sentence. Commit with the noreply identity.
