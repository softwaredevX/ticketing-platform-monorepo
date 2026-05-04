import { GuestBookingsList } from "../../components/GuestBookingsList";

export default function MyBookingsPage() {
  return (
    <main className="page">
      <section className="pageHeader">
        <div>
          <p className="eyebrow">Account</p>
          <h1>My bookings</h1>
        </div>
      </section>
      <section className="bookingList">
        <GuestBookingsList />
      </section>
    </main>
  );
}
