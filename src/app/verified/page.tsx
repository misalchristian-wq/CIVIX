import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  LogIn,
  ShieldCheck,
  Zap,
} from "lucide-react";

export default async function EmailVerifiedPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; message?: string }>;
}) {
  const { status, message } = await searchParams;
  const isError = status === "error";

  return (
    <div className="min-h-screen w-full bg-app flex items-center justify-center p-4 sm:p-8 transition-colors">
      <div className="w-full max-w-lg overflow-hidden rounded-[28px] border border-theme bg-card shadow-2xl">
        {/* Top Crimson Brand Banner */}
        <div className="bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#991B1B] px-8 py-6 text-white flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-white/10">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-wider">CIVIX</p>
              <p className="text-[11px] text-red-100/85">
                City Infrastructure Dispatch
              </p>
            </div>
          </Link>
          <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider">
            Account Verification
          </span>
        </div>

        {/* Body */}
        <div className="p-8 sm:p-10 text-center">
          {isError ? (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#DC2626]/15 text-[#DC2626]">
                <AlertCircle className="h-9 w-9" />
              </div>
              <h1 className="mt-5 text-2xl font-extrabold text-primary">
                Verification Link Expired
              </h1>
              <p className="mt-2.5 text-sm text-muted leading-relaxed">
                {message ||
                  "This confirmation link may have already been used or expired. Try signing in with your email and password."}
              </p>
            </>
          ) : (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h1 className="mt-5 text-2xl font-extrabold text-primary">
                Email Has Been Verified!
              </h1>
              <p className="mt-2.5 text-sm text-muted leading-relaxed">
                Your CIVIX account is now confirmed and active with the{" "}
                <strong className="text-primary">Resident</strong> role. You can
                now sign in to report infrastructure issues and track their
                resolution.
              </p>

              <div className="mt-5 rounded-2xl border border-theme bg-card-alt p-3.5 text-xs text-muted flex items-center justify-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Staff roles (Admin / Maintenance) are assigned by City
                  Administrators.
                </span>
              </div>
            </>
          )}

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link
              href="/login"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B91C1C] to-[#DC2626] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/20 hover:brightness-110 transition"
            >
              <LogIn className="h-4 w-4" />
              Proceed to Login
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-2xl border border-theme bg-card-alt px-5 py-3.5 text-sm font-semibold text-primary hover:border-[#DC2626] transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
