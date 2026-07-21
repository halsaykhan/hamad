import { addDays, format } from "date-fns";
import Link from "next/link";
import { toIso, isInRange } from "@/lib/dates";
import type { AvailabilityWindow } from "@/lib/availability";
import type { Bungalow } from "@/types/database";

const WINDOW_DAYS = 60;

export function MasterCalendarGrid({
  bungalows,
  windows,
}: {
  bungalows: Bungalow[];
  windows: AvailabilityWindow[];
}) {
  const start = new Date();
  const days = Array.from({ length: WINDOW_DAYS }, (_, i) => addDays(start, i));

  const byBungalow = new Map<string, AvailabilityWindow[]>();
  for (const w of windows) {
    const list = byBungalow.get(w.bungalow_id) ?? [];
    list.push(w);
    byBungalow.set(w.bungalow_id, list);
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <div style={{ minWidth: `${140 + WINDOW_DAYS * 32}px` }}>
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
          <div className="sticky left-0 z-10 w-[140px] shrink-0 bg-slate-50 px-3 py-2 font-medium">
            Bungalow
          </div>
          {days.map((day) => (
            <div key={toIso(day)} className="w-8 shrink-0 py-2 text-center">
              <div className="font-medium">{format(day, "d")}</div>
              <div className="text-[10px]">{format(day, "EEEEE")}</div>
            </div>
          ))}
        </div>

        {bungalows.map((bungalow) => {
          const ranges = byBungalow.get(bungalow.id) ?? [];
          return (
            <div key={bungalow.id} className="flex border-b border-slate-100 last:border-b-0">
              <Link
                href={`/bungalows/${bungalow.slug}`}
                className="sticky left-0 z-10 flex w-[140px] shrink-0 items-center truncate bg-white px-3 py-2 text-sm font-medium text-teal-800 hover:underline"
              >
                {bungalow.name}
              </Link>
              {days.map((day) => {
                const iso = toIso(day);
                const confirmedRanges = ranges.filter((r) => r.status === "confirmed");
                const pendingRanges = ranges.filter((r) => r.status === "pending_approval");
                const booked = isInRange(iso, confirmedRanges);
                const pending = !booked && isInRange(iso, pendingRanges);

                return (
                  <div key={iso} className="w-8 shrink-0 border-l border-slate-50 p-0.5">
                    <div
                      title={booked ? "Booked" : pending ? "Pending" : "Available"}
                      className={`h-6 w-full rounded-sm ${
                        booked
                          ? "bg-rose-300"
                          : pending
                            ? "bg-amber-200"
                            : "bg-emerald-100"
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
