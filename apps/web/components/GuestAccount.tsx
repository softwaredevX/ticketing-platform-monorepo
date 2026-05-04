"use client";

import { useEffect, useRef, useState } from "react";

const guestEmailKey = "ticketing.guestEmail";
const guestNameKey = "ticketing.guestName";
const defaultEmail = "guest@gmail.com";

export function GuestAccount() {
  const [name, setName] = useState("Guest");
  const [email, setEmail] = useState(defaultEmail);
  const [isOpen, setIsOpen] = useState(false);
  const detailsRef = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    setName(window.localStorage.getItem(guestNameKey) || "Guest");
    const storedEmail = window.localStorage.getItem(guestEmailKey);
    if (!storedEmail) {
      window.localStorage.setItem(guestEmailKey, defaultEmail);
    }
    setEmail(defaultEmail);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (!detailsRef.current || !isOpen) {
        return;
      }

      if (!detailsRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  function saveGuest() {
    const cleanName = name.trim() || "Guest";
    setName(cleanName);
    window.localStorage.setItem(guestNameKey, cleanName);
    window.localStorage.setItem(guestEmailKey, defaultEmail);
  }

  function toggleDetails() {
    setIsOpen((current) => !current);
  }

  return (
    <details className="guestAccount" ref={detailsRef} open={isOpen}>
      <summary
        onClick={(event) => {
          event.preventDefault();
          toggleDetails();
        }}
      >
        <span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        <strong>{name}</strong>
      </summary>
      <div className="guestMenu">
        <label>
          Demo name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={saveGuest}
            placeholder="Guest"
          />
        </label>
        <label>
          Booking email
          <input
            value={email}
            type="email"
            readOnly
          />
        </label>
      </div>
    </details>
  );
}
