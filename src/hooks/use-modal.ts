"use client";

import { type RefObject, useEffect } from "react";

/**
 * Keeps a native <dialog> in step with a prop. The browser handles the focus
 * trap, Escape and returning focus. A click on the backdrop closes it too.
 */
export function useModal(ref: RefObject<HTMLDialogElement | null>, open: boolean, onClose: () => void) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [ref, open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Close on the click, not the press. Closing mid-press would send focus to
    // the page behind instead of back to the button that opened the dialog.
    let pressed = false;
    const onPointerDown = (event: PointerEvent) => {
      pressed = event.target === dialog;
    };
    const onClick = (event: MouseEvent) => {
      if (pressed && event.target === dialog) onClose();
    };
    dialog.addEventListener("close", onClose);
    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("click", onClick);
    return () => {
      dialog.removeEventListener("close", onClose);
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("click", onClick);
    };
  }, [ref, onClose]);
}
