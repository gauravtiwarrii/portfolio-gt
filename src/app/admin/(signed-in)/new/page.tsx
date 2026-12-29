import type { Metadata } from "next";
import { PostEditor } from "@/components/admin/PostEditor";
import { requireAdmin } from "@/lib/admin/guard";
import { canWrite } from "@/lib/admin/posts";

export const metadata: Metadata = { title: "New article" };

export default async function NewPostPage() {
  await requireAdmin();
  return <PostEditor writable={canWrite()} />;
}
