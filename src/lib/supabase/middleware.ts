import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  canRoleAccessPath,
  getHomePathForRole,
  getRequiredRolesForPath,
} from "@/lib/rbac";
import type { UserRole } from "@/lib/constants";

type CookieToSet = { name: string; value: string; options: CookieOptions };

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

  if (!url || !publicKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, publicKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  // Catch Supabase default email confirmation redirects like /?code=...
  const authCode = request.nextUrl.searchParams.get("code");
  if (pathname === "/" && authCode) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  const requiredRoles = getRequiredRolesForPath(pathname);

  // 1. Unauthenticated user hitting a protected route -> /login
  if (requiredRoles && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Authenticated user hitting auth pages or role-protected routes -> enforce RBAC
  if (user && (requiredRoles || pathname === "/login" || pathname === "/register")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    const role = profile?.role as UserRole | undefined;

    if (!role) {
      if (pathname !== "/login") {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = "/login";
        loginUrl.searchParams.set("error", "missing_profile");
        return NextResponse.redirect(loginUrl);
      }
      return supabaseResponse;
    }

    // Redirect already-signed-in user straight to their role home
    if (pathname === "/login" || pathname === "/register") {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = getHomePathForRole(role);
      homeUrl.search = "";
      return NextResponse.redirect(homeUrl);
    }

    // Enforce strict cross-role route boundary
    if (!canRoleAccessPath(role, pathname)) {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = getHomePathForRole(role);
      homeUrl.search = "";
      return NextResponse.redirect(homeUrl);
    }
  }

  return supabaseResponse;
}
