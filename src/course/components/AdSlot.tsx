// A manual AdSense unit for lesson pages. The AdSense script is already in
// index.html. When AD_SLOT_LESSON isn't set this renders nothing and the page
// relies on Auto ads, so it never leaves an empty box.

import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT, AD_SLOT_LESSON } from "../config";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSlot({ slot = AD_SLOT_LESSON }: { slot?: string | null }) {
  const ref = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!slot || !ref.current || ref.current.dataset.adsbygoogleStatus) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // blocked by an ad blocker, or the script hasn't loaded: no ad, no problem
    }
  }, [slot]);

  if (!slot) return null;
  return (
    <aside className="jc-noprint my-10" aria-label="Advertisement">
      <div className="mb-1 text-center text-[0.7rem] uppercase tracking-wider text-jc-muted">Advertisement</div>
      <ins
        ref={ref}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
