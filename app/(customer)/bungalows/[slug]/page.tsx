import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAvailabilityWindows } from "@/lib/availability";
import { bungalowPhotoUrl } from "@/lib/storage";
import { MonthCalendar } from "@/components/calendar/MonthCalendar";
import { Button } from "@/components/ui/Button";
import type { BungalowWithPhotos } from "@/types/database";

export default async function BungalowDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: bungalow } = await supabase
    .from("bungalows")
    .select("*, bungalow_photos ( * )")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (!bungalow) notFound();

  const typedBungalow = bungalow as unknown as BungalowWithPhotos;
  const windows = await getAvailabilityWindows(supabase, { bungalowIds: [typedBungalow.id] });
  const photos = [...typedBungalow.bungalow_photos].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/" className="text-sm text-teal-700 hover:underline">
        ← All bungalows
      </Link>

      <h1 className="mt-2 text-3xl font-bold text-slate-900">{typedBungalow.name}</h1>
      <p className="mt-1 text-slate-500">{typedBungalow.location}</p>

      {photos.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {photos.map((photo, i) => (
            <div
              key={photo.id}
              className={`relative aspect-square overflow-hidden rounded-lg bg-slate-100 ${
                i === 0 ? "col-span-2 row-span-2 aspect-square sm:aspect-auto" : ""
              }`}
            >
              <Image
                src={bungalowPhotoUrl(photo.storage_path)}
                alt={typedBungalow.name}
                fill
                className="object-cover"
                sizes="(min-width: 640px) 25vw, 50vw"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 flex aspect-video items-center justify-center rounded-lg bg-slate-100 text-slate-400">
          No photos yet
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
        <div className="md:col-span-2">
          <h2 className="text-lg font-semibold text-slate-900">About this bungalow</h2>
          <p className="mt-2 whitespace-pre-line text-slate-600">{typedBungalow.description}</p>

          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-slate-400">Sleeps</dt>
              <dd className="font-medium text-slate-800">{typedBungalow.capacity} guests</dd>
            </div>
            <div>
              <dt className="text-slate-400">Price</dt>
              <dd className="font-medium text-slate-800">
                ${typedBungalow.price_per_night.toFixed(0)} / night
              </dd>
            </div>
          </dl>

          {typedBungalow.amenities.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-900">Amenities</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {typedBungalow.amenities.map((a) => (
                  <li
                    key={a}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600"
                  >
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Availability</h2>
          <MonthCalendar bookedRanges={windows} />
          <Link href={`/bungalows/${typedBungalow.slug}/book`} className="mt-4 block">
            <Button className="w-full">Book Now</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
