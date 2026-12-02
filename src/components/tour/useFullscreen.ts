import { useEffect, useState, type RefObject } from "react";

// The tour in real full screen: the browser's own tabs and bars hidden.
// Browsers only allow it from a click or key press, and some (Safari on the
// iPhone) not at all for a page element, so every call fails quietly and the
// tour simply carries on filling the window.

type Vendor = Document & { webkitFullscreenElement?: Element | null; webkitFullscreenEnabled?: boolean; webkitExitFullscreen?: () => Promise<void> };
type VendorElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };

const doc = () => document as Vendor;
const current = () => doc().fullscreenElement ?? doc().webkitFullscreenElement ?? null;
const exit = async () => {
  try {
    await (document.exitFullscreen ? document.exitFullscreen() : doc().webkitExitFullscreen?.());
  } catch {
    /* Already out. */
  }
};

export function useFullscreen(target: RefObject<HTMLElement | null>) {
  const [supported] = useState(() => Boolean(doc().fullscreenEnabled ?? doc().webkitFullscreenEnabled));
  const [full, setFull] = useState(false);

  useEffect(() => {
    // Kept here: by the time the tour unmounts, React has already cleared the ref.
    const el = target.current;
    const sync = () => setFull(current() !== null && current() === el);
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
      // Leaving the tour leaves full screen too.
      if (current() && current() === el) void exit();
    };
  }, [target]);

  const enter = async () => {
    const el = target.current as VendorElement | null;
    if (!supported || !el || current() === el) return;
    try {
      await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : el.webkitRequestFullscreen?.());
    } catch {
      /* Refused (no click, or the browser said no): the tour fills the window instead. */
    }
  };
  const toggle = () => void (full ? exit() : enter());

  return { supported, full, enter, toggle };
}
