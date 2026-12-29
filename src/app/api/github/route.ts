import { getGitHubOverview } from "@/lib/github";

export const revalidate = 3600;

/** Public GitHub numbers, cached for an hour. The token stays on the server. */
export async function GET() {
  const overview = await getGitHubOverview();
  return Response.json(overview, { status: overview.available ? 200 : 503 });
}
