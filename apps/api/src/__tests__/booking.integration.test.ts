import "dotenv/config";

import net from "node:net";

import { afterAll, describe, expect, it } from "vitest";

import { inArray } from "drizzle-orm";

type DatabaseModule = typeof import("@repo/database");
type ServicesModule = typeof import("../services.js");

async function canReachDatabase(databaseUrl: string | undefined) {
  if (!databaseUrl) {
    return false;
  }

  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    return false;
  }
  const port = url.port ? Number(url.port) : 5432;

  return new Promise<boolean>((resolve) => {
    const socket = net.createConnection({ host: url.hostname, port });
    const done = (reachable: boolean) => {
      socket.destroy();
      resolve(reachable);
    };

    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
    socket.setTimeout(500, () => done(false));
  });
}

describe("booking flow and concurrency", () => {
  const createdEventIds: string[] = [];
  let database: DatabaseModule;
  let services: ServicesModule;
  let hasCheckedDatabase = false;
  let hasDatabase = false;

  async function setupDatabase(ctx: { skip: (note?: string) => never }) {
    if (!hasCheckedDatabase) {
      hasDatabase = await canReachDatabase(process.env.DATABASE_URL);
      hasCheckedDatabase = true;
    }

    if (!hasDatabase) {
      ctx.skip("DATABASE_URL is not reachable");
    }

    if (!database || !services) {
      [database, services] = await Promise.all([
        import("@repo/database"),
        import("../services.js"),
      ]);
    }
  }

  afterAll(async () => {
    if (!database) {
      return;
    }

    if (createdEventIds.length > 0) {
      await database.db
        .delete(database.events)
        .where(inArray(database.events.id, createdEventIds));
    }
    await database.queryClient.end();
  });

  it("creates a booking from calculated price to confirmation payload", async (ctx) => {
    await setupDatabase(ctx);
    const createdEvent = await services.createEvent({
      name: "Booking Flow Test Event",
      date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      venue: "Test Venue",
      description: "A test event for booking flow coverage.",
      totalTickets: 2,
      basePrice: 50,
      floorPrice: 40,
      ceilingPrice: 120,
    });
    createdEventIds.push(createdEvent.id);

    const eventId = createdEvent.id;
    const event = await services.getEvent(eventId);
    expect(event?.currentPrice).toBe(50);

    const booking = await services.createBooking({
      eventId,
      userEmail: "buyer@example.com",
      quantity: 1,
    });
    const bookings = await services.listBookings(eventId, "buyer@example.com");

    expect(booking.pricePaid).toBe(50);
    expect(booking.quantity).toBe(1);
    expect(bookings).toHaveLength(1);
    expect(bookings[0]?.eventName).toBe("Booking Flow Test Event");
  });

  it("prevents overbooking of the last ticket", async (ctx) => {
    await setupDatabase(ctx);
    const event = await services.createEvent({
      name: "Last Ticket Race",
      date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      venue: "Race Test Hall",
      description: "A test event with one available ticket.",
      totalTickets: 1,
      basePrice: 75,
      floorPrice: 50,
      ceilingPrice: 150,
    });

    const payload = {
      eventId: event.id,
      quantity: 1,
    };
    createdEventIds.push(event.id);

    const results = await Promise.allSettled([
      services.createBooking({ ...payload, userEmail: "one@example.com" }),
      services.createBooking({ ...payload, userEmail: "two@example.com" }),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    const remainingEvent = await services.getEvent(event.id);

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(remainingEvent?.ticketsRemaining).toBe(0);
    expect(remainingEvent?.bookedTickets).toBe(1);
  });
});
