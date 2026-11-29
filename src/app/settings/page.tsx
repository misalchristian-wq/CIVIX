import { requireProfile } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { SettingsPanel } from "@/components/SettingsPanel";

export default async function SettingsPage() {
  const { email, profile } = await requireProfile([
    "Resident",
    "Administrator",
    "Maintenance Personnel",
  ]);

  return (
    <AppShell profile={profile}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-primary">Settings</h1>
          <p className="mt-1 text-xs text-muted">
            Configure your account profile, Light/Dark appearance, and dispatch
            notifications.
          </p>
        </div>
        <SettingsPanel profile={profile} email={email} />
      </div>
    </AppShell>
  );
}
