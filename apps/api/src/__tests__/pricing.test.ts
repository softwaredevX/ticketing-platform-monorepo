import { describe, expect, it } from "vitest";

import { calculateTicketPrice, getPricingWeights } from "../pricing";

const baseInput = {
  basePriceCents: 10_000,
  floorPriceCents: 8_000,
  ceilingPriceCents: 20_000,
  date: new Date("2026-06-01T10:00:00.000Z"),
  totalTickets: 100,
  bookedTickets: 20,
  recentBookingsCount: 0,
  now: new Date("2026-05-01T10:00:00.000Z"),
  weights: { time: 1, demand: 1, inventory: 1 },
};

describe("calculateTicketPrice", () => {
  it("keeps base price for low demand, high inventory, distant events", () => {
    const result = calculateTicketPrice(baseInput);

    expect(result.currentPrice).toBe(100);
    expect(result.totalAdjustment).toBe(0);
  });

  it("applies the time rule within seven days", () => {
    const result = calculateTicketPrice({
      ...baseInput,
      date: new Date("2026-05-06T10:00:00.000Z"),
    });

    expect(result.adjustments.time).toBe(0.2);
    expect(result.currentPrice).toBe(120);
  });

  it("applies the stronger tomorrow time rule", () => {
    const result = calculateTicketPrice({
      ...baseInput,
      date: new Date("2026-05-02T09:00:00.000Z"),
    });

    expect(result.adjustments.time).toBe(0.5);
    expect(result.currentPrice).toBe(150);
  });

  it("applies the demand rule when velocity is above the threshold", () => {
    const result = calculateTicketPrice({
      ...baseInput,
      recentBookingsCount: 11,
    });

    expect(result.adjustments.demand).toBe(0.15);
    expect(result.currentPrice).toBe(115);
  });

  it("applies the inventory rule when fewer than 20 percent remain", () => {
    const result = calculateTicketPrice({
      ...baseInput,
      bookedTickets: 81,
    });

    expect(result.adjustments.inventory).toBe(0.25);
    expect(result.currentPrice).toBe(125);
  });

  it("combines weighted adjustments deterministically", () => {
    const result = calculateTicketPrice({
      ...baseInput,
      date: new Date("2026-05-06T10:00:00.000Z"),
      bookedTickets: 81,
      recentBookingsCount: 12,
      weights: { time: 0.5, demand: 2, inventory: 1 },
    });

    expect(result.weightedAdjustments).toEqual({
      time: 0.1,
      demand: 0.3,
      inventory: 0.25,
    });
    expect(result.currentPrice).toBe(165);
  });

  it("reads pricing weights from environment-like configuration", () => {
    expect(
      getPricingWeights({
        TIME_RULE_WEIGHT: "0.25",
        DEMAND_RULE_WEIGHT: "2",
        INVENTORY_RULE_WEIGHT: "1.5",
      }),
    ).toEqual({ time: 0.25, demand: 2, inventory: 1.5 });
  });

  it("uses default rules and weights when optional inputs are omitted", () => {
    const result = calculateTicketPrice({
      basePriceCents: 10_000,
      floorPriceCents: 8_000,
      ceilingPriceCents: 20_000,
      date: new Date("2026-05-02T09:00:00.000Z"),
      totalTickets: 100,
      bookedTickets: 90,
      recentBookingsCount: 12,
      now: new Date("2026-05-01T10:00:00.000Z"),
    });

    expect(result.currentPrice).toBe(190);
  });

  it("respects price floor and ceiling", () => {
    const ceiling = calculateTicketPrice({
      ...baseInput,
      ceilingPriceCents: 12_000,
      date: new Date("2026-05-02T09:00:00.000Z"),
    });
    const floor = calculateTicketPrice({
      ...baseInput,
      basePriceCents: 5_000,
      floorPriceCents: 8_000,
    });

    expect(ceiling.currentPrice).toBe(120);
    expect(floor.currentPrice).toBe(80);
  });
});
