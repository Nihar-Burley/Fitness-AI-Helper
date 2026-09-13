import { LinkButton } from "@/components/ui/Button";

export default function AdminHomePage() {
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold text-slate-900 dark:text-white">Admin</h1>
      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="font-semibold text-slate-900 dark:text-white">Exercise Content</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create, edit, publish, and archive exercises without a deployment.
          </p>
          <LinkButton href="/admin/exercises" className="mt-3" size="sm">
            Manage exercises
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
