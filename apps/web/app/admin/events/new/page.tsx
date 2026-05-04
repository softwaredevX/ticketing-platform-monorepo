import Link from "next/link";

import { createEventAction } from "../../../actions";

export default async function NewEventPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const query = await searchParams;

  return (
    <main className="page adminPage">
      <section className="pageHeader">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Create event</h1>
          <p className="pageIntro">
            Add a new ticketed event using the existing authenticated event API.
          </p>
        </div>
        <Link className="secondaryButton" href="/events">
          Back to events
        </Link>
      </section>

      <section className="panel adminFormPanel">
        <form action={createEventAction} className="adminForm">
          <div className="formGrid">
            <label>
              Event name
              <input name="name" required minLength={2} placeholder="Product Summit 2026" />
            </label>
            <label>
              Date and time
              <input name="date" type="datetime-local" required />
            </label>
            <label className="wideField">
              Venue
              <input name="venue" required minLength={2} placeholder="Main Convention Hall" />
            </label>
            <label className="wideField">
              Description
              <textarea
                name="description"
                required
                minLength={2}
                placeholder="Short description shown on the event card."
              />
            </label>
            <label>
              Total tickets
              <input name="totalTickets" type="number" min="1" required placeholder="120" />
            </label>
            <label>
              Base price
              <input name="basePrice" type="number" min="1" step="0.01" required placeholder="99" />
            </label>
            <label>
              Floor price
              <input name="floorPrice" type="number" min="1" step="0.01" required placeholder="69" />
            </label>
            <label>
              Ceiling price
              <input
                name="ceilingPrice"
                type="number"
                min="1"
                step="0.01"
                required
                placeholder="199"
              />
            </label>
          </div>

          {query.error ? <p className="errorBox">{query.error}</p> : null}

          <div className="buttonRow">
            <button className="primaryButton" type="submit">
              Create event
            </button>
            <Link className="secondaryButton" href="/events">
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}
