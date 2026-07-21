import Link from "next/link";
import Image from "next/image";
import type { BungalowWithPhotos } from "@/types/database";
import { bungalowPhotoUrl } from "@/lib/storage";

export function BungalowCard({ bungalow }: { bungalow: BungalowWithPhotos }) {
  const cover =
    bungalow.bungalow_photos.find((p) => p.is_cover) ?? bungalow.bungalow_photos[0];

  return (
    <Link
      href={`/bungalows/${bungalow.slug}`}
      className="group overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full bg-slate-100">
        {cover ? (
          <Image
            src={bungalowPhotoUrl(cover.storage_path)}
            alt={bungalow.name}
            fill
            className="object-cover transition-transform group-hover:scale-105"
            sizes="(min-width: 768px) 33vw, 100vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            No photo yet
          </div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-slate-900">{bungalow.name}</h3>
        <p className="mt-0.5 text-sm text-slate-500">{bungalow.location}</p>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-slate-600">Sleeps {bungalow.capacity}</span>
          <span className="font-semibold text-teal-800">
            ${bungalow.price_per_night.toFixed(0)} / night
          </span>
        </div>
      </div>
    </Link>
  );
}
