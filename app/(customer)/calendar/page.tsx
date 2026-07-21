import { createClient } from "@/lib/supabase/server";
import { getAvailabilityWindows } from "@/lib/availability";
import { MasterCalendarGrid } from "@/components/calendar/MasterCalendarGrid";
import { todayIso } from "@/lib/dates";

export default async function MasterCalendarPage() {
  const supabase = await createClient();

  const { data: bungalows } = await supabase
    .from("bungalows")
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });

  const windows = await getAvailabilityWindows(supabase, { from: todayIso() });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">Availability</h1>
      <p className="mt-1 text-slate-500">
        See open dates across every bungalow at a glance. Tap a bungalow name to view details and book.
      </p>

      <div className="mt-4 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-emerald-100" /> Available
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-amber-200" /> Pending approval
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded-sm bg-rose-300" /> Booked
        </span>
      </div>

      <div className="mt-4">
        {bungalows && bungalows.length > 0 ? (
          <MasterCalendarGrid bungalows={bungalows} windows={windows} />
        ) : (
          <p className="text-slate-500">No bungalows to show yet.</p>
        )}
      </div>
    </div>
  );
}
