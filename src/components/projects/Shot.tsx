import { Lock } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/cn";
import type { Screenshot } from "@/types";

interface ShotProps {
  shot: Screenshot;
  sizes: string;
  /** Shown in the frame's bar, for example "raew.in". */
  address?: string;
  /** Loads at once, for a capture that opens the page. */
  priority?: boolean;
  /** Keeps the space and leaves the picture out for now. */
  hold?: boolean;
  onLoad?: () => void;
  className?: string;
}

/** A product capture in a plain frame. Follows the theme when both exist. */
export function Shot({ shot, sizes, address, priority, hold, onLoad, className }: ShotProps) {
  const image = (src: string, extra?: string) => (
    <Image
      src={src}
      alt={shot.alt}
      width={shot.width}
      height={shot.height}
      sizes={sizes}
      quality={85}
      // A lazy capture is only downloaded for the theme in use. A priority one is
      // downloaded for both, because the page can't know the theme that early.
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      // Without this the picture waits for the scripts and appears after the text.
      decoding={priority ? "sync" : "async"}
      onLoad={onLoad}
      className={cn("h-auto w-full", extra)}
    />
  );
  const pictures = hold ? (
    <div style={{ aspectRatio: `${shot.width} / ${shot.height}` }} />
  ) : shot.srcLight ? (
    <>
      {image(shot.src, "light:hidden")}
      {image(shot.srcLight, "hidden light:block")}
    </>
  ) : (
    image(shot.src)
  );

  if (shot.frame === "phone") return <div className={cn("phone", className)}>{pictures}</div>;
  // A capture of a whole page is shown through a window of the usual size
  const long = shot.height > shot.width;

  return (
    <div className={cn("frame", className)}>
      {address ? (
        <div className="frame-bar">
          <Lock size={12} aria-hidden="true" />
          <span>{address}</span>
        </div>
      ) : null}
      {long ? <div className="frame-view">{pictures}</div> : pictures}
    </div>
  );
}
