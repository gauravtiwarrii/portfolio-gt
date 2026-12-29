import { redirect } from "next/navigation";

/** The old generator took any text from the address. Old links now get the site's own image. */
export function GET() {
  redirect("/opengraph-image");
}
