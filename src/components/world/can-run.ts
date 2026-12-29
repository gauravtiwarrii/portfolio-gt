import { getMotion } from "@/hooks/use-preferences";

/** How much of the live world a machine can afford. Phones get a lighter one. */
export type Power = "full" | "light";

function hasGraphicsCard(): boolean {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    // Firefox names the renderer here. Other browsers say "WebKit WebGL" and keep the name in an extension.
    let renderer = String(gl.getParameter(gl.RENDERER));
    if (renderer === "WebKit WebGL") {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      if (info) renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    }
    return !/swiftshader|llvmpipe|software|basic render/i.test(renderer);
  } catch {
    return false;
  }
}

/** Asked once per visit. The answer doesn't change, and asking takes a drawing surface. */
let capable: boolean | null = null;

/**
 * The live world is a bonus. Reduced motion, data savers, low-memory devices
 * and software renderers keep the still picture, which is the same view.
 */
export function canRunWorld(): Power | null {
  if (getMotion() !== "full") return null;

  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (device.connection?.saveData) return null;
  if ((device.deviceMemory ?? 8) < 4 || (device.hardwareConcurrency ?? 8) < 4) return null;

  capable ??= hasGraphicsCard();
  if (!capable) return null;
  return matchMedia("(hover: hover) and (pointer: fine)").matches ? "full" : "light";
}
