import { and, count, desc, eq, gte, sql, sum } from "drizzle-orm";

import {
  bookings,
  db,
  defaultPricingRules,
  events,
  type Event,
  type NewEvent,
} from "@repo/database";

import { calculateTicketPrice } from "./pricing";
import {
  cacheDelete,
  cacheDeletePattern,
  cacheGet,
  cacheKeys,
  cacheSet,
} from "./cache";

export const centsToAmount = (cents: number) => Number((cents / 100).toFixed(2));
export const amountToCents = (amount: number) => Math.round(amount * 100);

const oneHourAgo = () => new Date(Date.now() - 60 * 60 * 1000);

export async function recentBookingCount(eventId: string) {
  const [result] = await db
    .select({ value: count() })
    .from(bookings)
    .where(and(eq(bookings.eventId, eventId), gte(bookings.bookedAt, oneHourAgo())));

  return result?.value ?? 0;
}

export async function eventWithPricing(event: Event) {
  const recentBookingsCount = await recentBookingCount(event.id);
  const pricing = calculateTicketPrice({ ...event, recentBookingsCount });

  return {
    ...serializeEvent(event),
    currentPrice: pricing.currentPrice,
    currentPriceCents: pricing.currentPriceCents,
    ticketsRemaining: event.totalTickets - event.bookedTickets,
    pricingBreakdown: pricing,
  };
}

