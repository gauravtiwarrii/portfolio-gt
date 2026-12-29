import { profile } from "@/data/profile";

export const site = {
  url: profile.url,
  name: profile.name,
  title: "Gaurav Tiwari — Data Engineer & Full-Stack Developer",
  description:
    "Explore Gaurav Tiwari's work in data engineering, AI applications, full-stack development, and PyLake, an AI-native data lakehouse platform.",
  locale: "en_IN",
  themeColor: { dark: "#080e15", light: "#e8eef1" },
} as const;

export function absoluteUrl(path = "/"): string {
  return new URL(path, `${site.url}/`).toString();
}
