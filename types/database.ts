export type BookingStatus =
  | "pending_payment"
  | "pending_approval"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "refunded";

// `type` aliases (not `interface`) throughout: interfaces don't get an
// implicit index signature in TypeScript, but @supabase/supabase-js's typed
// query builder requires each table's Row to satisfy Record<string,
// unknown> — with interfaces that constraint silently fails and every query
// result resolves to `never`.
export type Bungalow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  amenities: string[];
  capacity: number;
  price_per_night: number;
  location: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type BungalowPhoto = {
  id: string;
  bungalow_id: string;
  storage_path: string;
  sort_order: number;
  is_cover: boolean;
  created_at: string;
};

export type BungalowWithPhotos = Bungalow & {
  bungalow_photos: BungalowPhoto[];
};

export type Booking = {
  id: string;
  bungalow_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  // Postgres daterange text form, e.g. "[2026-08-01,2026-08-05)"
  date_range: string;
  nights: number;
  total_amount: number;
  status: BookingStatus;
  stripe_payment_intent_id: string | null;
  admin_note: string | null;
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
};

export type BookingWithBungalow = Booking & {
  bungalows: Pick<Bungalow, "id" | "name" | "slug">;
};

export type AdminProfile = {
  id: string;
  full_name: string | null;
  created_at: string;
};

// Hand-written to match the shape @supabase/supabase-js's typed query
// builder expects (equivalent to what `supabase gen types typescript`
// would produce once a live project exists to introspect).
export type Database = {
  public: {
    Tables: {
      bungalows: {
        Row: Bungalow;
        Insert: Partial<Bungalow> & Pick<Bungalow, "name" | "slug">;
        Update: Partial<Bungalow>;
        Relationships: [];
      };
      bungalow_photos: {
        Row: BungalowPhoto;
        Insert: Partial<BungalowPhoto> & Pick<BungalowPhoto, "bungalow_id" | "storage_path">;
        Update: Partial<BungalowPhoto>;
        Relationships: [
          {
            foreignKeyName: "bungalow_photos_bungalow_id_fkey";
            columns: ["bungalow_id"];
            isOneToOne: false;
            referencedRelation: "bungalows";
            referencedColumns: ["id"];
          },
        ];
      };
      bookings: {
        Row: Booking;
        Insert: Partial<Booking> &
          Pick<
            Booking,
            "bungalow_id" | "guest_name" | "guest_email" | "guest_phone" | "date_range" | "total_amount"
          >;
        Update: Partial<Booking>;
        Relationships: [
          {
            foreignKeyName: "bookings_bungalow_id_fkey";
            columns: ["bungalow_id"];
            isOneToOne: false;
            referencedRelation: "bungalows";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_profiles: {
        Row: AdminProfile;
        Insert: Partial<AdminProfile> & Pick<AdminProfile, "id">;
        Update: Partial<AdminProfile>;
        Relationships: [];
      };
    };
    Views: {
      availability: {
        Row: {
          bungalow_id: string;
          date_range: string;
          status: BookingStatus;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: {
      booking_status: BookingStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
