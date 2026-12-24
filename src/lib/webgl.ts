import { useSyncExternalStore } from "react";

let webgl: boolean | null = null;
function hasWebGL() {
  if (webgl === null) {
    const context = document.createElement("canvas").getContext("webgl2");
    webgl = !!context;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webgl;
}
const never = () => () => {};
/** Assumed true while the static page is being built. */
export const useWebGL = () => useSyncExternalStore(never, hasWebGL, () => true);
