import { createClient } from "@/lib/supabase/server";
import { BungalowCard } from "@/components/bungalows/BungalowCard";
import type { BungalowWithPhotos } from "@/types/database";

export default async function GalleryPage() {
  const supabase = await createClient();
  const { data: bungalows } = await supabase
    .from("bungalows")
    .select("*, bungalow_photos ( * )")
    .eq("is_active", true)
    .order("created_at", { ascending: true });

  const list = (bungalows ?? []) as unknown as BungalowWithPhotos[];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Our Bungalows</h1>
        <p className="mt-1 text-slate-500">
          Browse each bungalow, then check the{" "}
          <a href="/calendar" className="text-teal-700 underline">
            availability calendar
          </a>{" "}
          to find open dates.
        </p>
      </div>

      {list.length === 0 ? (
        <p className="text-slate-500">No bungalows are listed yet — check back soon.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((bungalow) => (
            <BungalowCard key={bungalow.id} bungalow={bungalow} />
          ))}
        </div>
      )}
    </div>
  );
}
