import Image from "next/image";

/** The photo as it was taken, in front of a plain sky that follows the theme. */
export function Portrait({ sizes, first }: { sizes: string; first?: boolean }) {
  return (
    <div className="portrait">
      <Image
        src="/profile.png"
        alt="Portrait of Gaurav Tiwari"
        width={500}
        height={500}
        sizes={sizes}
        quality={85}
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : undefined}
      />
    </div>
  );
}
