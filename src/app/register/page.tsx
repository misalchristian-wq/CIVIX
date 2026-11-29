"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Zap,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthLoadingModal } from "@/components/AuthLoadingModal";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<1 | 2 | 3>(1);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    setLoadingStage(1);
    let redirecting = false;
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            name: name.trim(),
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      setLoadingStage(2);

      if (data.session) {
        redirecting = true;
        setLoadingStage(3);
        router.push("/dashboard");
        router.refresh();
      } else {
        setSuccess(
          "Account created! Check your email to confirm your address, then sign in."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      if (!redirecting) {
        setLoading(false);
      }
    }
  }

  return (
    <div className="min-h-screen w-full bg-app flex items-center justify-center p-4 sm:p-8 transition-colors">
      <div className="relative w-full max-w-5xl overflow-hidden rounded-[28px] border border-theme bg-card shadow-2xl grid grid-cols-1 lg:grid-cols-2">
        {loading && (
          <AuthLoadingModal
            title="Setting Up Your Account"
            subtitle={
              loadingStage === 1
                ? "Creating your CIVIX credentials..."
                : loadingStage === 2
                  ? "Initializing Resident profile..."
                  : "Opening Resident Dashboard..."
            }
            stage={loadingStage}
            steps={[
              "Creating CIVIX credentials",
              "Initializing Resident profile",
              "Launching Resident workspace",
            ]}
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
              Report city hazards fast and track every repair.
            </h1>

            <p className="mt-4 text-sm text-red-50/90 leading-relaxed">
              Create your resident account to submit damaged roads, streetlights,
              drainage concerns, and deteriorating public facilities directly to
              city personnel.
            </p>

            <ul className="mt-8 space-y-4 text-sm text-red-50">
              {[
                "Fast infrastructure issue submission with location and description",
                "Real-time chronological status updates from review to resolution",
                "Protected under Row Level Security and RA 10173 privacy principles",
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

        {/* Right Registration Form Panel */}
        <div className="p-8 sm:p-12 flex flex-col justify-center bg-card">
          <div className="mb-5 flex items-center justify-between">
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
              Create Account
            </h2>
            <p className="mt-2 text-sm text-muted">
              Register as a resident to start reporting public infrastructure
              concerns.
            </p>
          </div>

          {error && (
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-3.5 text-xs text-[#DC2626]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-600">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-[11px] font-bold uppercase tracking-wider text-muted"
              >
                Full Name
              </label>
              <div className="relative mt-2">
                <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Juan Dela Cruz"
                  className="w-full rounded-2xl border border-theme bg-input py-3.5 pl-11 pr-4 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
                />
              </div>
            </div>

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
                  placeholder="resident@example.com"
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
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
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
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B91C1C] to-[#DC2626] py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/20 hover:brightness-110 transition disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-theme text-center space-y-2">
            <p className="text-xs text-muted">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-[#DC2626] hover:underline"
              >
                Sign In
              </Link>
            </p>
            <p className="inline-flex items-center gap-1.5 text-[11px] text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              New accounts always start as Resident; staff roles are assigned by
              administrators.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
