"use client";

import { useRouter } from "next/navigation";
import { useCallback, useId, useRef, useState } from "react";
import { useModal } from "@/hooks/use-modal";
import type { AdminResponse } from "@/lib/admin/post-input";

export function DeletePost({ slug, title, file }: { slug: string; title: string; file: string }) {
  const router = useRouter();
  const heading = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useModal(
    dialog,
    open,
    useCallback(() => setOpen(false), []),
  );

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/posts/${slug}`, { method: "DELETE" });
      const result = (await response.json()) as AdminResponse;
      if (result.ok) {
        setOpen(false);
        router.refresh();
      } else setError(result.message);
    } catch {
      setError("The server didn't answer, so nothing was deleted.");
    }
    setBusy(false);
  }

  return (
    <>
      <button type="button" className="btn btn-quiet btn-sm" aria-label={`Delete ${title}`} onClick={() => setOpen(true)}>
        Delete
      </button>
      <dialog ref={dialog} className="admin-dialog" aria-labelledby={heading}>
        <div>
          <h2 id={heading} className="text-heading">
            Delete “{title}”?
          </h2>
          <p className="mt-3 text-fg-2">
            This removes <code>content/blogs/{file}</code>. You can get it back only if it was committed to Git.
          </p>
          <p role="alert" className="field-error empty:hidden">
            {error}
          </p>
          <div className="mt-7 flex justify-end gap-2">
            <button type="button" className="btn btn-line" autoFocus onClick={() => setOpen(false)}>
              Keep it
            </button>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={remove}>
              {busy ? "Deleting" : "Delete article"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
