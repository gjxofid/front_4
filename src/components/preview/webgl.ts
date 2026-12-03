let cached: boolean | undefined;

/**
 * True when the browser can create a WebGL context. Checked once and cached.
 * Kept apart from Keyboard3D so checking costs no 3D code.
 */
export function hasWebGL(): boolean {
  if (cached !== undefined) return cached;
  try {
    const c = document.createElement("canvas");
    cached = Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    cached = false;
  }
  return cached;
}
