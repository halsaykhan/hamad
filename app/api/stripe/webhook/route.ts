import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const supabase = createAdminClient();

  switch (event.type) {
    // Fired once a manual-capture PaymentIntent finishes authorization —
    // this is the authoritative moment a booking starts holding its dates,
    // not the client-side confirmCardPayment callback (which can be missed
    // if the guest closes the tab right after paying).
    case "payment_intent.amount_capturable_updated": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const bookingId = intent.metadata.booking_id;
      if (!bookingId) break;

      const { error } = await supabase
        .from("bookings")
        .update({ status: "pending_approval" })
        .eq("id", bookingId)
        .eq("status", "pending_payment");

      if (error) {
        // Most likely the exclusion constraint rejected this because another
        // booking already claimed the overlapping dates in the meantime.
        // Release the hold on funds and mark this one cancelled rather than
        // leaving it stuck.
        console.error("Failed to move booking to pending_approval", error);
        await stripe.paymentIntents.cancel(intent.id).catch(() => {});
        await supabase
          .from("bookings")
          .update({ status: "cancelled", admin_note: "Dates were claimed by another booking." })
          .eq("id", bookingId);
      }
      break;
    }

    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const bookingId = intent.metadata.booking_id;
      if (!bookingId) break;

      await supabase
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("id", bookingId)
        .eq("status", "pending_payment");
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
