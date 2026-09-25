export function HeroBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black_40%,transparent_100%)]" />
      <div className="absolute -top-24 left-1/2 size-[520px] -translate-x-1/2 animate-[float_10s_ease-in-out_infinite] rounded-full bg-primary/35 blur-[110px]" />
      <div className="absolute top-32 right-[6%] size-80 animate-[float_12s_ease-in-out_infinite_1s] rounded-full bg-highlight/25 blur-[100px]" />
      <div className="absolute top-4 left-[4%] size-64 animate-[float_14s_ease-in-out_infinite_2s] rounded-full bg-[var(--chart-3)]/20 blur-[90px]" />
      <div className="absolute bottom-0 left-1/3 size-72 animate-[float_16s_ease-in-out_infinite_0.5s] rounded-full bg-[var(--chart-5)]/15 blur-[110px]" />
    </div>
  );
}
