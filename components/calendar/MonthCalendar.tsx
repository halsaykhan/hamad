"use client";

import { useState } from "react";
import { addMonths, format, isSameMonth } from "date-fns";
import { monthGrid, toIso, todayIso, isInRange } from "@/lib/dates";

export interface DateWindow {
  start: string;
  end: string;
}

interface MonthCalendarProps {
  bookedRanges: DateWindow[];
  selectedRange?: { start: string | null; end: string | null };
  onSelectDate?: (iso: string) => void;
  initialMonth?: Date;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export function MonthCalendar({
  bookedRanges,
  selectedRange,
  onSelectDate,
  initialMonth,
}: MonthCalendarProps) {
  const [month, setMonth] = useState(initialMonth ?? new Date());
  const today = todayIso();
  const days = monthGrid(month);

  function isSelected(iso: string) {
    if (!selectedRange?.start) return false;
    if (!selectedRange.end) return iso === selectedRange.start;
    return iso >= selectedRange.start && iso <= selectedRange.end;
  }

  return (
    <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMonth((m) => addMonths(m, -1))}
          className="rounded p-1 text-slate-500 hover:bg-slate-100"
          aria-label="Previous month"
        >
          ‹
        </button>
        <span className="text-sm font-medium text-slate-800">{format(month, "MMMM yyyy")}</span>
        <button
          type="button"
          onClick={() => setMonth((m) => addMonths(m, 1))}
          className="rounded p-1 text-slate-500 hover:bg-slate-100"
          aria-label="Next month"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-400">
        {WEEKDAYS.map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((day) => {
          const iso = toIso(day);
          const inMonth = isSameMonth(day, month);
          const isPast = iso < today;
          const isBooked = isInRange(iso, bookedRanges);
          const disabled = isPast || isBooked || !inMonth;
          const selected = isSelected(iso);

          return (
            <button
              key={iso}
              type="button"
              disabled={disabled || !onSelectDate}
              onClick={() => onSelectDate?.(iso)}
              className={`aspect-square rounded text-xs transition-colors ${
                !inMonth
                  ? "text-transparent"
                  : disabled
                    ? "cursor-not-allowed text-slate-300 line-through"
                    : selected
                      ? "bg-teal-700 text-white"
                      : "text-slate-700 hover:bg-teal-50"
              }`}
            >
              {format(day, "d")}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-200" /> Booked
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-teal-700" /> Selected
        </span>
      </div>
    </div>
  );
}
