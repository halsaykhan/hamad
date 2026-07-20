"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { bungalowSchema, type BungalowInput } from "@/lib/validations";

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function createBungalow(input: BungalowInput) {
  const { supabase } = await requireAdmin();
  const parsed = bungalowSchema.parse(input);

  const baseSlug = slugify(parsed.name);
  let slug = baseSlug;
  let attempt = 1;
  while (true) {
    const { data: existing } = await supabase
      .from("bungalows")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!existing) break;
    attempt += 1;
    slug = `${baseSlug}-${attempt}`;
  }

  const { data, error } = await supabase
    .from("bungalows")
    .insert({ ...parsed, slug })
    .select("id, slug")
    .single();

  if (error) throw new Error(error.message);

  revalidatePath("/");
  revalidatePath("/admin/bungalows");
  return data;
}

export async function updateBungalow(id: string, input: BungalowInput) {
  const { supabase } = await requireAdmin();
  const parsed = bungalowSchema.parse(input);

  const { error } = await supabase.from("bungalows").update(parsed).eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/");
  revalidatePath("/admin/bungalows");
  revalidatePath(`/admin/bungalows/${id}/edit`);
}

export async function setBungalowActive(id: string, isActive: boolean) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("bungalows").update({ is_active: isActive }).eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/");
  revalidatePath("/admin/bungalows");
}

export async function addBungalowPhoto(params: {
  bungalow_id: string;
  storage_path: string;
  is_cover?: boolean;
}) {
  const { supabase } = await requireAdmin();

  if (params.is_cover) {
    await supabase
      .from("bungalow_photos")
      .update({ is_cover: false })
      .eq("bungalow_id", params.bungalow_id);
  }

  const { data: existing } = await supabase
    .from("bungalow_photos")
    .select("sort_order")
    .eq("bungalow_id", params.bungalow_id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("bungalow_photos").insert({
    bungalow_id: params.bungalow_id,
    storage_path: params.storage_path,
    is_cover: params.is_cover ?? false,
    sort_order: (existing?.sort_order ?? -1) + 1,
  });

  if (error) throw new Error(error.message);
  revalidatePath(`/admin/bungalows/${params.bungalow_id}/edit`);
  revalidatePath("/");
}

export async function removeBungalowPhoto(photoId: string, bungalowId: string) {
  const { supabase } = await requireAdmin();

  const { data: photo } = await supabase
    .from("bungalow_photos")
    .select("storage_path")
    .eq("id", photoId)
    .single();

  const { error } = await supabase.from("bungalow_photos").delete().eq("id", photoId);
  if (error) throw new Error(error.message);

  if (photo) {
    await supabase.storage.from("bungalow-photos").remove([photo.storage_path]);
  }

  revalidatePath(`/admin/bungalows/${bungalowId}/edit`);
  revalidatePath("/");
}

export async function setCoverPhoto(photoId: string, bungalowId: string) {
  const { supabase } = await requireAdmin();

  await supabase.from("bungalow_photos").update({ is_cover: false }).eq("bungalow_id", bungalowId);
  const { error } = await supabase.from("bungalow_photos").update({ is_cover: true }).eq("id", photoId);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/bungalows/${bungalowId}/edit`);
  revalidatePath("/");
}
