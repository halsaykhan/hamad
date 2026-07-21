import { z } from "zod";

export const bungalowSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  description: z.string().trim().min(1, "Description is required"),
  amenities: z.array(z.string().trim().min(1)).default([]),
  capacity: z.coerce.number().int().positive(),
  price_per_night: z.coerce.number().nonnegative(),
  location: z.string().trim().min(1, "Location is required"),
  is_active: z.boolean().default(true),
});

export type BungalowInput = z.infer<typeof bungalowSchema>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");

export const createBookingSchema = z
  .object({
    bungalow_id: z.string().uuid(),
    check_in: isoDate,
    check_out: isoDate,
    guest_name: z.string().trim().min(2, "Name is required"),
    guest_email: z.string().trim().email("Valid email required"),
    guest_phone: z.string().trim().min(5, "Valid phone required"),
  })
  .refine((data) => data.check_in < data.check_out, {
    message: "Check-out must be after check-in",
    path: ["check_out"],
  });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
