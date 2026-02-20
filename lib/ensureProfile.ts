import { supabase } from "@/lib/supabaseClient";

export type Profile = {
  id: string;
  email: string | null;
  role: "admin" | "webmaster";
};

export async function ensureProfile(): Promise<Profile | null> {
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return null;

  const { data: p, error } = await supabase
    .from("profiles")
    .select("id,email,role")
    .eq("id", user.id)
    .single();

  if (p && !error) return p as Profile;

  // fallback create if missing
  await supabase.from("profiles").upsert({
    id: user.id,
    email: user.email,
    role: "webmaster",
  });

  const { data: p2 } = await supabase
    .from("profiles")
    .select("id,email,role")
    .eq("id", user.id)
    .single();

  return (p2 as Profile) ?? null;
}
