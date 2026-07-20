import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BungalowForm } from "@/components/admin/BungalowForm";
import { PhotoUploader } from "@/components/admin/PhotoUploader";

export default async function EditBungalowPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: bungalow } = await supabase.from("bungalows").select("*").eq("id", id).single();
  if (!bungalow) notFound();

  const { data: photos } = await supabase
    .from("bungalow_photos")
    .select("*")
    .eq("bungalow_id", id)
    .order("sort_order", { ascending: true });

  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 text-xl font-bold text-slate-900">Edit {bungalow.name}</h1>

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Details
        </h2>
        <BungalowForm bungalow={bungalow} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Photos
        </h2>
        <PhotoUploader bungalowId={bungalow.id} photos={photos ?? []} />
      </section>
    </div>
  );
}
