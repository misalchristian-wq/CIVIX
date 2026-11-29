import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getHomePathForRole } from "@/lib/rbac";
import type { Profile } from "@/lib/types";
import type { UserRole } from "@/lib/constants";

export { getHomePathForRole };

export async function getSessionProfile(): Promise<{
  configured: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
}> {
  if (!isSupabaseConfigured()) {
    return { configured: false, userId: null, email: null, profile: null };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { configured: true, userId: null, email: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_id, name, role, created_at")
    .eq("user_id", user.id)
    .maybeSingle();

  return {
    configured: true,
    userId: user.id,
    email: user.email ?? null,
    profile: (profile as Profile | null) ?? null,
  };
}

export async function requireProfile(allowedRoles?: UserRole[]): Promise<{
  userId: string;
  email: string | null;
  profile: Profile;
}> {
  const session = await getSessionProfile();

  if (!session.configured) {
    redirect("/?setup=required");
  }

  if (!session.userId) {
    redirect("/login");
  }

  if (!session.profile) {
    redirect("/login?error=missing_profile");
  }

  if (allowedRoles && !allowedRoles.includes(session.profile.role)) {
    redirect(getHomePathForRole(session.profile.role));
  }

  return {
    userId: session.userId,
    email: session.email,
    profile: session.profile,
  };
}
