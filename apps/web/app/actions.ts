"use server";

import { redirect } from "next/navigation";

import { createBooking, createEvent } from "../lib/api";

const toPositiveNumber = (value: FormDataEntryValue | null) => Number(value ?? 0);

export async function createBookingAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const userEmail = String(formData.get("userEmail") ?? "");
  const quantity = Number(formData.get("quantity") ?? 1);
  let successUrl = "";

  try {
    const booking = await createBooking({ eventId, userEmail, quantity });
    const params = new URLSearchParams({
      bookingId: booking.id,
      eventId: booking.eventId,
      email: booking.userEmail,
    });

    successUrl = `/bookings/success?${params.toString()}`;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Booking failed";
    const params = new URLSearchParams({ error: message });
    redirect(`/events/${eventId}?${params.toString()}`);
  }

  redirect(successUrl);
}

export async function createEventAction(formData: FormData) {
  let successUrl = "";

  try {
    const event = await createEvent({
      name: String(formData.get("name") ?? ""),
      date: new Date(String(formData.get("date") ?? "")).toISOString(),
      venue: String(formData.get("venue") ?? ""),
      description: String(formData.get("description") ?? ""),
      totalTickets: toPositiveNumber(formData.get("totalTickets")),
      basePrice: toPositiveNumber(formData.get("basePrice")),
      floorPrice: toPositiveNumber(formData.get("floorPrice")),
      ceilingPrice: toPositiveNumber(formData.get("ceilingPrice")),
    });

    successUrl = `/events/${event.id}`;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Event creation failed";
    const params = new URLSearchParams({ error: message });
    redirect(`/admin/events/new?${params.toString()}`);
  }

  redirect(successUrl);
}
