import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// Statuses that actually hold a bungalow's dates — mirrors the partial
// exclusion constraint in supabase/migrations/0001_init.sql. Keep in sync.
export const BLOCKING_STATUSES = ["pending_approval", "confirmed"] as const;

export function toPgRange(checkIn: string, checkOut: string) {
  // Half-open range: checkout day is not occupied, so back-to-back stays
  // (one guest's checkout == next guest's check-in) don't overlap.
  return `[${checkIn},${checkOut})`;
}

export function parsePgRange(range: string): { start: string; end: string } {
  const match = range.match(/[\[(]([^,]+),([^)\]]+)[\])]/);
  if (!match) throw new Error(`Unparseable range: ${range}`);
  return { start: match[1], end: match[2] };
}

/**
 * Server-side authoritative availability check. This is a best-effort
 * pre-check before creating a PaymentIntent — the database's exclusion
 * constraint is the actual source of truth and will reject a conflicting
 * insert/update even if two requests race past this check simultaneously.
 */
export async function isRangeAvailable(
  supabase: SupabaseClient<Database>,
  bungalowId: string,
  checkIn: string,
  checkOut: string,
  excludeBookingId?: string
) {
  let query = supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("bungalow_id", bungalowId)
    .in("status", [...BLOCKING_STATUSES])
    .overlaps("date_range", toPgRange(checkIn, checkOut) as unknown as string);

  if (excludeBookingId) {
    query = query.neq("id", excludeBookingId);
  }

  const { count, error } = await query;
  if (error) throw error;
  return (count ?? 0) === 0;
}

export interface AvailabilityWindow {
  bungalow_id: string;
  start: string;
  end: string;
  status: "pending_approval" | "confirmed";
}

/**
 * Fetches only the fields needed to render availability (no guest PII) —
 * safe to use for the public master calendar. Reads from the `availability`
 * view (see supabase/migrations/0004_availability_view.sql), which exposes
 * only bungalow_id/date_range/status for blocking bookings and is readable
 * by the anon role, unlike the bookings table itself.
 */
export async function getAvailabilityWindows(
  supabase: SupabaseClient<Database>,
  opts: { from?: string; bungalowIds?: string[] } = {}
): Promise<AvailabilityWindow[]> {
  let query = supabase
    .from("availability")
    .select("bungalow_id, date_range, status");

  if (opts.bungalowIds?.length) {
    query = query.in("bungalow_id", opts.bungalowIds);
  }
  if (opts.from) {
    query = query.gte("date_range", `[${opts.from},)` as unknown as string);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []).map((row) => {
    const { start, end } = parsePgRange(row.date_range);
    return {
      bungalow_id: row.bungalow_id,
      start,
      end,
      status: row.status as "pending_approval" | "confirmed",
    };
  });
}
