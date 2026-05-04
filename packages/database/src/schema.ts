import {
  integer,
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
  text,
} from "drizzle-orm/pg-core";

export type PricingRules = {
  time: {
    within7DaysAdjustment: number;
    tomorrowAdjustment: number;
  };
  demand: {
    bookingsLastHourThreshold: number;
    highVelocityAdjustment: number;
  };
  inventory: {
    lowInventoryThreshold: number;
    lowInventoryAdjustment: number;
  };
};

export const defaultPricingRules: PricingRules = {
  time: {
    within7DaysAdjustment: 0.2,
    tomorrowAdjustment: 0.5,
  },
  demand: {
    bookingsLastHourThreshold: 10,
    highVelocityAdjustment: 0.15,
  },
  inventory: {
    lowInventoryThreshold: 0.2,
    lowInventoryAdjustment: 0.25,
  },
};

export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  date: timestamp("date", { withTimezone: true }).notNull(),
  venue: varchar("venue", { length: 220 }).notNull(),
  description: text("description").notNull(),
  totalTickets: integer("total_tickets").notNull(),
  bookedTickets: integer("booked_tickets").notNull().default(0),
  basePriceCents: integer("base_price_cents").notNull(),
  currentPriceCents: integer("current_price_cents").notNull(),
  floorPriceCents: integer("floor_price_cents").notNull(),
  ceilingPriceCents: integer("ceiling_price_cents").notNull(),
  pricingRules: jsonb("pricing_rules")
    .$type<PricingRules>()
    .notNull()
    .default(defaultPricingRules),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id")
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  userEmail: varchar("user_email", { length: 254 }).notNull(),
  quantity: integer("quantity").notNull(),
  unitPricePaidCents: integer("unit_price_paid_cents").notNull(),
  pricePaidCents: integer("price_paid_cents").notNull(),
  bookedAt: timestamp("booked_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;
