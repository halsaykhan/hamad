"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createBungalow, updateBungalow } from "@/actions/bungalows";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import type { Bungalow } from "@/types/database";

export function BungalowForm({ bungalow }: { bungalow?: Bungalow }) {
  const router = useRouter();
  const [name, setName] = useState(bungalow?.name ?? "");
  const [description, setDescription] = useState(bungalow?.description ?? "");
  const [amenities, setAmenities] = useState(bungalow?.amenities.join(", ") ?? "");
  const [capacity, setCapacity] = useState(bungalow?.capacity ?? 2);
  const [price, setPrice] = useState(bungalow?.price_per_night ?? 100);
  const [location, setLocation] = useState(bungalow?.location ?? "");
  const [isActive, setIsActive] = useState(bungalow?.is_active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const input = {
      name,
      description,
      amenities: amenities
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
      capacity,
      price_per_night: price,
      location,
      is_active: isActive,
    };

    try {
      if (bungalow) {
        await updateBungalow(bungalow.id, input);
        router.refresh();
      } else {
        const created = await createBungalow(input);
        router.push(`/admin/bungalows/${created.id}/edit`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-4">
      <div>
        <Label htmlFor="name">Name</Label>
        <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="location">Location</Label>
        <Input
          id="location"
          required
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          required
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="amenities">Amenities (comma separated)</Label>
        <Input
          id="amenities"
          value={amenities}
          onChange={(e) => setAmenities(e.target.value)}
          placeholder="wifi, air conditioning, pool"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="capacity">Sleeps</Label>
          <Input
            id="capacity"
            type="number"
            min={1}
            required
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
          />
        </div>
        <div>
          <Label htmlFor="price">Price / night ($)</Label>
          <Input
            id="price"
            type="number"
            min={0}
            step="0.01"
            required
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
        />
        Visible to customers
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving…" : bungalow ? "Save changes" : "Create bungalow"}
      </Button>
    </form>
  );
}
