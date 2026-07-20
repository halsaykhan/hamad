import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getBookingsForTab, type AdminTab } from "@/lib/booking-status";
import { BookingsTable } from "@/components/admin/BookingsTable";

const TABS: { key: AdminTab; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "active", label: "Active" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "history", label: "Rejected/Cancelled" },
];

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab: tabParam } = await searchParams;
  const activeTab = (TABS.find((t) => t.key === tabParam)?.key ?? "pending") as AdminTab;

  const supabase = await createClient();
  const bookings = await getBookingsForTab(supabase, activeTab);

  return (
    <div>
      <h1 className="mb-6 text-xl font-bold text-slate-900">Bookings</h1>

      <div className="mb-4 flex gap-1 border-b border-slate-200">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/bookings?tab=${t.key}`}
            className={`rounded-t-md px-3 py-2 text-sm font-medium ${
              activeTab === t.key
                ? "border-b-2 border-teal-700 text-teal-800"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <BookingsTable bookings={bookings} showActions={activeTab === "pending"} />
    </div>
  );
}
