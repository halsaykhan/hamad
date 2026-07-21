"use client";

import { MonthCalendar, type DateWindow } from "@/components/calendar/MonthCalendar";

interface DateRangePickerProps {
  bookedRanges: DateWindow[];
  checkIn: string | null;
  checkOut: string | null;
  onChange: (range: { checkIn: string | null; checkOut: string | null }) => void;
}

export function DateRangePicker({
  bookedRanges,
  checkIn,
  checkOut,
  onChange,
}: DateRangePickerProps) {
  function handleSelect(iso: string) {
    if (!checkIn || (checkIn && checkOut)) {
      onChange({ checkIn: iso, checkOut: null });
      return;
    }
    if (iso <= checkIn) {
      onChange({ checkIn: iso, checkOut: null });
      return;
    }
    // Reject if any booked range overlaps the proposed [checkIn, iso) span.
    const spansBooked = bookedRanges.some((r) => r.start < iso && r.end > checkIn);
    if (spansBooked) {
      onChange({ checkIn: iso, checkOut: null });
      return;
    }
    onChange({ checkIn, checkOut: iso });
  }

  return (
    <div>
      <MonthCalendar
        bookedRanges={bookedRanges}
        selectedRange={{ start: checkIn, end: checkOut }}
        onSelectDate={handleSelect}
      />
      <p className="mt-2 text-xs text-slate-500">
        Tap a check-in date, then a check-out date.
      </p>
    </div>
  );
}
