import type { Metadata } from "next";
import { EngineerMode } from "@/components/engineer/EngineerMode";
import { Overlays } from "@/components/layout/Overlays";
import { profile } from "@/data/profile";
import { getEngineerFiles } from "@/lib/engineer/files";
import { getLastPush } from "@/lib/github";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "Engineer Mode",
  description:
    "Gaurav Tiwari's portfolio as a code editor: read the files, open the architecture diagrams and use a small terminal.",
  path: "/engineer",
});

export default async function EngineerPage() {
  const [files, lastPush] = await Promise.all([getEngineerFiles(), getLastPush(profile.currently.repo)]);
  return (
    <>
      <EngineerMode files={files} lastPush={lastPush} />
      <Overlays />
    </>
  );
}
