"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { OVERLAY_EVENT, type OverlayName, type OverlayRequest } from "@/lib/overlays";

const CommandPalette = dynamic(() => import("@/components/command-palette/CommandPalette"), {
  ssr: false,
});
const AskGaurav = dynamic(() => import("@/components/chat/AskGaurav"), { ssr: false });

/** Loads the palette and the assistant the first time someone asks for them. */
export function Overlays() {
  const [open, setOpen] = useState<OverlayName | null>(null);
  const [used, setUsed] = useState<ReadonlySet<OverlayName>>(new Set());
  const [prompt, setPrompt] = useState<{ text: string; id: number } | null>(null);

  const show = useCallback((name: OverlayName) => {
    setUsed((current) => (current.has(name) ? current : new Set(current).add(name)));
    setOpen(name);
  }, []);

  useEffect(() => {
    const onRequest = (event: Event) => {
      const { name, prompt: text } = (event as CustomEvent<OverlayRequest>).detail;
      if (text) setPrompt({ text, id: Date.now() });
      show(name);
    };
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setUsed((current) => (current.has("palette") ? current : new Set(current).add("palette")));
        setOpen((current) => (current === "palette" ? null : "palette"));
      }
    };
    window.addEventListener(OVERLAY_EVENT, onRequest);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OVERLAY_EVENT, onRequest);
      window.removeEventListener("keydown", onKey);
    };
  }, [show]);

  const close = useCallback((name: OverlayName) => {
    setOpen((current) => (current === name ? null : current));
  }, []);

  return (
    <>
      {used.has("palette") ? (
        <CommandPalette open={open === "palette"} onClose={() => close("palette")} />
      ) : null}
      {used.has("assistant") ? (
        <AskGaurav open={open === "assistant"} prompt={prompt} onClose={() => close("assistant")} />
      ) : null}
    </>
  );
}
