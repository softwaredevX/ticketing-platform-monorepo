import { NextResponse } from "next/server";

import { getBookings } from "../../../lib/api";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email");

  if (!email) {
    return NextResponse.json([]);
  }

  const bookings = await getBookings({ userEmail: email });
  return NextResponse.json(bookings);
}
