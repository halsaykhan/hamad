import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("id, full_name")
    .eq("id", user.id)
    .single();

  if (!profile) throw new Error("Not an admin");

  return { supabase, user, profile };
}