export function serializeEvent(event: Event) {
  return {
    id: event.id,
    name: event.name,
    date: event.date.toISOString(),
    venue: event.venue,
    description: event.description,
    totalTickets: event.totalTickets,
    bookedTickets: event.bookedTickets,
    basePrice: centsToAmount(event.basePriceCents),
    basePriceCents: event.basePriceCents,
    floorPrice: centsToAmount(event.floorPriceCents),
    floorPriceCents: event.floorPriceCents,
    ceilingPrice: centsToAmount(event.ceilingPriceCents),
    ceilingPriceCents: event.ceilingPriceCents,
    pricingRules: event.pricingRules,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export async function listEvents() {
  const cached = await cacheGet<Awaited<ReturnType<typeof eventWithPricing>>[]>(
    cacheKeys.eventsList,
  );
  if (cached) {
    return cached;
  }

  const rows = await db.select().from(events).orderBy(events.date);
  const result = await Promise.all(rows.map(eventWithPricing));
  await cacheSet(cacheKeys.eventsList, result, 20);
  return result;
}

export async function getEvent(id: string) {
  const cached = await cacheGet<Awaited<ReturnType<typeof eventWithPricing>>>(
    cacheKeys.event(id),
  );
  if (cached) {
    return cached;
  }

  const [event] = await db.select().from(events).where(eq(events.id, id));
  const result = event ? await eventWithPricing(event) : null;
  if (result) {
    await cacheSet(cacheKeys.event(id), result, 20);
  }
  return result;
}

export async function createEvent(input: {
  name: string;
  date: string;
  venue: string;
  description: string;
  totalTickets: number;
  basePrice: number;
  floorPrice: number;
  ceilingPrice: number;
  pricingRules?: NewEvent["pricingRules"] | unknown;
}) {
  const basePriceCents = amountToCents(input.basePrice);
  const [event] = await db
    .insert(events)
    .values({
      name: input.name,
      date: new Date(input.date),
      venue: input.venue,
      description: input.description,
      totalTickets: input.totalTickets,
      bookedTickets: 0,
      basePriceCents,
      currentPriceCents: basePriceCents,
      floorPriceCents: amountToCents(input.floorPrice),
      ceilingPriceCents: amountToCents(input.ceilingPrice),
      pricingRules: (input.pricingRules as NewEvent["pricingRules"]) ?? defaultPricingRules,
    })
    .returning();

  if (!event) {
    throw new Error("Failed to create event");
  }

  await invalidateEventCaches(event.id);
  return eventWithPricing(event);
}

export async function createBooking(input: {
  eventId: string;
  userEmail: string;
  quantity: number;
}) {
  const result = await db.transaction(async (tx) => {
    const [event] = await tx
      .select()
      .from(events)
      .where(eq(events.id, input.eventId))
      .for("update");

    if (!event) {
      const error = new Error("Event not found");
      error.name = "NotFoundError";
      throw error;
    }

    const remaining = event.totalTickets - event.bookedTickets;
    if (remaining < input.quantity) {
      const error = new Error(`Only ${remaining} ticket(s) remaining`);
      error.name = "SoldOutError";
      throw error;
    }

    const [recent] = await tx
      .select({ value: count() })
      .from(bookings)
      .where(
        and(eq(bookings.eventId, input.eventId), gte(bookings.bookedAt, oneHourAgo())),
      );

    const pricing = calculateTicketPrice({
      ...event,
      recentBookingsCount: recent?.value ?? 0,
    });
    const pricePaidCents = pricing.currentPriceCents * input.quantity;

    const [booking] = await tx
      .insert(bookings)
      .values({
        eventId: input.eventId,
        userEmail: input.userEmail.toLowerCase(),
        quantity: input.quantity,
        unitPricePaidCents: pricing.currentPriceCents,
        pricePaidCents,
      })
      .returning();

    await tx
      .update(events)
      .set({
        bookedTickets: sql`${events.bookedTickets} + ${input.quantity}`,
        currentPriceCents: calculateTicketPrice({
          ...event,
          bookedTickets: event.bookedTickets + input.quantity,
          recentBookingsCount: (recent?.value ?? 0) + 1,
        }).currentPriceCents,
        updatedAt: new Date(),
      })
      .where(eq(events.id, input.eventId));

    if (!booking) {
      throw new Error("Failed to create booking");
    }

    return {
      id: booking.id,
      eventId: booking.eventId,
      userEmail: booking.userEmail,
      quantity: booking.quantity,
      unitPricePaid: centsToAmount(booking.unitPricePaidCents),
      pricePaid: centsToAmount(booking.pricePaidCents),
      pricePaidCents: booking.pricePaidCents,
      bookedAt: booking.bookedAt.toISOString(),
      pricingBreakdown: pricing,
    };
  });

  await invalidateEventCaches(input.eventId);
  return result;
}

export async function listBookings(eventId?: string, userEmail?: string) {
  const where =
    eventId && userEmail
      ? and(eq(bookings.eventId, eventId), eq(bookings.userEmail, userEmail))
      : eventId
        ? eq(bookings.eventId, eventId)
        : userEmail
          ? eq(bookings.userEmail, userEmail)
          : undefined;

  const rows = await db
    .select({
      id: bookings.id,
      eventId: bookings.eventId,
      userEmail: bookings.userEmail,
      quantity: bookings.quantity,
      unitPricePaidCents: bookings.unitPricePaidCents,
      pricePaidCents: bookings.pricePaidCents,
      bookedAt: bookings.bookedAt,
      eventName: events.name,
      eventDate: events.date,
      venue: events.venue,
      currentPriceCents: events.currentPriceCents,
    })
    .from(bookings)
    .innerJoin(events, eq(bookings.eventId, events.id))
    .where(where)
    .orderBy(desc(bookings.bookedAt));

  return rows.map((row) => ({
    ...row,
    unitPricePaid: centsToAmount(row.unitPricePaidCents),
    pricePaid: centsToAmount(row.pricePaidCents),
    currentPrice: centsToAmount(row.currentPriceCents),
    bookedAt: row.bookedAt.toISOString(),
    eventDate: row.eventDate.toISOString(),
  }));
}

export async function eventAnalytics(id: string) {
  const cached = await cacheGet<{
    eventId: string;
    totalSold: number;
    revenue: number;
    averagePrice: number;
    remaining: number;
    bookingCount: number;
  }>(cacheKeys.eventAnalytics(id));
  if (cached) {
    return cached;
  }

  const [event] = await db.select().from(events).where(eq(events.id, id));
  if (!event) {
    return null;
  }

  const [aggregate] = await db
    .select({
      totalSold: sum(bookings.quantity),
      revenue: sum(bookings.pricePaidCents),
      bookingCount: count(bookings.id),
    })
    .from(bookings)
    .where(eq(bookings.eventId, id));

  const revenueCents = Number(aggregate?.revenue ?? 0);
  const sold = Number(aggregate?.totalSold ?? 0);

  const result = {
    eventId: id,
    totalSold: sold,
    revenue: centsToAmount(revenueCents),
    averagePrice: sold === 0 ? 0 : centsToAmount(Math.round(revenueCents / sold)),
    remaining: event.totalTickets - event.bookedTickets,
    bookingCount: aggregate?.bookingCount ?? 0,
  };

  await cacheSet(cacheKeys.eventAnalytics(id), result, 30);
  return result;
}

export async function summaryAnalytics() {
  const cached = await cacheGet<{
    eventCount: number;
    bookingCount: number;
    totalSold: number;
    totalCapacity: number;
    remaining: number;
    revenue: number;
  }>(cacheKeys.summaryAnalytics);
  if (cached) {
    return cached;
  }

  const [eventStats] = await db
    .select({
      eventCount: count(events.id),
      capacity: sum(events.totalTickets),
      booked: sum(events.bookedTickets),
    })
    .from(events);

  const [bookingStats] = await db
    .select({
      bookingCount: count(bookings.id),
      revenue: sum(bookings.pricePaidCents),
    })
    .from(bookings);

  const capacity = Number(eventStats?.capacity ?? 0);
  const booked = Number(eventStats?.booked ?? 0);

  const result = {
    eventCount: eventStats?.eventCount ?? 0,
    bookingCount: bookingStats?.bookingCount ?? 0,
    totalSold: booked,
    totalCapacity: capacity,
    remaining: capacity - booked,
    revenue: centsToAmount(Number(bookingStats?.revenue ?? 0)),
  };

  await cacheSet(cacheKeys.summaryAnalytics, result, 30);
  return result;
}

export async function invalidateEventCaches(eventId?: string) {
  await cacheDelete(cacheKeys.eventsList, cacheKeys.summaryAnalytics);

  if (eventId) {
    await cacheDelete(cacheKeys.event(eventId), cacheKeys.eventAnalytics(eventId));
    return;
  }

  await cacheDeletePattern("events:*");
  await cacheDeletePattern("analytics:events:*");
}
