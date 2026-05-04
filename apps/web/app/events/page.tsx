import Link from "next/link";

import { formatDate, formatMoney, getEvents } from "../../lib/api";

export default async function EventsPage() {
  const events = await getEvents();
  const totalRemaining = events.reduce(
    (sum, event) => sum + event.ticketsRemaining,
    0,
  );
  const lowestPrice = Math.min(...events.map((event) => event.currentPrice));
  const totalCapacity = events.reduce((sum, event) => sum + event.totalTickets, 0);
  const soldTickets = events.reduce((sum, event) => sum + event.bookedTickets, 0);
  const sellThrough = totalCapacity
    ? Math.round((soldTickets / totalCapacity) * 100)
    : 0;
  const featured = events[0];

  return (
    <main className="page">
      <section className="heroPanel">
        <div className="heroCopy">
          <p className="eyebrow">Live event marketplace</p>
          <h1>Find the next room worth being in.</h1>
          <p>
            Browse curated technology events, watch live pricing, and reserve
            seats before demand moves the number.
          </p>
          <div className="heroMetrics" aria-label="Live marketplace highlights">
            <span>{sellThrough}% sold</span>
            <span>{totalRemaining} seats left</span>
            <span>Live pricing</span>
          </div>
          <div className="heroActions">
            <a className="primaryButton" href="#events">
              Explore events
            </a>
            <Link className="secondaryButton" href="/my-bookings">
              My bookings
            </Link>
          </div>
        </div>
        <div className="heroVisual" aria-label="Featured event preview">
          <div className="dashboardPreview">
            <div className="previewHeader">
              <span className="livePill">Live pricing</span>
              <strong>{featured ? formatMoney(featured.currentPrice) : "$0.00"}</strong>
            </div>
            <div className="stagePoster">
              <span>{featured?.name.slice(0, 2).toUpperCase() ?? "EV"}</span>
            </div>
            <div className="previewBody">
              <h2>{featured?.name ?? "Upcoming events"}</h2>
              <p>{featured ? formatDate(featured.date) : "New events soon"}</p>
              <div className="miniChart" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="statStrip" aria-label="Marketplace summary">
        <div>
          <span>{events.length}</span>
          <small>upcoming events</small>
        </div>
        <div>
          <span>{totalRemaining}</span>
          <small>tickets available</small>
        </div>
        <div>
          <span>{formatMoney(lowestPrice)}</span>
          <small>lowest current price</small>
        </div>
      </section>

      <section className="sectionHeader" id="events">
        <div>
          <p className="eyebrow">Browse</p>
          <h2>Upcoming events</h2>
        </div>
      </section>

      <section className="eventGrid">
        {events.map((event) => (
          <Link className="eventCard" href={`/events/${event.id}`} key={event.id}>
            <div className="eventArtwork" aria-hidden="true">
              <span>{event.name.slice(0, 2).toUpperCase()}</span>
            </div>
            <div>
              <div className="cardTopline">
                <span className="statusPill">
                  {event.ticketsRemaining <= 10 ? "Limited" : "Available"}
                </span>
                <span>{formatDate(event.date)}</span>
              </div>
              <h2>{event.name}</h2>
              <p>{event.description}</p>
            </div>
            <dl>
              <div>
                <dt>Date</dt>
                <dd>{formatDate(event.date)}</dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>{event.venue}</dd>
              </div>
              <div>
                <dt>Price</dt>
                <dd>{formatMoney(event.currentPrice)}</dd>
              </div>
              <div>
                <dt>Remaining</dt>
                <dd>{event.ticketsRemaining}</dd>
              </div>
            </dl>
          </Link>
        ))}
      </section>
    </main>
  );
}
