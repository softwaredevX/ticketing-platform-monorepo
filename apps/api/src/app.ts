import cors from "cors";
import express, { type ErrorRequestHandler, type Express } from "express";
import { z } from "zod";

import {
  createBooking,
  createEvent,
  eventAnalytics,
  getEvent,
  listBookings,
  listEvents,
  summaryAnalytics,
  invalidateEventCaches,
} from "./services";

const createEventSchema = z.object({
  name: z.string().min(2),
  date: z.string().datetime(),
  venue: z.string().min(2),
  description: z.string().min(2),
  totalTickets: z.number().int().positive(),
  basePrice: z.number().positive(),
  floorPrice: z.number().positive(),
  ceilingPrice: z.number().positive(),
  pricingRules: z.unknown().optional(),
});

const bookingSchema = z.object({
  eventId: z.string().uuid(),
  userEmail: z.string().email(),
  quantity: z.number().int().positive().max(10),
});

export function createApp(): Express {
  const app = express();

  app.use(cors({ origin: process.env.CORS_ORIGIN ?? true }));
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ ok: true });
  });

  app.get("/events", async (_request, response, next) => {
    try {
      response.json(await listEvents());
    } catch (error) {
      next(error);
    }
  });

  app.get("/events/:id", async (request, response, next) => {
    try {
      const event = await getEvent(request.params.id);
      if (!event) {
        response.status(404).json({ error: "Event not found" });
        return;
      }
      response.json(event);
    } catch (error) {
      next(error);
    }
  });

  app.post("/events", async (request, response, next) => {
    try {
      if (request.header("x-api-key") !== (process.env.ADMIN_API_KEY ?? "dev-admin-key")) {
        response.status(401).json({ error: "Invalid admin API key" });
        return;
      }

      const body = createEventSchema.parse(request.body);
      response.status(201).json(await createEvent(body));
    } catch (error) {
      next(error);
    }
  });

  app.post("/bookings", async (request, response, next) => {
    try {
      const body = bookingSchema.parse(request.body);
      response.status(201).json(await createBooking(body));
    } catch (error) {
      next(error);
    }
  });

  app.get("/bookings", async (request, response, next) => {
    try {
      const eventId =
        typeof request.query.eventId === "string" ? request.query.eventId : undefined;
      const userEmail =
        typeof request.query.userEmail === "string"
          ? request.query.userEmail.toLowerCase()
          : undefined;
      response.json(await listBookings(eventId, userEmail));
    } catch (error) {
      next(error);
    }
  });

  app.get("/analytics/events/:id", async (request, response, next) => {
    try {
      const analytics = await eventAnalytics(request.params.id);
      if (!analytics) {
        response.status(404).json({ error: "Event not found" });
        return;
      }
      response.json(analytics);
    } catch (error) {
      next(error);
    }
  });

  app.get("/analytics/summary", async (_request, response, next) => {
    try {
      response.json(await summaryAnalytics());
    } catch (error) {
      next(error);
    }
  });

  app.post("/seed", async (_request, response, next) => {
    try {
      const { runSeed } = await import("./seed.js");
      await runSeed();
      await invalidateEventCaches();
      response.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error instanceof z.ZodError) {
      response.status(400).json({ error: "Invalid request", details: error.issues });
      return;
    }

    if (error instanceof Error && error.name === "SoldOutError") {
      response.status(409).json({ error: error.message });
      return;
    }

    if (error instanceof Error && error.name === "NotFoundError") {
      response.status(404).json({ error: error.message });
      return;
    }

    console.error(error);
    response.status(500).json({ error: "Internal server error" });
  };

  app.use(errorHandler);

  return app;
}
