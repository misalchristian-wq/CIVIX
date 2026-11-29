"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Zap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  ShieldCheck,
  AlertCircle,
  Activity,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/lib/constants";
import { AuthLoadingModal } from "@/components/AuthLoadingModal";

function getRoleHome(role: UserRole | undefined): string {
  if (role === "Administrator") return "/admin";
  if (role === "Maintenance Personnel") return "/maintenance";
  return "/dashboard";
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError === "missing_profile"
      ? "Your account profile is missing in public.profiles. Please make sure supabase/schema.sql has been executed in Supabase."
      : null
  );
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<1 | 2 | 3>(1);
  const [loadingStatus, setLoadingStatus] = useState<string>(
    "Verifying your CIVIX credentials..."
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setLoadingStage(1);
    setLoadingStatus("Verifying your CIVIX credentials...");

    let redirecting = false;

    try {
      const supabase = createClient();
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (authError || !authData.user) {
        setError(authError?.message ?? "Invalid email or password.");
        return;
      }

      setLoadingStage(2);
      setLoadingStatus("Loading your assigned workspace role...");

      // Fetch authoritative role from public.profiles to route directly to the role workspace
      let { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("user_id", authData.user.id)
        .maybeSingle();

      // If user signed up before schema.sql ran, self-heal their default Resident profile row
      if (!profile && !profileError) {
        const fallbackName =
          (authData.user.user_metadata?.name as string | undefined)?.trim() ||
          authData.user.email?.split("@")[0] ||
          "Resident";
        const { data: created, error: createError } = await supabase
          .from("profiles")
          .insert({
            user_id: authData.user.id,
            name: fallbackName,
            role: "Resident",
          })
          .select("role")
          .maybeSingle();
        profile = created;
        profileError = createError;
      }

      if (profileError || !profile) {
        setError(
          profileError?.message
            ? `Database setup needed: ${profileError.message}. Please run supabase/schema.sql in Supabase SQL Editor.`
            : "Signed in, but no profile row was found in public.profiles. Please run supabase/schema.sql in Supabase SQL Editor."
        );
        return;
      }

      const role = profile.role as UserRole;
      const target = getRoleHome(role);
      redirecting = true;
      setLoadingStage(3);
      setLoadingStatus(`Opening ${role} Workspace...`);
      router.push(target);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      if (!redirecting) {
        setLoading(false);
      }
    }
  }

  return (
    <div className="min-h-screen w-full bg-app flex items-center justify-center p-4 sm:p-8 transition-colors">
      <div className="relative w-full max-w-5xl overflow-hidden rounded-[28px] border border-theme bg-card shadow-2xl grid grid-cols-1 lg:grid-cols-2">
        {/* Animated Logging-In Modal (stays visible through dashboard redirect) */}
        {loading && (
          <AuthLoadingModal
            title="Signing In to CIVIX"
            subtitle={loadingStatus}
            stage={loadingStage}
          />
        )}
        {/* Left Crimson Brand Panel */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#B91C1C] via-[#DC2626] to-[#7F1D1D] p-8 sm:p-12 text-white flex flex-col justify-between">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-black/20 blur-2xl" />

          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/25 bg-white/10 backdrop-blur-sm">
                <Zap className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-xl font-extrabold tracking-wide text-white">
                  CIVIX
                </p>
                <p className="text-xs text-red-100/85">
                  City Infrastructure Dispatch System
                </p>
              </div>
            </Link>

            <h1 className="mt-10 text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-white">
              City infrastructure reporting and tracking in one secure system.
            </h1>

            <p className="mt-4 text-sm text-red-50/90 leading-relaxed">
              Sign in with your CIVIX account to report hazards, verify
              AI-assisted classifications, dispatch maintenance crews, and
              monitor resolution progress.
            </p>

            <ul className="mt-8 space-y-4 text-sm text-red-50">
              {[
                "Role-based access for residents, city administrators, and maintenance personnel",
                "Centralized infrastructure reports with live status history and analytics",
                "AI classification and priority recommendations with mandatory human review",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15">
                    <Check className="h-3 w-3 text-white" />
                  </span>
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative z-10 mt-10 text-xs text-red-100/75">
            CIVIX · AI-Assisted City Infrastructure Monitoring
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-12 flex flex-col justify-center bg-card">
          <div className="mb-6 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-theme bg-card-alt px-3 py-1.5 text-xs font-bold text-muted hover:border-[#DC2626] hover:text-[#DC2626] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>

          <div>
            <h2 className="text-3xl font-extrabold text-primary">
              Welcome Back
            </h2>
            <p className="mt-2 text-sm text-muted">
              Sign in using your assigned CIVIX account.
            </p>
          </div>

          {error && (
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-3.5 text-xs text-[#DC2626]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-[11px] font-bold uppercase tracking-wider text-muted"
              >
                Email Address
              </label>
              <div className="relative mt-2">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@civix.gov.ph"
                  className="w-full rounded-2xl border border-theme bg-input py-3.5 pl-11 pr-4 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-[11px] font-bold uppercase tracking-wider text-muted"
              >
                Password
              </label>
              <div className="relative mt-2">
                <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-2xl border border-theme bg-input py-3.5 pl-11 pr-11 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <div className="mt-2 text-right">
                <Link
                  href="/register"
                  className="text-xs font-semibold text-[#DC2626] hover:underline"
                >
                  Need an account? Register
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B91C1C] to-[#DC2626] py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/20 hover:brightness-110 transition disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Logging In...</span>
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {/* Secure Login Footer Badges */}
          <div className="mt-8 pt-6 border-t border-theme text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
              Secure Login
            </p>
            <div className="mt-3 flex items-center justify-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-theme bg-card-alt text-emerald-600">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-theme bg-card-alt text-[#DC2626]">
                <Activity className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-[11px] text-muted">
              Secure RBAC access for residents, city administrators, and
              maintenance personnel.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-app" />}>
      <LoginFormContent />
    </Suspense>
  );
}
