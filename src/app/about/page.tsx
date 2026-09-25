import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About & Credits",
  description: "About Fitness Gym Companion and third-party content credits.",
};

interface RepdbManifest {
  releaseTag: string;
  licence: { name: string };
  attribution: { html: string };
}

async function getRepdbAttribution() {
  const path = join(process.cwd(), "data/repdb-import-manifest.json");
  const manifest: RepdbManifest = JSON.parse(await readFile(path, "utf8"));
  return manifest;
}

export default async function AboutPage() {
  const repdb = await getRepdbAttribution();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">About &amp; Credits</h1>

      <p className="mb-6 text-sm text-muted-foreground">
        Fitness Gym Companion is a mobile-first workout builder, logger, and progress tracker.
      </p>

      <Card className="p-5">
        <h2 className="mb-2 text-lg font-semibold text-foreground">Exercise demonstration images</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Some exercise demonstration images are provided under the {repdb.licence.name} (release{" "}
          {repdb.releaseTag}), for in-app use only.
        </p>
        <p
          className="text-sm text-foreground [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2"
          dangerouslySetInnerHTML={{ __html: repdb.attribution.html }}
        />
      </Card>
    </div>
  );
}
