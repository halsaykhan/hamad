import type { SupabaseClient } from "@supabase/supabase-js";
import type { BookingStatus, Database, BookingWithBungalow } from "@/types/database";
import { parsePgRange } from "@/lib/availability";

export type AdminTab = "pending" | "active" | "upcoming" | "past" | "history";

function today() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Active/Upcoming/Past are pure date-derived filters over confirmed
 * bookings, not separate stored statuses — only pending_approval,
 * confirmed, and everything else (history) are real states. Filtering is
 * done in application code (rather than clever range-operator queries)
 * since the dataset for a handful of bungalows is small and this keeps the
 * date-containment logic easy to verify.
 */
export async function getBookingsForTab(
  supabase: SupabaseClient<Database>,
  tab: AdminTab
): Promise<BookingWithBungalow[]> {
  const statuses: BookingStatus[] =
    tab === "pending"
      ? ["pending_approval"]
      : tab === "history"
        ? ["rejected", "cancelled", "refunded"]
        : ["confirmed"];

  const { data, error } = await supabase
    .from("bookings")
    .select("*, bungalows ( id, name, slug )")
    .in("status", statuses)
    .order("date_range", { ascending: tab !== "past" });

  if (error) throw error;
  const rows = (data ?? []) as unknown as BookingWithBungalow[];

  if (tab === "pending" || tab === "history") return rows;

  const t = today();
  return rows.filter((row) => {
    const { start, end } = parsePgRange(row.date_range);
    if (tab === "active") return start <= t && t < end;
    if (tab === "upcoming") return start > t;
    if (tab === "past") return end <= t;
    return true;
  });
}
