import Link from "next/link";

import { createBookingAction } from "../../actions";
import { GuestEmailInput } from "../../../components/GuestEmailInput";
import { PricePanel } from "../../../components/PricePanel";
import { formatDate, formatMoney, getEvent } from "../../../lib/api";

export default async function EventDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const event = await getEvent(id);

  return (
    <main className="page detailPage">
      <Link className="backLink" href="/events">
        Back to events
      </Link>

      <section className="detailHero">
        <div className="detailPoster" aria-hidden="true">
          <span>{event.name.slice(0, 2).toUpperCase()}</span>
        </div>
        <div>
          <p className="eyebrow">{formatDate(event.date)}</p>
          <h1>{event.name}</h1>
          <p>{event.description}</p>
          <div className="detailStats">
            <div>
              <span>{formatMoney(event.currentPrice)}</span>
              <small>current price</small>
            </div>
            <div>
              <span>{event.ticketsRemaining}</span>
              <small>remaining</small>
            </div>
            <div>
              <span>{event.bookedTickets}</span>
              <small>sold</small>
            </div>
          </div>
        </div>
        <div className="venueBlock">
          <span>Venue</span>
          <strong>{event.venue}</strong>
          <small>{formatDate(event.date)}</small>
        </div>
      </section>

      <div className="detailGrid">
        <PricePanel event={event} />

        <section className="panel bookingPanel">
          <p className="eyebrow">Book tickets</p>
          <h2>Reserve your spot</h2>
          {event.ticketsRemaining > 0 ? (
            <form action={createBookingAction} className="bookingForm">
              <input type="hidden" name="eventId" value={event.id} />
              <GuestEmailInput />
              <label>
                Quantity
                <input
                  name="quantity"
                  type="number"
                  min="1"
                  max={Math.min(10, event.ticketsRemaining)}
                  defaultValue="1"
                  required
                />
              </label>
              {query.error ? <p className="errorBox">{query.error}</p> : null}
              <button className="primaryButton" type="submit">
                Confirm booking
              </button>
            </form>
          ) : (
            <div className="soldOutMessage">
              <p>Sold Out</p>
              <small>This event is no longer available for booking.</small>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
