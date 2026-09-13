import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Compass className="size-8" aria-hidden />
      </span>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Page not found</h1>
        <p className="mt-2 text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist, or may have moved. Let&apos;s get you back on track.
        </p>
      </div>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <Button asChild>
          <Link href="/">Go home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/exercises">Browse exercises</Link>
        </Button>
      </div>
    </div>
  );
}
