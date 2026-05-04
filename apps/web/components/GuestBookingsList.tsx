"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { formatDate, formatMoney, type Booking } from "../lib/api";

const guestEmailKey = "ticketing.guestEmail";

export function GuestBookingsList() {
  const [email, setEmail] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const queryEmail = new URLSearchParams(window.location.search).get("email");
    const storedEmail = window.localStorage.getItem(guestEmailKey);
    const guestEmail = (queryEmail || storedEmail || "").trim().toLowerCase();

    if (guestEmail) {
      window.localStorage.setItem(guestEmailKey, guestEmail);
    }

    setEmail(guestEmail);

    if (!guestEmail) {
      setIsLoading(false);
      return;
    }

    fetch(`/api/bookings?email=${encodeURIComponent(guestEmail)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Could not load guest bookings");
        }
        setBookings(await response.json());
      })
      .catch((caughtError) => {
        setError(caughtError instanceof Error ? caughtError.message : "Could not load bookings");
      })
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return <p className="emptyState">Loading bookings...</p>;
  }

  if (!email) {
    return (
      <p className="emptyState">
        Add an email address from the profile section to view your bookings here.
      </p>
    );
  }

  if (error) {
    return <p className="emptyState">{error}</p>;
  }

  if (bookings.length === 0) {
    return <p className="emptyState">No bookings found for {email}.</p>;
  }

  return (
    <>
      {bookings.map((booking) => (
        <Link
          key={booking.id}
          href={`/events/${booking.eventId}`}
          className="bookingItem bookingItemLink"
        >
          <div>
            <h2>{booking.eventName}</h2>
            <p>
              {formatDate(booking.eventDate)} at {booking.venue}
            </p>
          </div>
          <dl>
            <div>
              <dt>Tickets</dt>
              <dd>{booking.quantity}</dd>
            </div>
            <div>
              <dt>Paid</dt>
              <dd>{formatMoney(booking.pricePaid)}</dd>
            </div>
            <div>
              <dt>Current unit price</dt>
              <dd>{formatMoney(booking.currentPrice)}</dd>
            </div>
          </dl>
        </Link>
      ))}
    </>
  );
}
