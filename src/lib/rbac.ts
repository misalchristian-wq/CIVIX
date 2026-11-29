import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/constants";
import type { Profile } from "@/lib/types";

export const ROLE_HOME_PATH: Record<UserRole, string> = {
  Resident: "/dashboard",
  Administrator: "/admin",
  "Maintenance Personnel": "/maintenance",
};

/**
 * Route-level RBAC rules enforced by both Next.js Middleware and Server Components.
 * Order matters: more specific prefixes come before broader ones.
 */
export const ROUTE_ACCESS_RULES: Array<{
  prefix: string;
  roles: UserRole[];
}> = [
  { prefix: "/admin", roles: ["Administrator"] },
  { prefix: "/analytics", roles: ["Administrator"] },
  { prefix: "/maintenance", roles: ["Maintenance Personnel"] },
  { prefix: "/dashboard", roles: ["Resident"] },
  { prefix: "/report", roles: ["Resident"] },
  { prefix: "/my-reports", roles: ["Resident"] },
  {
    prefix: "/reports",
    roles: ["Resident", "Administrator", "Maintenance Personnel"],
  },
  {
    prefix: "/settings",
    roles: ["Resident", "Administrator", "Maintenance Personnel"],
  },
];

export function getHomePathForRole(role: UserRole): string {
  return ROLE_HOME_PATH[role] ?? "/dashboard";
}

export function getRequiredRolesForPath(pathname: string): UserRole[] | null {
  for (const rule of ROUTE_ACCESS_RULES) {
    if (pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)) {
      return rule.roles;
    }
  }
  return null;
}

export function canRoleAccessPath(role: UserRole, pathname: string): boolean {
  const required = getRequiredRolesForPath(pathname);
  if (!required) return true;
  return required.includes(role);
}

export type ApiAuthResult =
  | {
      ok: true;
      supabase: SupabaseClient;
      user: User;
      profile: Profile;
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Centralized server-side RBAC guard for Next.js API Route Handlers.
 * Verifies Supabase JWT session, loads authoritative role from public.profiles,
 * and enforces allowedRoles before any read/write logic executes.
 */
export async function requireApiRole(
  allowedRoles?: UserRole[]
): Promise<ApiAuthResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("user_id, name, role, created_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "User profile not found. Ensure supabase/schema.sql has been executed and your account has a profile row.",
        },
        { status: 403 }
      ),
    };
  }

  const typedProfile = profile as Profile;

  if (allowedRoles && !allowedRoles.includes(typedProfile.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Forbidden: ${typedProfile.role} role cannot perform this action.`,
        },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    supabase,
    user,
    profile: typedProfile,
  };
}
