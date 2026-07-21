"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { getStripe } from "@/lib/stripe/client";
import { createBooking } from "@/actions/bookings";
import { DateRangePicker } from "@/components/booking/DateRangePicker";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { nightsBetween } from "@/lib/dates";
import type { DateWindow } from "@/components/calendar/MonthCalendar";
import type { Bungalow } from "@/types/database";

export function BookingForm({
  bungalow,
  bookedRanges,
}: {
  bungalow: Bungalow;
  bookedRanges: DateWindow[];
}) {
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [payment, setPayment] = useState<{ bookingId: string; clientSecret: string } | null>(
    null
  );

  const nights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;
  const total = nights * bungalow.price_per_night;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!checkIn || !checkOut) {
      setError("Please select check-in and check-out dates.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await createBooking({
        bungalow_id: bungalow.id,
        check_in: checkIn,
        check_out: checkOut,
        guest_name: guestName,
        guest_email: guestEmail,
        guest_phone: guestPhone,
      });
      setPayment(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  if (payment) {
    return (
      <Elements
        stripe={getStripe()}
        options={{ clientSecret: payment.clientSecret, appearance: { theme: "stripe" } }}
      >
        <PaymentStep bookingId={payment.bookingId} />
      </Elements>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 md:grid-cols-2">
      <div>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">1. Choose dates</h2>
        <DateRangePicker
          bookedRanges={bookedRanges}
          checkIn={checkIn}
          checkOut={checkOut}
          onChange={({ checkIn, checkOut }) => {
            setCheckIn(checkIn);
            setCheckOut(checkOut);
          }}
        />
        {nights > 0 && (
          <p className="mt-3 text-sm text-slate-600">
            {nights} night{nights > 1 ? "s" : ""} × ${bungalow.price_per_night.toFixed(0)} ={" "}
            <span className="font-semibold text-slate-900">${total.toFixed(2)}</span>
          </p>
        )}
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">2. Your details</h2>
        <div className="space-y-3">
          <div>
            <Label htmlFor="guest_name">Full name</Label>
            <Input
              id="guest_name"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="guest_email">Email</Label>
            <Input
              id="guest_email"
              type="email"
              required
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="guest_phone">Phone</Label>
            <Input
              id="guest_phone"
              type="tel"
              required
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
            />
          </div>
        </div>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <Button type="submit" disabled={submitting} className="mt-4 w-full">
          {submitting ? "Please wait…" : "Continue to payment"}
        </Button>
        <p className="mt-2 text-xs text-slate-400">
          Your card will be authorized now but only charged once the booking is approved.
        </p>
      </div>
    </form>
  );
}

function PaymentStep({ bookingId }: { bookingId: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);

    const { error: confirmError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/booking/${bookingId}/confirmation`,
      },
    });

    if (confirmError) {
      setError(confirmError.message ?? "Payment failed. Please try again.");
      setSubmitting(false);
      return;
    }

    router.push(`/booking/${bookingId}/confirmation`);
  }

  return (
    <form onSubmit={handlePay} className="mx-auto max-w-md">
      <h2 className="mb-3 text-lg font-semibold text-slate-900">3. Payment</h2>
      <PaymentElement />
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <Button type="submit" disabled={!stripe || submitting} className="mt-4 w-full">
        {submitting ? "Processing…" : "Confirm & authorize payment"}
      </Button>
      <p className="mt-2 text-xs text-slate-400">
        Your card is only authorized now — it will be charged once the host approves your
        booking, and released if it&apos;s declined.
      </p>
    </form>
  );
}
