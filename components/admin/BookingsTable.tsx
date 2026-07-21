import { StatusBadge } from "@/components/ui/Badge";
import { ApproveRejectActions } from "@/components/admin/ApproveRejectActions";
import { parsePgRange } from "@/lib/availability";
import type { BookingWithBungalow } from "@/types/database";

export function BookingsTable({
  bookings,
  showActions = false,
}: {
  bookings: BookingWithBungalow[];
  showActions?: boolean;
}) {
  if (bookings.length === 0) {
    return <p className="py-8 text-center text-slate-400">Nothing here.</p>;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Bungalow</th>
            <th className="px-4 py-3">Guest</th>
            <th className="px-4 py-3">Dates</th>
            <th className="px-4 py-3">Total</th>
            <th className="px-4 py-3">Status</th>
            {showActions && <th className="px-4 py-3"></th>}
          </tr>
        </thead>
        <tbody>
          {bookings.map((booking) => {
            const { start, end } = parsePgRange(booking.date_range);
            return (
              <tr key={booking.id} className="border-t border-slate-100 align-top">
                <td className="px-4 py-3 font-medium text-slate-800">{booking.bungalows.name}</td>
                <td className="px-4 py-3">
                  <div className="text-slate-800">{booking.guest_name}</div>
                  <div className="text-xs text-slate-400">{booking.guest_email}</div>
                  <div className="text-xs text-slate-400">{booking.guest_phone}</div>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {start} → {end}
                  <div className="text-xs text-slate-400">{booking.nights} nights</div>
                </td>
                <td className="px-4 py-3 text-slate-600">${booking.total_amount.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={booking.status} />
                </td>
                {showActions && (
                  <td className="px-4 py-3">
                    <ApproveRejectActions bookingId={booking.id} />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
