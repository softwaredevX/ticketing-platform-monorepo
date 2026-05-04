"use client";

import { useEffect, useState } from "react";

import { formatMoney, type EventSummary } from "../lib/api";

type Props = {
  event: EventSummary;
};

const percent = (value: number) => `${Math.round(value * 100)}%`;

export function PricePanel({ event: initialEvent }: Props) {
  const [event, setEvent] = useState(initialEvent);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/events/${initialEvent.id}`, {
          cache: "no-store",
        });
        if (response.ok) {
          setEvent(await response.json());
        }
      } finally {
        setIsLoading(false);
      }
    }, 30_000);

    return () => window.clearInterval(interval);
  }, [initialEvent.id]);

  const breakdown = event.pricingBreakdown;

  return (
    <section className={`panel pricePanel ${isLoading ? 'loading' : ''}`}>
      <div className="split">
        <div>
          <p className="eyebrow">Current price</p>
          <p className="price">{formatMoney(event.currentPrice)}</p>
          <p className="priceNote">
            Price updates automatically based on demand and availability.
          </p>
        </div>
        <div className="metric">
          <span>{event.ticketsRemaining}</span>
          <small>tickets left</small>
        </div>
      </div>

      <div className="breakdown">
        <div>
          <span>Base</span>
          <strong>{formatMoney(breakdown.basePrice)}</strong>
        </div>
        <div>
          <span>Time</span>
          <strong>{percent(breakdown.weightedAdjustments.time)}</strong>
        </div>
        <div>
          <span>Demand</span>
          <strong>{percent(breakdown.weightedAdjustments.demand)}</strong>
        </div>
        <div>
          <span>Inventory</span>
          <strong>{percent(breakdown.weightedAdjustments.inventory)}</strong>
        </div>
      </div>
    </section>
  );
}
