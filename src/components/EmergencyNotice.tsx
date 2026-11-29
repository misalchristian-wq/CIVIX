import { AlertOctagon } from "lucide-react";

export function EmergencyNotice() {
  return (
    <div className="rounded-[22px] border border-[#DC2626]/30 bg-[#DC2626]/[0.07] p-4 sm:p-5">
      <div className="flex items-start gap-3.5">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white">
          <AlertOctagon className="h-5 w-5" />
        </div>
        <div className="text-xs sm:text-sm">
          <p className="font-bold text-[#DC2626]">
            Not an Emergency Response Hotline
          </p>
          <p className="mt-1 text-muted leading-relaxed">
            CIVIX is for reporting public infrastructure maintenance issues
            (roads, streetlights, drainage, and public facilities). For
            life-threatening or urgent emergencies, contact your official local
            emergency hotline (<span className="font-bold text-primary">911</span>
            ) immediately.
          </p>
        </div>
      </div>
    </div>
  );
}
