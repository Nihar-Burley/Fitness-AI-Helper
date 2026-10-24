import Link from "next/link";

export function SectionHeading({ id, title, href, linkLabel, aside }: { id: string; title: string; href?: string; linkLabel?: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 id={id} className="text-lg font-semibold text-foreground">
        {title}
      </h2>
      {aside}
      {href && linkLabel && (
        <Link href={href} className="shrink-0 rounded-md px-1.5 py-0.5 text-sm font-bold text-primary hover:bg-primary-soft">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
