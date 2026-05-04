# Design

The platform is organized as a monorepo with three clear responsibilities: `packages/database` owns the shared Drizzle schema, PostgreSQL client, and seed data; `apps/api` owns pricing, booking, analytics, Redis caching, and the REST surface; `apps/web` owns the Next.js App Router frontend experience. This split enables the API and database layers to be reused cleanly while keeping the web app lightweight and focused on rendering, form handling, and booking flows.

The pricing algorithm is implemented in `apps/api/src/pricing.ts` as a deterministic, rule-based engine. It uses integer cents everywhere and converts to decimal amounts only for client-facing payloads. The engine computes three rule adjustments based on event timing, recent demand velocity, and remaining inventory. Those rules are:

- time: within 7 days or tomorrow premium,
- demand: high bookings in the last hour,
- inventory: low remaining ticket ratio.

Each rule is calculated independently, then multiplied by environment-driven weights from `TIME_RULE_WEIGHT`, `DEMAND_RULE_WEIGHT`, and `INVENTORY_RULE_WEIGHT`. The final price is derived with `basePrice * (1 + sum(weightedAdjustments))`, rounded to cents, and clamped between event-specific floor and ceiling values. It also returns a full pricing breakdown so the UI can show why a ticket price changed.

Concurrency is solved at the database level in `createBooking()` within `apps/api/src/services.ts`. The booking flow begins a PostgreSQL transaction, selects the event row with `FOR UPDATE`, validates availability, computes the purchase price against the locked snapshot, inserts the booking, and updates `bookedTickets`. This row-level lock serializes competing requests for the same event. In a race for the last ticket, the first transaction commits successfully and the second observes zero remaining inventory, raising a controlled sold-out error. The repository includes an integration test that uses `Promise.allSettled()` against a one-ticket event to verify exactly one booking succeeds and one fails.

The monorepo architecture was chosen to keep database schema, API logic, and web UI versioned together while still allowing package boundaries. `packages/database` exports typed schema, utility conversions, and seed data. `apps/api` consumes that package and exposes both business rules and cache invariants. `apps/web` consumes the API through lightweight client-side fetches and server actions, keeping UI logic separate from backend concerns.

Key trade-offs include choosing Express and a compact service layer over a richer framework, which kept the assignment small and transparent but reduces built-in features like schema validation scaffolding. Another trade-off is the use of Drizzle `db.push()` for local setup instead of a full migration history; it’s convenient for demos but not ideal for long-lived production schema evolution. Redis caching is intentionally conservative: short TTLs and cache invalidation on writes prioritize correctness over aggressive performance optimization.

With more time, I would improve the system by adding authenticated admin sessions, idempotency keys for repeat booking attempts, a formal migration pipeline, more granular cache invalidation or event-based pub/sub, and richer admin tooling for tuning pricing rules and monitoring cache/hit rates. I would also add stronger validation around external inputs and more complete end-to-end tests covering the full web-to-API booking lifecycle.