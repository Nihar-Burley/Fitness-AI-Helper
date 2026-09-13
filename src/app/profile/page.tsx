import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EquipmentProfileForm } from "@/components/profile/EquipmentProfileForm";
import { PreferencesForm } from "@/components/profile/PreferencesForm";
import { SignOutButton } from "@/components/profile/SignOutButton";
import { SyncStatusBadge } from "@/components/offline/SyncStatusBadge";

export default async function ProfilePage() {
  const session = await auth();
  const userId = session!.user.id;

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true, email: true, availableEquipment: true, unitPreference: true },
  });

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">Profile</h1>

      <div className="mb-6 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
        <p className="font-semibold text-slate-900 dark:text-white">{user.name}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
      </div>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">My Equipment</h2>
        <EquipmentProfileForm initial={user.availableEquipment} />
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Preferences</h2>
        <PreferencesForm initialUnit={user.unitPreference} />
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Offline/Sync status</h2>
        <SyncStatusBadge />
      </section>

      <SignOutButton />
    </div>
  );
}
