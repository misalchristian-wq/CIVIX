"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Users,
  Shield,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  Search,
  Pencil,
  Trash2,
  X,
  Eye,
  EyeOff,
  Loader2,
  Calendar,
} from "lucide-react";
import { USER_ROLES, type UserRole } from "@/lib/constants";
import type { Profile } from "@/lib/types";

export function AdminUserManager({
  users: initialUsers,
  currentAdminId,
}: {
  users: Profile[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [users, setUsers] = useState<Profile[]>(initialUsers);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("All");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Create Account Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newRole, setNewRole] = useState<UserRole>("Maintenance Personnel");
  const [creating, setCreating] = useState(false);

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<Profile | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<UserRole>("Resident");
  const [savingEdit, setSavingEdit] = useState(false);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "All" && u.role !== roleFilter) return false;
      if (q) {
        const hay = `${u.name} ${u.role} ${u.user_id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, searchQuery, roleFilter]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          password: newPassword,
          role: newRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create account.");
        return;
      }

      if (data.user) {
        setUsers((prev) => [data.user as Profile, ...prev]);
      }

      setMessage(
        data.needs_email_confirmation
          ? `Created ${newName.trim()} (${newRole}). They can sign in after confirming their email.`
          : `Created account for ${newName.trim()} as ${newRole}!`
      );
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRole("Maintenance Personnel");
      setCreateOpen(false);
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    setUpdatingId(userId);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update role.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.user_id === userId ? (data.user as Profile) : u))
      );
      setMessage(`Updated ${data.user.name} to ${data.user.role}.`);
      router.refresh();
    } finally {
      setUpdatingId(null);
    }
  }

  function openEditModal(u: Profile) {
    setEditingUser(u);
    setEditName(u.name);
    setEditRole(u.role);
    setError(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: editingUser.user_id,
          name: editName.trim(),
          role: editRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update user.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.user_id === editingUser.user_id ? (data.user as Profile) : u
        )
      );
      setMessage(`Updated account details for ${data.user.name}.`);
      setEditingUser(null);
      router.refresh();
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteUser(u: Profile) {
    if (
      !window.confirm(
        `Delete ${u.name} (${u.role}) from CIVIX? This removes their access immediately.`
      )
    ) {
      return;
    }

    setDeletingId(u.user_id);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: u.user_id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to delete account.");
        return;
      }
      setUsers((prev) => prev.filter((item) => item.user_id !== u.user_id));
      setMessage(`Removed ${u.name} from authorized CIVIX users.`);
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="civix-fade-up rounded-[26px] border border-theme bg-card p-5 sm:p-6 shadow-sm space-y-5">
      {/* Header + Create Account Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DC2626] text-white shadow-sm">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-primary">
              Authorized User Access Management
            </h2>
            <p className="text-xs text-muted">
              Create accounts, edit names &amp; roles, or remove users across
              all CIVIX roles.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#DC2626] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition"
        >
          <UserPlus className="h-4 w-4" />
          Create Account
        </button>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#DC2626]/40 bg-[#DC2626]/10 p-3.5 text-xs font-semibold text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Search & Role Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-theme bg-card-alt/70 p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search accounts by name or role..."
            className="w-full rounded-xl border border-theme bg-card pl-8 pr-8 py-2 text-xs text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-[#DC2626]"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {["All", ...USER_ROLES].map((r) => {
            const active = roleFilter === r;
            const count =
              r === "All"
                ? users.length
                : users.filter((u) => u.role === r).length;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold border transition ${
                  active
                    ? "bg-[#DC2626] text-white border-[#DC2626] shadow-sm"
                    : "bg-card text-muted border-theme hover:border-[#DC2626]/50 hover:text-primary"
                }`}
              >
                <span>{r === "Maintenance Personnel" ? "Maintenance" : r}</span>
                <span
                  className={`rounded-full px-1.5 text-[10px] font-extrabold ${
                    active ? "bg-white/20 text-white" : "bg-card-alt text-primary"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto -mx-1 px-1">
        <table className="w-full min-w-[640px] text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-theme text-[10px] font-bold uppercase tracking-wider text-muted">
              <th className="py-3 pr-4">Account Name</th>
              <th className="py-3 pr-4">Current Role</th>
              <th className="py-3 pr-4">Joined</th>
              <th className="py-3 pr-4">Quick Role Switch</th>
              <th className="py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--civix-border)]">
            {filteredUsers.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-8 text-center text-xs text-muted"
                >
                  No matching user accounts found.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => {
                const isSelf = u.user_id === currentAdminId;
                const initials = u.name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <tr
                    key={u.user_id}
                    className="hover:bg-card-alt/60 transition-colors"
                  >
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold ${
                            u.role === "Administrator"
                              ? "bg-[#DC2626] text-white"
                              : u.role === "Maintenance Personnel"
                                ? "bg-[#DC2626]/15 text-[#DC2626]"
                                : "bg-card-alt border border-theme text-primary"
                          }`}
                        >
                          {initials}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-primary truncate">
                            {u.name}
                            {isSelf && (
                              <span className="ml-1.5 rounded-full bg-[#DC2626]/15 px-2 py-0.5 text-[9px] font-extrabold uppercase text-[#DC2626]">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] font-mono text-muted">
                            ID #{u.user_id.slice(0, 8).toUpperCase()}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-theme bg-card-alt px-2.5 py-1 text-[10px] font-bold uppercase text-primary">
                        <Shield className="h-3 w-3 text-[#DC2626]" />
                        {u.role}
                      </span>
                    </td>

                    <td className="py-3.5 pr-4 whitespace-nowrap text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(u.created_at).toLocaleDateString("en-PH", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </td>

                    <td className="py-3.5 pr-4">
                      <select
                        disabled={isSelf || updatingId === u.user_id}
                        value={u.role}
                        onChange={(e) =>
                          handleRoleChange(
                            u.user_id,
                            e.target.value as UserRole
                          )
                        }
                        className="rounded-xl border border-theme bg-input px-3 py-1.5 text-xs font-semibold text-primary focus:border-[#DC2626] focus:outline-none disabled:opacity-50"
                      >
                        {USER_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="inline-flex items-center gap-1 rounded-xl border border-theme bg-card-alt px-2.5 py-1.5 text-[11px] font-bold text-primary hover:border-[#DC2626] hover:text-[#DC2626] transition"
                          title={`Edit ${u.name}`}
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isSelf || deletingId === u.user_id}
                          onClick={() => handleDeleteUser(u)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                          title={
                            isSelf
                              ? "Cannot delete your own account"
                              : `Delete ${u.name}`
                          }
                        >
                          <Trash2 className="h-3 w-3" />
                          {deletingId === u.user_id ? "..." : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create Account Modal (Portal -> full viewport) */}
      {createOpen &&
        mounted &&
        createPortal(
          <div
            onClick={() => !creating && setCreateOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="civix-modal-pop w-full max-w-md rounded-[26px] border border-theme bg-card p-6 sm:p-7 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DC2626] text-white">
                    <UserPlus className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-primary">
                      Create CIVIX Account
                    </h3>
                    <p className="text-xs text-muted">
                      Add a new team leader, administrator, or resident.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-theme bg-card-alt text-muted hover:text-[#DC2626]"
                  aria-label="Close create account modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Engr. Marco Santos"
                    className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-4 py-2.5 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="staff@panabo.gov.ph"
                    className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-4 py-2.5 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                    Temporary Password *
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-2xl border border-theme bg-input px-4 pr-10 py-2.5 text-sm text-primary placeholder:text-muted focus:border-[#DC2626] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
                      aria-label="Toggle password visibility"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                    Assigned Role *
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-4 py-2.5 text-sm font-semibold text-primary focus:border-[#DC2626] focus:outline-none"
                  >
                    {USER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="rounded-xl border border-theme bg-card-alt px-4 py-2.5 text-xs font-bold text-muted hover:text-primary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition disabled:opacity-60"
                  >
                    {creating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" />
                        Create Account
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Edit Account Modal (Portal -> full viewport) */}
      {editingUser &&
        mounted &&
        createPortal(
          <div
            onClick={() => !savingEdit && setEditingUser(null)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="civix-modal-pop w-full max-w-md rounded-[26px] border border-theme bg-card p-6 sm:p-7 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DC2626] text-white">
                    <Pencil className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-primary">
                      Edit User Account
                    </h3>
                    <p className="text-xs text-muted">
                      Update display name or assigned workspace role.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-theme bg-card-alt text-muted hover:text-[#DC2626]"
                  aria-label="Close edit account modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                    Display Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-4 py-2.5 text-sm text-primary focus:border-[#DC2626] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                    Assigned Role *
                  </label>
                  <select
                    disabled={editingUser.user_id === currentAdminId}
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as UserRole)}
                    className="mt-1.5 w-full rounded-2xl border border-theme bg-input px-4 py-2.5 text-sm font-semibold text-primary focus:border-[#DC2626] focus:outline-none disabled:opacity-50"
                  >
                    {USER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {editingUser.user_id === currentAdminId && (
                    <p className="mt-1 text-[11px] text-muted">
                      Your own Administrator role cannot be downgraded here.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="rounded-xl border border-theme bg-card-alt px-4 py-2.5 text-xs font-bold text-muted hover:text-primary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#B91C1C] transition disabled:opacity-60"
                  >
                    {savingEdit ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
