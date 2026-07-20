import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  format,
  startOfMonth,
  startOfWeek,
  endOfWeek,
} from "date-fns";

export function toIso(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function todayIso() {
  return toIso(new Date());
}

/** Full 6-week grid for a given month, including leading/trailing days. */
export function monthGrid(monthDate: Date) {
  const start = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 0 });
  return eachDayOfInterval({ start, end });
}

export function isInRange(iso: string, ranges: Array<{ start: string; end: string }>) {
  return ranges.some((r) => iso >= r.start && iso < r.end);
}

export function nightsBetween(checkIn: string, checkOut: string) {
  return Math.round(
    (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24)
  );
}

export { addDays, format };
