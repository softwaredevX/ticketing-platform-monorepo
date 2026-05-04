# Dynamic Event Ticketing Platform

A full-stack event ticketing platform with dynamic pricing, built with Turborepo, Next.js 15, Express, PostgreSQL, Drizzle ORM, and strict TypeScript.

## Prerequisites

- Node.js 18+
- pnpm 9 via Corepack
- Docker, or local PostgreSQL/Redis services. The included Docker Compose file exposes PostgreSQL on host port `55432` and Redis on host port `56379` to avoid common local conflicts.

## Installation

1. `corepack enable`
2. `pnpm install`
3. `cp .env.example apps/api/.env && cp .env.example apps/web/.env.local && cp .env.example packages/database/.env`
4. `docker compose up -d`
5. `pnpm db:push && pnpm db:seed`

> If you prefer to use local PostgreSQL/Redis services instead of Docker Compose, set `DATABASE_URL` and `REDIS_URL` manually and skip step 4.

## How to run the application

```bash
pnpm dev
```

Open the web app at `http://localhost:3000`. The API runs at `http://localhost:3001`.

The public frontend is a guest checkout flow: users book with an email address,
and `/my-bookings` looks up bookings for that same guest email. The header has a
small guest profile helper that stores a demo name/email locally and links to the
matching bookings page. A lightweight admin event creation page is available at
`/admin/events/new` and uses the same authenticated `POST /events` API.

## How to run tests

```bash
pnpm --filter api test    # run API unit/integration tests
pnpm --filter api test:coverage  # run API coverage report
```

## Environment Variables

- `DATABASE_URL`: PostgreSQL connection string.
- `PORT`: API port, defaults to `3001`.
- `ADMIN_API_KEY`: required as `x-api-key` for `POST /events`; defaults to `dev-admin-key`.
- `CORS_ORIGIN`: frontend origin for API CORS.
- `API_BASE_URL`: API URL used by the Next.js app.
- `REDIS_URL`: Redis connection string for API response caching.
- `CACHE_ENABLED`: Set to `false` to disable Redis caching.
- `TIME_RULE_WEIGHT`, `DEMAND_RULE_WEIGHT`, `INVENTORY_RULE_WEIGHT`: multipliers for the pricing rules.

## Useful Commands

```bash
pnpm build                # build all apps/packages
pnpm check-types          # TypeScript checks
pnpm db:push              # apply Drizzle schema to PostgreSQL
pnpm db:seed              # seed sample events
```

## API

- `GET /events`
- `GET /events/:id`
- `POST /events` with `x-api-key: dev-admin-key` by default.
- `POST /bookings`
- `GET /bookings?eventId=:id&userEmail=:email`
- `GET /analytics/events/:id`
- `GET /analytics/summary`
- `POST /seed`

## Testing Notes

Pricing tests are pure unit tests and always run. Booking integration and concurrency tests are included in `apps/api/src/__tests__/booking.integration.test.ts`; they run automatically when `DATABASE_URL` is available and are skipped otherwise so local CI without PostgreSQL can still verify the deterministic pricing engine.
