export type EventSummary = {
  id: string;
  name: string;
  date: string;
  venue: string;
  description: string;
  totalTickets: number;
  bookedTickets: number;
  ticketsRemaining: number;
  basePrice: number;
  currentPrice: number;
  floorPrice: number;
  ceilingPrice: number;
  pricingBreakdown: PricingBreakdown;
};

export type PricingBreakdown = {
  basePrice: number;
  currentPrice: number;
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

export type Booking = {
  id: string;
  eventId: string;
  userEmail: string;
  quantity: number;
  unitPricePaid: number;
  pricePaid: number;
  bookedAt: string;
  eventName: string;
  eventDate: string;
  venue: string;
  currentPrice: number;
};

export type CreateEventInput = {
  name: string;
  date: string;
  venue: string;
  description: string;
  totalTickets: number;
  basePrice: number;
  floorPrice: number;
  ceilingPrice: number;
};

const apiBaseUrl = process.env.API_BASE_URL ?? "http://localhost:3001";

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(body.error ?? "Request failed");
  }

  return response.json() as Promise<T>;
}

export function getEvents() {
  return apiFetch<EventSummary[]>("/events");
}

export function getEvent(id: string) {
  return apiFetch<EventSummary>(`/events/${id}`);
}

export function createEvent(input: CreateEventInput) {
  return apiFetch<EventSummary>("/events", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ADMIN_API_KEY ?? "dev-admin-key",
    },
    body: JSON.stringify(input),
  });
}

export function createBooking(input: {
  eventId: string;
  userEmail: string;
  quantity: number;
}) {
  return apiFetch<{
    id: string;
    eventId: string;
    userEmail: string;
    quantity: number;
    pricePaid: number;
    unitPricePaid: number;
    bookedAt: string;
  }>("/bookings", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getBookings(params: { eventId?: string; userEmail?: string }) {
  const search = new URLSearchParams();
  if (params.eventId) search.set("eventId", params.eventId);
  if (params.userEmail) search.set("userEmail", params.userEmail);

  return apiFetch<Booking[]>(`/bookings?${search.toString()}`);
}

export const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
