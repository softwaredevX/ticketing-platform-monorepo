import {
  defaultPricingRules,
  type PricingRules,
  type Event,
} from "@repo/database/src/schema";

export type PricingWeights = {
  time: number;
  demand: number;
  inventory: number;
};

export type PricingInput = Pick<
  Event,
  | "basePriceCents"
  | "floorPriceCents"
  | "ceilingPriceCents"
  | "date"
  | "totalTickets"
  | "bookedTickets"
> & {
  pricingRules?: PricingRules;
  recentBookingsCount: number;
  now?: Date;
  weights?: PricingWeights;
};

export type PricingBreakdown = {
  basePrice: number;
  currentPrice: number;
  currentPriceCents: number;
  floorPrice: number;
  ceilingPrice: number;
  adjustments: {
    time: number;
    demand: number;
    inventory: number;
  };
  weightedAdjustments: {
    time: number;
    demand: number;
    inventory: number;
  };
  totalAdjustment: number;
};

const centsToAmount = (cents: number) => Number((cents / 100).toFixed(2));

export function getPricingWeights(env = process.env): PricingWeights {
  return {
    time: Number(env.TIME_RULE_WEIGHT ?? 1),
    demand: Number(env.DEMAND_RULE_WEIGHT ?? 1),
    inventory: Number(env.INVENTORY_RULE_WEIGHT ?? 1),
  };
}

export function calculateTicketPrice(input: PricingInput): PricingBreakdown {
  const now = input.now ?? new Date();
  const weights = input.weights ?? getPricingWeights();
  const rules = input.pricingRules ?? defaultPricingRules;
  const msUntilEvent = input.date.getTime() - now.getTime();
  const daysUntilEvent = msUntilEvent / (24 * 60 * 60 * 1000);
  const remainingTickets = input.totalTickets - input.bookedTickets;
  const remainingRatio =
    input.totalTickets === 0 ? 0 : remainingTickets / input.totalTickets;

  const timeAdjustment =
    daysUntilEvent <= 1
      ? rules.time.tomorrowAdjustment
      : daysUntilEvent <= 7
        ? rules.time.within7DaysAdjustment
        : 0;

  const demandAdjustment =
    input.recentBookingsCount > rules.demand.bookingsLastHourThreshold
      ? rules.demand.highVelocityAdjustment
      : 0;

  const inventoryAdjustment =
    remainingRatio < rules.inventory.lowInventoryThreshold
      ? rules.inventory.lowInventoryAdjustment
      : 0;

  const weightedAdjustments = {
    time: timeAdjustment * weights.time,
    demand: demandAdjustment * weights.demand,
    inventory: inventoryAdjustment * weights.inventory,
  };

  const totalAdjustment =
    weightedAdjustments.time +
    weightedAdjustments.demand +
    weightedAdjustments.inventory;

  const rawPrice = Math.round(input.basePriceCents * (1 + totalAdjustment));
  const currentPriceCents = Math.min(
    input.ceilingPriceCents,
    Math.max(input.floorPriceCents, rawPrice),
  );

  return {
    basePrice: centsToAmount(input.basePriceCents),
    currentPrice: centsToAmount(currentPriceCents),
    currentPriceCents,
    floorPrice: centsToAmount(input.floorPriceCents),
    ceilingPrice: centsToAmount(input.ceilingPriceCents),
    adjustments: {
      time: timeAdjustment,
      demand: demandAdjustment,
      inventory: inventoryAdjustment,
    },
    weightedAdjustments,
    totalAdjustment,
  };
}
