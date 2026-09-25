export function MuscleIllustration({ url, exerciseName }: { url: string; exerciseName: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {/* eslint-disable-next-line @next/next/no-img-element -- externally-hosted licensed illustration, not an optimizable local/remote-pattern asset */}
      <img
        src={url}
        alt={`Illustrated muscle diagram for ${exerciseName}`}
        className="h-64 w-full object-cover sm:h-80"
      />
    </div>
  );
}
