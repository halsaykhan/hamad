import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { StatusBadge } from "@/components/ui/Badge";
import { parsePgRange } from "@/lib/availability";

const MESSAGES: Record<string, string> = {
  pending_payment: "We're confirming your payment authorization…",
  pending_approval: "Your booking is awaiting approval from the host. We'll email you once it's decided.",
  confirmed: "Your booking is confirmed! We look forward to hosting you.",
  rejected: "Unfortunately this booking could not be approved. Your card was not charged.",
  cancelled: "This booking was cancelled.",
  refunded: "This booking was refunded.",
};

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createAdminClient();

  const { data: booking } = await supabase
    .from("bookings")
    .select("*, bungalows ( name, slug )")
    .eq("id", id)
    .single();

  if (!booking) notFound();

  const { start, end } = parsePgRange(booking.date_range);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-2xl font-bold text-slate-900">Thanks, {booking.guest_name}!</h1>
      <div className="mt-3 flex justify-center">
        <StatusBadge status={booking.status} />
      </div>
      <p className="mt-4 text-slate-600">{MESSAGES[booking.status]}</p>

      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4 text-left text-sm">
        <div className="flex justify-between py-1">
          <span className="text-slate-400">Bungalow</span>
          <span className="font-medium text-slate-800">
            {(booking.bungalows as unknown as { name: string }).name}
          </span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-slate-400">Dates</span>
          <span className="font-medium text-slate-800">
            {start} → {end}
          </span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-slate-400">Total</span>
          <span className="font-medium text-slate-800">${booking.total_amount.toFixed(2)}</span>
        </div>
      </div>

      <Link href="/" className="mt-6 inline-block text-sm text-teal-700 hover:underline">
        ← Back to all bungalows
      </Link>
    </div>
  );
}
