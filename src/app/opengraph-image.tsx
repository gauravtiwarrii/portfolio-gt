import { profile } from "@/data/profile";
import { ogSize, renderOg } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = site.title;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return renderOg({ title: profile.headline, kicker: profile.role });
}
