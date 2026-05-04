import Link from "next/link";

import { formatDate, formatMoney, getBookings, getEvent } from "../../../lib/api";

export default async function BookingSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ bookingId?: string; eventId?: string; email?: string }>;
}) {
  const query = await searchParams;
  const bookings =
    query.eventId && query.email
      ? await getBookings({ eventId: query.eventId, userEmail: query.email })
      : [];
  const booking = bookings.find((item) => item.id === query.bookingId) ?? bookings[0];
  const event = query.eventId ? await getEvent(query.eventId) : null;

  return (
    <main className="page narrowPage">
      <section className="panel successPanel">
        <p className="eyebrow">Booking confirmed</p>
        {booking ? (
          <>
            <h1>{booking.eventName}</h1>
            <dl className="summaryList">
              <div>
                <dt>Date</dt>
                <dd>{formatDate(booking.eventDate)}</dd>
              </div>
              <div>
                <dt>Tickets</dt>
                <dd>{booking.quantity}</dd>
              </div>
              <div>
                <dt>Price paid</dt>
                <dd>{formatMoney(booking.pricePaid)}</dd>
              </div>
              <div>
                <dt>Current price</dt>
                <dd>{event ? formatMoney(event.currentPrice) : formatMoney(booking.currentPrice)}</dd>
              </div>
            </dl>
          </>
        ) : (
          <h1>Booking created</h1>
        )}
        <div className="buttonRow">
          <Link className="primaryButton" href="/events">
            Browse events
          </Link>
          {query.email ? (
            <Link className="secondaryButton" href={`/my-bookings?email=${query.email}`}>
              My bookings
            </Link>
          ) : null}
        </div>
      </section>
    </main>
  );
}
