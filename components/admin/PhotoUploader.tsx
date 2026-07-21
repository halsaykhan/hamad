"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { addBungalowPhoto, removeBungalowPhoto, setCoverPhoto } from "@/actions/bungalows";
import { bungalowPhotoUrl } from "@/lib/storage";
import { Button } from "@/components/ui/Button";
import type { BungalowPhoto } from "@/types/database";

export function PhotoUploader({
  bungalowId,
  photos,
}: {
  bungalowId: string;
  photos: BungalowPhoto[];
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);

    const supabase = createClient();

    try {
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop();
        const path = `${bungalowId}/${crypto.randomUUID()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("bungalow-photos")
          .upload(path, file, { cacheControl: "3600" });

        if (uploadError) throw new Error(uploadError.message);

        await addBungalowPhoto({
          bungalow_id: bungalowId,
          storage_path: path,
          is_cover: photos.length === 0,
        });
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((photo) => (
          <div key={photo.id} className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200">
            <Image
              src={bungalowPhotoUrl(photo.storage_path)}
              alt=""
              fill
              className="object-cover"
              sizes="200px"
            />
            {photo.is_cover && (
              <span className="absolute left-1 top-1 rounded bg-teal-700 px-1.5 py-0.5 text-[10px] text-white">
                Cover
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/50 p-1 opacity-0 group-hover:opacity-100">
              {!photo.is_cover && (
                <button
                  type="button"
                  onClick={async () => {
                    await setCoverPhoto(photo.id, bungalowId);
                    router.refresh();
                  }}
                  className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] text-slate-700"
                >
                  Set cover
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await removeBungalowPhoto(photo.id, bungalowId);
                  router.refresh();
                }}
                className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] text-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
          id="photo-upload"
        />
        <Button
          type="button"
          variant="secondary"
          disabled={uploading}
          onClick={() => fileInput.current?.click()}
        >
          {uploading ? "Uploading…" : "Add photos"}
        </Button>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
