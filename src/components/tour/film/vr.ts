import { useEffect, useState, useSyncExternalStore } from "react";
import { createXRStore } from "@react-three/xr";

// Headset VR for the tour (Quest, Vision Pro and other WebXR browsers). The
// film flies the viewer along its path and the headset decides where they
// look. Hands and controllers aren't drawn: the tour is something you watch.
// The library's built-in emulator stays off: desktop Chrome has its own
// WebXR, so the emulator would never switch on anyway.
export const vrStore = createXRStore({
  emulate: false,
  offerSession: false,
  hand: false,
  controller: false,
  transientPointer: false,
  gaze: false,
  screenInput: false,
});

/** True while the tour is showing in a headset. */
export function useInVr() {
  return useSyncExternalStore(
    (onChange) => vrStore.subscribe(onChange),
    () => Boolean(vrStore.getState().session),
    () => false,
  );
}

/** True when this browser can show immersive VR, so the Enter VR button can appear. */
export function useVrAvailable() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let live = true;
    const check = () => {
      const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
      xr?.isSessionSupported("immersive-vr")
        .then((ok) => live && setAvailable(ok))
        .catch(() => undefined);
    };
    check();
    // A headset can be plugged in (or a WebXR emulator turned on) after load.
    const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
    xr?.addEventListener("devicechange", check);
    return () => {
      live = false;
      xr?.removeEventListener("devicechange", check);
    };
  }, []);
  return available;
}
