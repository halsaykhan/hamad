import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAvailabilityWindows } from "@/lib/availability";
import { BookingForm } from "@/components/booking/BookingForm";

export default async function BookBungalowPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: bungalow } = await supabase
    .from("bungalows")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (!bungalow) notFound();

  const windows = await getAvailabilityWindows(supabase, { bungalowIds: [bungalow.id] });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link href={`/bungalows/${bungalow.slug}`} className="text-sm text-teal-700 hover:underline">
        ← Back to {bungalow.name}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold text-slate-900">Book {bungalow.name}</h1>
      <BookingForm bungalow={bungalow} bookedRanges={windows} />
    </div>
  );
}
