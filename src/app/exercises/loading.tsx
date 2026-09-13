export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="mb-4 h-8 w-40 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mb-4 h-10 w-full rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
        ))}
      </div>
    </div>
  );
}
