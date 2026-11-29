"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users, Shield, AlertCircle, CheckCircle2 } from "lucide-react";
import { USER_ROLES, type UserRole } from "@/lib/constants";
import type { Profile } from "@/lib/types";

export function AdminUserManager({
  users,
  currentAdminId,
}: {
  users: Profile[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleRoleChange(userId: string, newRole: UserRole) {
    setUpdatingId(userId);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update role.");
        return;
      }
      setMessage(`Updated ${data.user.name} to ${data.user.role}.`);
      router.refresh();
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="rounded-[26px] border border-theme bg-card p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-2.5">
        <Users className="h-5 w-5 text-[#DC2626]" />
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-primary">
            Authorized User Access Management
          </h2>
          <p className="text-xs text-muted">
            Promote registered accounts to Maintenance Personnel or City
            Administrator.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-3 text-xs text-[#DC2626]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-600">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-theme text-[10px] font-bold uppercase tracking-wider text-muted">
              <th className="py-3 pr-4">Name</th>
              <th className="py-3 pr-4">Current Role</th>
              <th className="py-3">Assign Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--civix-border)]">
            {users.map((u) => {
              const isSelf = u.user_id === currentAdminId;
              return (
                <tr key={u.user_id}>
                  <td className="py-3.5 pr-4 text-xs font-semibold text-primary">
                    {u.name}{" "}
                    {isSelf && (
                      <span className="ml-1.5 rounded-full bg-[#DC2626]/15 px-2 py-0.5 text-[9px] font-bold uppercase text-[#DC2626]">
                        You
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 pr-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-theme bg-card-alt px-2.5 py-1 text-[10px] font-bold uppercase text-primary">
                      <Shield className="h-3 w-3 text-[#DC2626]" />
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3.5">
                    <select
                      disabled={isSelf || updatingId === u.user_id}
                      value={u.role}
                      onChange={(e) =>
                        handleRoleChange(u.user_id, e.target.value as UserRole)
                      }
                      className="rounded-xl border border-theme bg-input px-3 py-1.5 text-xs text-primary focus:border-[#DC2626] focus:outline-none disabled:opacity-50"
                    >
                      {USER_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
