import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF3B1D]/15 text-[#FF3B1D]">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-white">Page Not Found</h1>
      <p className="mt-2 text-xs text-zinc-400">
        The infrastructure report or workspace page you requested could not be
        found.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-2xl bg-[#FF3B1D] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#E02E12]"
      >
        Return Home
      </Link>
    </div>
  );
}
