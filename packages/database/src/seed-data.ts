import { db } from "./index";
import { defaultPricingRules, events } from "./schema";

const toCents = (amount: number) => Math.round(amount * 100);
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export async function seedDatabase() {
  await db.delete(events);

  await db.insert(events).values([
    {
      name: "Future Frontend Summit",
      date: daysFromNow(32),
      venue: "Bangalore International Centre",
      description:
        "A full-day conference for product engineers building modern web experiences.",
      totalTickets: 240,
      bookedTickets: 38,
      basePriceCents: toCents(149),
      currentPriceCents: toCents(149),
      floorPriceCents: toCents(99),
      ceilingPriceCents: toCents(349),
      pricingRules: defaultPricingRules,
    },
    {
      name: "Cloud Native Evening",
      date: daysFromNow(6),
      venue: "Hyderabad Tech Park Auditorium",
      description:
        "Talks and live demos on resilient infrastructure, observability, and platform teams.",
      totalTickets: 120,
      bookedTickets: 82,
      basePriceCents: toCents(79),
      currentPriceCents: toCents(95),
      floorPriceCents: toCents(59),
      ceilingPriceCents: toCents(199),
      pricingRules: defaultPricingRules,
    },
    {
      name: "Design Systems Workshop",
      date: daysFromNow(1),
      venue: "Mumbai Creative Lab",
      description:
        "A hands-on workshop covering component governance, tokens, accessibility, and rollout.",
      totalTickets: 40,
      bookedTickets: 34,
      basePriceCents: toCents(129),
      currentPriceCents: toCents(194),
      floorPriceCents: toCents(99),
      ceilingPriceCents: toCents(299),
      pricingRules: defaultPricingRules,
    },
  ]);
}
