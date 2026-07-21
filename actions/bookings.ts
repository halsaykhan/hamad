"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import { stripe } from "@/lib/stripe/server";
import { isRangeAvailable, toPgRange } from "@/lib/availability";
import { createBookingSchema, type CreateBookingInput } from "@/lib/validations";

export async function createBooking(input: CreateBookingInput) {
  const parsed = createBookingSchema.parse(input);
  const supabase = createAdminClient();

  const { data: bungalow, error: bungalowError } = await supabase
    .from("bungalows")
    .select("id, price_per_night, is_active")
    .eq("id", parsed.bungalow_id)
    .single();

  if (bungalowError || !bungalow || !bungalow.is_active) {
    throw new Error("This bungalow is not available for booking.");
  }

  const available = await isRangeAvailable(
    supabase,
    parsed.bungalow_id,
    parsed.check_in,
    parsed.check_out
  );
  if (!available) {
    throw new Error("Those dates are no longer available. Please choose different dates.");
  }

  const nights =
    (new Date(parsed.check_out).getTime() - new Date(parsed.check_in).getTime()) /
    (1000 * 60 * 60 * 24);
  const totalAmount = Math.round(nights * bungalow.price_per_night * 100) / 100;

  const { data: booking, error: insertError } = await supabase
    .from("bookings")
    .insert({
      bungalow_id: parsed.bungalow_id,
      guest_name: parsed.guest_name,
      guest_email: parsed.guest_email,
      guest_phone: parsed.guest_phone,
      date_range: toPgRange(parsed.check_in, parsed.check_out),
      total_amount: totalAmount,
      status: "pending_payment",
    })
    .select("id")
    .single();

  if (insertError || !booking) {
    throw new Error(insertError?.message ?? "Could not create booking");
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(totalAmount * 100),
    currency: "usd",
    capture_method: "manual",
    metadata: { booking_id: booking.id },
    receipt_email: parsed.guest_email,
  });

  const { error: updateError } = await supabase
    .from("bookings")
    .update({ stripe_payment_intent_id: paymentIntent.id })
    .eq("id", booking.id);

  if (updateError) throw new Error(updateError.message);

  return {
    bookingId: booking.id as string,
    clientSecret: paymentIntent.client_secret as string,
  };
}

export async function approveBooking(bookingId: string) {
  const { supabase, user } = await requireAdmin();

  const { data: booking, error } = await supabase
    .from("bookings")
    .select("id, stripe_payment_intent_id, status")
    .eq("id", bookingId)
    .single();

  if (error || !booking) throw new Error("Booking not found");
  if (booking.status !== "pending_approval") {
    throw new Error("Only pending bookings can be approved");
  }
  if (!booking.stripe_payment_intent_id) throw new Error("Booking has no payment on file");

  await stripe.paymentIntents.capture(booking.stripe_payment_intent_id);

  const { error: updateError } = await supabase
    .from("bookings")
    .update({ status: "confirmed", decided_by: user.id, decided_at: new Date().toISOString() })
    .eq("id", bookingId);

  if (updateError) throw new Error(updateError.message);

  revalidatePath("/admin/bookings");
  revalidatePath("/calendar");
}

export async function rejectBooking(bookingId: string, note?: string) {
  const { supabase, user } = await requireAdmin();

  const { data: booking, error } = await supabase
    .from("bookings")
    .select("id, stripe_payment_intent_id, status")
    .eq("id", bookingId)
    .single();

  if (error || !booking) throw new Error("Booking not found");
  if (booking.status !== "pending_approval") {
    throw new Error("Only pending bookings can be rejected");
  }

  if (booking.stripe_payment_intent_id) {
    await stripe.paymentIntents.cancel(booking.stripe_payment_intent_id);
  }

  const { error: updateError } = await supabase
    .from("bookings")
    .update({
      status: "rejected",
      admin_note: note ?? null,
      decided_by: user.id,
      decided_at: new Date().toISOString(),
    })
    .eq("id", bookingId);

  if (updateError) throw new Error(updateError.message);

  revalidatePath("/admin/bookings");
  revalidatePath("/calendar");
}
