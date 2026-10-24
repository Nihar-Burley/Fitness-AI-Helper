import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { LandingPage } from "@/components/home/LandingPage";
import { HomeDashboard, HomeDashboardSkeleton } from "@/components/home/dashboard/HomeDashboard";

export default async function Home() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) return <LandingPage />;

  return (
    <Suspense fallback={<HomeDashboardSkeleton />}>
      <HomeDashboard userId={user.id} name={user.name} email={user.email} />
    </Suspense>
  );
}
