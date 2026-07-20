import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe/server";

const STALE_AFTER_MINUTES = 30;

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const cutoff = new Date(Date.now() - STALE_AFTER_MINUTES * 60 * 1000).toISOString();

  const { data: stale, error } = await supabase
    .from("bookings")
    .select("id, stripe_payment_intent_id")
    .eq("status", "pending_payment")
    .lt("created_at", cutoff);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  for (const booking of stale ?? []) {
    if (booking.stripe_payment_intent_id) {
      await stripe.paymentIntents.cancel(booking.stripe_payment_intent_id).catch(() => {});
    }
    await supabase.from("bookings").update({ status: "cancelled" }).eq("id", booking.id);
  }

  return NextResponse.json({ expired: stale?.length ?? 0 });
}
