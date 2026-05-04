"use client";

import { useEffect, useState } from "react";

const guestEmailKey = "ticketing.guestEmail";
const defaultEmail = "guest@gmail.com";

export function GuestEmailInput() {
  const [email, setEmail] = useState(defaultEmail);

  useEffect(() => {
    const stored = window.localStorage.getItem(guestEmailKey);
    if (!stored) {
      window.localStorage.setItem(guestEmailKey, defaultEmail);
    }
    setEmail(defaultEmail);
  }, []);

  return (
    <label>
      Email address
      <input
        name="userEmail"
        type="email"
        required
        value={email}
        readOnly
      />
    </label>
  );
}
